-- SlotPilot DS-160: applications table + functions (version 2).
-- Run this whole script in Supabase → SQL Editor. Safe to run again.
--
-- * s_no            : S.No, 1, 2, 3 … (one row per applicant, created at their first save)
-- * application_id  : the official DS-160 Application ID from ceac.state.gov (e.g. AA00ABC123).
--                     Empty until the DS-160 Autofill extension starts the official application.
-- * answers         : everything the applicant entered, keyed by DS-160 field (src/ds160/schema.js);
--                     surname, given name, passport number and email are copied out for searching.
-- * key_hash        : the applicant's private key (random, made in their browser) as a bcrypt hash.
--                     The website saves / reopens an application with S.No + key.
-- * Visitors never read or write the table directly (row level security, no public policies).
--   Signed-in employers (rows in "EmployerData") can read every application.

create extension if not exists pgcrypto with schema extensions;

-- An older version of this table (with "SP…" application IDs) is replaced if it is empty;
-- if it still has applications, nothing is changed and you're asked to delete it yourself.
do $$
declare n bigint;
begin
  if exists (select 1 from information_schema.tables where table_schema = 'public' and table_name = 'ds160_applications')
     and not exists (select 1 from information_schema.columns where table_schema = 'public' and table_name = 'ds160_applications' and column_name = 's_no') then
    execute 'select count(*) from public.ds160_applications' into n;
    if n > 0 then
      raise exception 'An older ds160_applications table with % application(s) exists. Export it if needed, delete it (Table Editor → ds160_applications → Delete table) and run this script again.', n;
    end if;
    drop table public.ds160_applications;
  end if;
end $$;

-- functions of the older version
drop function if exists public.ds160_new_id();
drop function if exists public.ds160_check(text, text);
drop function if exists public.ds160_start(text, text, text);
drop function if exists public.ds160_save(text, text, jsonb, text, text);
drop function if exists public.ds160_retrieve(text, text);
drop function if exists public.ds160_set_ceac_id(text, text);

create table if not exists public.ds160_applications (
  s_no            bigint generated always as identity (start with 1) primary key,
  application_id  text unique,                    -- official DS-160 number, filled by the extension
  status          text not null default 'in_progress' check (status in ('in_progress', 'completed')),
  surname         text generated always as (answers ->> 'APP_SURNAME') stored,
  given_name      text generated always as (answers ->> 'APP_GIVEN_NAME') stored,
  passport_number text generated always as (answers ->> 'PPT_NUM') stored,
  email           text generated always as (answers ->> 'APP_EMAIL_ADDR') stored,
  location        text,
  answers         jsonb not null default '{}'::jsonb,
  current_section text,
  key_hash        text not null,
  user_id         uuid references auth.users (id) on delete set null,
  created_at      timestamptz not null default now(),
  updated_at      timestamptz not null default now(),
  completed_at    timestamptz
);

create index if not exists ds160_applications_updated_idx on public.ds160_applications (updated_at desc);
create index if not exists ds160_applications_surname_idx on public.ds160_applications (surname);

alter table public.ds160_applications enable row level security;

-- Employers (same check as AdminRoute in src/components/ProtectedRoute.jsx) can read all applications.
drop policy if exists "Employers can read DS-160 applications" on public.ds160_applications;
create policy "Employers can read DS-160 applications"
  on public.ds160_applications
  for select
  to authenticated
  using (exists (
    select 1 from public."EmployerData" e
    where lower(e."Mail Id") = lower(auth.jwt() ->> 'email')
  ));

-- S.No + key correct? (not callable from the browser)
create or replace function public.ds160_check(p_s_no bigint, p_key text)
returns boolean
language sql
stable
security definer
set search_path = public, extensions
as $$
  select exists (
    select 1 from public.ds160_applications
    where s_no = p_s_no
      and key_hash = extensions.crypt(upper(trim(coalesce(p_key, ''))), key_hash)
  );
$$;

-- Start a new application (first save). Returns its S.No.
create or replace function public.ds160_start(p_key text, p_location text default null)
returns bigint
language plpgsql
security definer
set search_path = public, extensions
as $$
declare
  v bigint;
begin
  if length(trim(coalesce(p_key, ''))) < 16 then
    raise exception 'A private key of at least 16 characters is required.';
  end if;
  insert into public.ds160_applications (key_hash, location, user_id)
  values (extensions.crypt(upper(trim(p_key)), extensions.gen_salt('bf')), left(p_location, 100), auth.uid())
  returning s_no into v;
  return v;
end;
$$;

-- Save answers. Returns {"ok": true, "saved_at": …} or {"error": "invalid" | "too_large"}.
create or replace function public.ds160_save(
  p_s_no bigint,
  p_key text,
  p_answers jsonb,
  p_current_section text default null,
  p_status text default 'in_progress'
)
returns jsonb
language plpgsql
security definer
set search_path = public, extensions
as $$
begin
  if not public.ds160_check(p_s_no, p_key) then
    return jsonb_build_object('error', 'invalid');
  end if;
  if p_answers is null or jsonb_typeof(p_answers) <> 'object' or octet_length(p_answers::text) > 500000 then
    return jsonb_build_object('error', 'too_large');
  end if;
  update public.ds160_applications
     set answers         = p_answers,
         current_section = left(p_current_section, 40),
         status          = case when p_status = 'completed' then 'completed' else 'in_progress' end,
         completed_at    = case when p_status = 'completed' then now() else completed_at end,
         updated_at      = now(),
         user_id         = coalesce(user_id, auth.uid())
   where s_no = p_s_no;
  return jsonb_build_object('ok', true, 'saved_at', now());
end;
$$;

-- Reopen a saved application. Returns it, or {"error": "invalid"}.
create or replace function public.ds160_retrieve(p_s_no bigint, p_key text)
returns jsonb
language plpgsql
security definer
set search_path = public, extensions
as $$
declare
  r public.ds160_applications%rowtype;
begin
  if not public.ds160_check(p_s_no, p_key) then
    return jsonb_build_object('error', 'invalid');
  end if;
  select * into r from public.ds160_applications where s_no = p_s_no;
  return jsonb_build_object(
    's_no',            r.s_no,
    'application_id',  r.application_id,
    'answers',         r.answers,
    'current_section', r.current_section,
    'status',          r.status,
    'updated_at',      r.updated_at
  );
end;
$$;

-- DS-160 Autofill extension: save the official DS-160 Application ID (employers only).
-- Never replaces a different number that is already saved. Returns {"ok": true} or {"error": "…"}.
create or replace function public.ds160_set_application_id(p_s_no bigint, p_application_id text)
returns jsonb
language plpgsql
security definer
set search_path = public
as $$
declare
  v_new text := upper(trim(coalesce(p_application_id, '')));
  v_old text;
begin
  if not exists (
    select 1 from public."EmployerData" e
    where lower(e."Mail Id") = lower(auth.jwt() ->> 'email')
  ) then
    return jsonb_build_object('error', 'not_employer');
  end if;
  if v_new !~ '^AA[0-9A-Z]{8}$' then
    return jsonb_build_object('error', 'The DS-160 Application ID should look like AA00ABC123.');
  end if;
  select application_id into v_old from public.ds160_applications where s_no = p_s_no for update;
  if not found then
    return jsonb_build_object('error', 'Application not found.');
  end if;
  if v_old is not null and v_old <> v_new then
    return jsonb_build_object('error', 'S.No ' || p_s_no || ' already has DS-160 number ' || v_old || '.');
  end if;
  if exists (select 1 from public.ds160_applications where application_id = v_new and s_no <> p_s_no) then
    return jsonb_build_object('error', v_new || ' is already saved for another applicant.');
  end if;
  update public.ds160_applications set application_id = v_new where s_no = p_s_no;
  return jsonb_build_object('ok', true);
end;
$$;

-- Who can call what: the page's three functions for everyone, the extension's for signed-in users.
revoke all on function public.ds160_check(bigint, text) from public, anon, authenticated;
revoke all on function public.ds160_start(text, text) from public;
revoke all on function public.ds160_save(bigint, text, jsonb, text, text) from public;
revoke all on function public.ds160_retrieve(bigint, text) from public;
revoke all on function public.ds160_set_application_id(bigint, text) from public, anon;
grant execute on function public.ds160_start(text, text) to anon, authenticated;
grant execute on function public.ds160_save(bigint, text, jsonb, text, text) to anon, authenticated;
grant execute on function public.ds160_retrieve(bigint, text) to anon, authenticated;
grant execute on function public.ds160_set_application_id(bigint, text) to authenticated;
