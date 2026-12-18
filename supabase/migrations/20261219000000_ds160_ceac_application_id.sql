-- Official DS-160 Application ID (from ceac.state.gov, e.g. AA00ABC123) for each
-- website application. Written by the DS-160 Autofill Chrome extension when it starts
-- the official application, so the same applicant is never started twice.

alter table public.ds160_applications
  add column if not exists ceac_application_id text;

create index if not exists ds160_applications_ceac_idx on public.ds160_applications (ceac_application_id);

-- Employers only (same check as the read policy). Returns {"ok": true} or {"error": "..."}.
create or replace function public.ds160_set_ceac_id(p_application_id text, p_ceac_id text)
returns jsonb
language plpgsql
security definer
set search_path = public
as $$
declare
  v_ceac text := upper(trim(coalesce(p_ceac_id, '')));
begin
  if not exists (
    select 1 from public."EmployerData" e
    where lower(e."Mail Id") = lower(auth.jwt() ->> 'email')
  ) then
    return jsonb_build_object('error', 'not_employer');
  end if;
  if v_ceac !~ '^AA[0-9A-Z]{8}$' then
    return jsonb_build_object('error', 'The DS-160 Application ID should look like AA00ABC123.');
  end if;
  update public.ds160_applications
     set ceac_application_id = v_ceac
   where application_id = upper(trim(p_application_id));
  if not found then
    return jsonb_build_object('error', 'Application not found.');
  end if;
  return jsonb_build_object('ok', true);
end;
$$;

revoke all on function public.ds160_set_ceac_id(text, text) from public, anon;
grant execute on function public.ds160_set_ceac_id(text, text) to authenticated;
