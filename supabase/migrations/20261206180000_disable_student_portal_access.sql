begin;

-- Keep Super Admin access while disabling all student access to portal routes
-- and tables that rely on portal_access() = 'approved'.
create or replace function public.portal_access()
returns text
language sql
stable
security definer
set search_path = ''
as $$
  select case
    when public.portal_admin() then 'admin'
    else 'unregistered'
  end;
$$;

revoke all on function public.portal_access() from public, anon;
grant execute on function public.portal_access() to authenticated;

commit;
