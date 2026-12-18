-- DS-160 applications filled on the website's /ds-160 page.
--
-- * Each application has an Application ID (e.g. SP7KQ2M9XA) and a security
--   question; the answer is stored only as a bcrypt hash.
-- * Visitors never read or write the table directly (RLS on, no public policies).
--   The page uses three functions instead: ds160_start, ds160_save, ds160_retrieve.
--   Save and retrieve need the Application ID + security answer; 5 wrong answers
--   lock the application for 15 minutes.
-- * Signed-in employers (rows in "EmployerData") can read every application.
-- * answers is a JSON object keyed by DS-160 field name (see src/ds160/schema.js);
--   a few columns are copied out of it for searching.

create extension if not exists pgcrypto with schema extensions;

create table if not exists public.ds160_applications (
  id                   uuid primary key default gen_random_uuid(),
  application_id       text not null unique,
  location             text,
  security_question    text not null,
  security_answer_hash text not null,
  answers              jsonb not null default '{}'::jsonb,
  current_section      text,
  status               text not null default 'in_progress' check (status in ('in_progress', 'completed')),
  surname              text generated always as (answers ->> 'APP_SURNAME') stored,
  given_name           text generated always as (answers ->> 'APP_GIVEN_NAME') stored,
  passport_number      text generated always as (answers ->> 'PPT_NUM') stored,
  email                text generated always as (answers ->> 'APP_EMAIL_ADDR') stored,
  user_id              uuid references auth.users (id) on delete set null,
  failed_attempts      integer not null default 0,
  locked_until         timestamptz,
  created_at           timestamptz not null default now(),
  updated_at           timestamptz not null default now(),
  completed_at         timestamptz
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

-- ---------------------------------------------------------------------------
-- Helpers (not callable from the browser)
-- ---------------------------------------------------------------------------

-- New Application ID: "SP" + 8 characters, no look-alikes (0/O, 1/I).
create or replace function public.ds160_new_id()
returns text
language plpgsql
security definer
set search_path = public, extensions
as $$
declare
  chars constant text := 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789';
  bytes bytea;
  v text;
  i int;
begin
  loop
    bytes := extensions.gen_random_bytes(8);
    v := 'SP';
    for i in 0..7 loop
      v := v || substr(chars, 1 + (get_byte(bytes, i) % 32), 1);
    end loop;
    exit when not exists (select 1 from public.ds160_applications where application_id = v);
  end loop;
  return v;
end;
$$;

-- Check Application ID + answer. Returns 'ok', 'invalid' or 'locked'.
-- Doesn't raise, so the failed-attempt counter is kept.
create or replace function public.ds160_check(p_application_id text, p_security_answer text)
returns text
language plpgsql
security definer
set search_path = public, extensions
as $$
declare
  r public.ds160_applications%rowtype;
begin
  select * into r
  from public.ds160_applications
  where application_id = upper(trim(coalesce(p_application_id, '')))
  for update;

  if not found then
    return 'invalid';
  end if;

  if r.locked_until is not null and r.locked_until > now() then
    return 'locked';
  end if;

  if r.security_answer_hash <> extensions.crypt(upper(trim(coalesce(p_security_answer, ''))), r.security_answer_hash) then
    update public.ds160_applications
       set failed_attempts = r.failed_attempts + 1,
           locked_until = case when r.failed_attempts + 1 >= 5 then now() + interval '15 minutes' else null end
     where id = r.id;
    return case when r.failed_attempts + 1 >= 5 then 'locked' else 'invalid' end;
  end if;

  if r.failed_attempts <> 0 or r.locked_until is not null then
    update public.ds160_applications set failed_attempts = 0, locked_until = null where id = r.id;
  end if;
  return 'ok';
end;
$$;

-- ---------------------------------------------------------------------------
-- Functions used by the /ds-160 page
-- ---------------------------------------------------------------------------

-- Start a new application. Returns the new Application ID.
create or replace function public.ds160_start(p_location text, p_security_question text, p_security_answer text)
returns text
language plpgsql
security definer
set search_path = public, extensions
as $$
declare
  v text;
begin
  if coalesce(trim(p_security_question), '') = '' or coalesce(trim(p_security_answer), '') = '' then
    raise exception 'A security question and answer are required.';
  end if;
  v := public.ds160_new_id();
  insert into public.ds160_applications (application_id, location, security_question, security_answer_hash, user_id)
  values (
    v,
    left(p_location, 100),
    left(p_security_question, 200),
    extensions.crypt(upper(trim(p_security_answer)), extensions.gen_salt('bf')),
    auth.uid()
  );
  return v;
end;
$$;

-- Save answers. Returns {"ok": true, "saved_at": ...} or {"error": "invalid" | "locked" | "too_large"}.
create or replace function public.ds160_save(
  p_application_id text,
  p_security_answer text,
  p_answers jsonb,
  p_current_section text default null,
  p_status text default 'in_progress'
)
returns jsonb
language plpgsql
security definer
set search_path = public, extensions
as $$
declare
  s text;
begin
  s := public.ds160_check(p_application_id, p_security_answer);
  if s <> 'ok' then
    return jsonb_build_object('error', s);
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
   where application_id = upper(trim(p_application_id));

  return jsonb_build_object('ok', true, 'saved_at', now());
end;
$$;

-- Open a saved application. Returns the application or {"error": "invalid" | "locked"}.
create or replace function public.ds160_retrieve(p_application_id text, p_security_answer text)
returns jsonb
language plpgsql
security definer
set search_path = public, extensions
as $$
declare
  s text;
  r public.ds160_applications%rowtype;
begin
  s := public.ds160_check(p_application_id, p_security_answer);
  if s <> 'ok' then
    return jsonb_build_object('error', s);
  end if;
  select * into r from public.ds160_applications where application_id = upper(trim(p_application_id));
  return jsonb_build_object(
    'application_id',    r.application_id,
    'location',          r.location,
    'security_question', r.security_question,
    'answers',           r.answers,
    'current_section',   r.current_section,
    'status',            r.status,
    'updated_at',        r.updated_at
  );
end;
$$;

-- Only the three page functions are callable from the browser.
revoke all on function public.ds160_new_id() from public, anon, authenticated;
revoke all on function public.ds160_check(text, text) from public, anon, authenticated;
revoke all on function public.ds160_start(text, text, text) from public;
revoke all on function public.ds160_save(text, text, jsonb, text, text) from public;
revoke all on function public.ds160_retrieve(text, text) from public;
grant execute on function public.ds160_start(text, text, text) to anon, authenticated;
grant execute on function public.ds160_save(text, text, jsonb, text, text) to anon, authenticated;
grant execute on function public.ds160_retrieve(text, text) to anon, authenticated;
