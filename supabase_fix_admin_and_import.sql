-- Run this one correction script in Supabase Dashboard > SQL Editor.
-- It changes no donor rows. It fixes the admin allowlist and grants the one-time
-- importer only SELECT/INSERT access (plus use of the identity sequence).

begin;

grant select, insert on table public.donors to service_role;
grant usage, select on sequence public.donors_id_seq to service_role;

drop policy if exists donors_admin_select on public.donors;
create policy donors_admin_select
  on public.donors
  for select
  to authenticated
  using (
    lower(coalesce(auth.jwt() ->> 'email', '')) in (
      'rhythm.donorcaredpt@gmail.com',
      'jisan.ahmed.official.2002@gmail.com'
    )
  );

drop policy if exists donors_admin_update on public.donors;
create policy donors_admin_update
  on public.donors
  for update
  to authenticated
  using (
    lower(coalesce(auth.jwt() ->> 'email', '')) in (
      'rhythm.donorcaredpt@gmail.com',
      'jisan.ahmed.official.2002@gmail.com'
    )
  )
  with check (
    lower(coalesce(auth.jwt() ->> 'email', '')) in (
      'rhythm.donorcaredpt@gmail.com',
      'jisan.ahmed.official.2002@gmail.com'
    )
  );

commit;
