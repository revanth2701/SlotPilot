-- SlotPilot DS-160: the admin page's "DS-160" tab and "Fill now" button.
-- Run this whole script in Supabase → SQL Editor. Safe to run again.
--
-- A DS-160 counts as filled when application_id holds a real DS-160 Application ID
-- (AA + 8 letters/digits, e.g. AA00ABC123). Anything else there (a typo, a note) counts as
-- not filled, and the extension may now replace it with the real number. A real number that
-- is already saved is still never replaced.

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
  if upper(trim(coalesce(v_old, ''))) ~ '^AA[0-9A-Z]{8}$' and upper(trim(v_old)) <> v_new then
    return jsonb_build_object('error', 'S.No ' || p_s_no || ' already has DS-160 number ' || upper(trim(v_old)) || '.');
  end if;
  if exists (select 1 from public.ds160_applications where upper(trim(application_id)) = v_new and s_no <> p_s_no) then
    return jsonb_build_object('error', v_new || ' is already saved for another applicant.');
  end if;
  update public.ds160_applications set application_id = v_new where s_no = p_s_no;
  return jsonb_build_object('ok', true);
end;
$$;

revoke all on function public.ds160_set_application_id(bigint, text) from public, anon;
grant execute on function public.ds160_set_application_id(bigint, text) to authenticated;
