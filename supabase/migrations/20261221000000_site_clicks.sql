-- SlotPilot: anonymous click counts for three buttons
--   join_whatsapp  "Join WhatsApp channel" (slots page: popup, icon by the heading, bottom box)
--   add_to_chrome  "Add to Chrome" (home page extension card)
--   fill_ds160     "Fill DS-160" (header, phone menu, footer)
-- Run this whole script in Supabase → SQL Editor. Safe to run again.
--
-- Each row is one click: which button, where on the page, the page path and the time.
-- No name, email, IP address, device details, cookie or ID is stored.
-- Visitors can only add a click (through track_click); nobody reads the table directly.
-- Signed-in employers (rows in "EmployerData") see the totals through click_summary.

create table if not exists public.site_clicks (
  id bigint generated always as identity primary key,
  event text not null check (event in ('join_whatsapp', 'add_to_chrome', 'fill_ds160')),
  place text not null default '' check (char_length(place) <= 40),
  page text not null default '' check (char_length(page) <= 100),
  created_at timestamptz not null default now()
);
create index if not exists site_clicks_created_idx on public.site_clicks (created_at desc);
create index if not exists site_clicks_event_idx on public.site_clicks (event, created_at desc);

alter table public.site_clicks enable row level security;
-- (no policies on purpose: no direct reads or writes)

-- Count one click. Unknown buttons are ignored; place and page are cleaned and shortened.
create or replace function public.track_click(p_event text, p_place text default '', p_page text default '')
returns void
language plpgsql
security definer
set search_path = public
as $$
begin
  if p_event is null or p_event not in ('join_whatsapp', 'add_to_chrome', 'fill_ds160') then
    return;
  end if;
  insert into public.site_clicks (event, place, page)
  values (
    p_event,
    left(regexp_replace(lower(coalesce(p_place, '')), '[^a-z0-9_-]', '', 'g'), 40),
    left(regexp_replace(split_part(split_part(coalesce(p_page, ''), '?', 1), '#', 1), '[^A-Za-z0-9/_.-]', '', 'g'), 100)
  );
end;
$$;

revoke all on function public.track_click(text, text, text) from public;
grant execute on function public.track_click(text, text, text) to anon, authenticated;

-- Totals per button and place, for the Admin dashboard. "Today" is the day in India (IST).
create or replace function public.click_summary()
returns table (event text, place text, today bigint, last_7_days bigint, last_30_days bigint, all_time bigint, last_click timestamptz)
language plpgsql
security definer
set search_path = public
as $$
declare
  v_today timestamptz := (date_trunc('day', now() at time zone 'Asia/Kolkata')) at time zone 'Asia/Kolkata';
begin
  if not exists (
    select 1 from public."EmployerData" e
    where lower(e."Mail Id") = lower(auth.jwt() ->> 'email')
  ) then
    raise exception 'not_employer';
  end if;
  return query
    select c.event, c.place,
           count(*) filter (where c.created_at >= v_today),
           count(*) filter (where c.created_at >= now() - interval '7 days'),
           count(*) filter (where c.created_at >= now() - interval '30 days'),
           count(*),
           max(c.created_at)
      from public.site_clicks c
     group by c.event, c.place
     order by c.event, count(*) desc;
end;
$$;

revoke all on function public.click_summary() from public, anon;
grant execute on function public.click_summary() to authenticated;
