begin;

-- Restore student access, still requiring approval for both student and school.
create or replace function public.portal_access()
returns text
language sql
stable
security definer
set search_path = ''
as $$
  select case
    when public.portal_admin() then 'admin'
    else coalesce(
      (
        select case
          when s.status = 'rejected' or p.status = 'rejected' then 'rejected'
          when s.status = 'approved' and p.status = 'approved' then 'approved'
          else 'pending'
        end
        from public.portal_students p
        join public.portal_schools s on s.id = p.school_id
        where p.user_id = auth.uid()
      ),
      'unregistered'
    )
  end;
$$;

revoke all on function public.portal_access() from public, anon;
grant execute on function public.portal_access() to authenticated;

commit;
