begin;

-- Learning content is public. Only Super Admins retain authenticated portal
-- management privileges; previous student accounts do not gain portal access.
create or replace function public.portal_access()
returns text
language sql
stable
security definer
set search_path = ''
as $$
  select case when public.portal_admin() then 'admin' else 'unregistered' end;
$$;

revoke all on function public.portal_access() from public, anon;
grant execute on function public.portal_access() to authenticated;

grant usage on schema public to anon, authenticated;

-- Create the feedback table if the earlier feedback migration was not applied.
create table if not exists public.portal_student_feedback (
  id uuid primary key default gen_random_uuid(),
  user_id uuid references auth.users(id) on delete set null,
  category text not null check (category in ('lesson', 'website', 'virtual_lab', 'other')),
  message text not null check (char_length(trim(message)) between 5 and 2000),
  created_at timestamptz not null default now()
);
alter table public.portal_student_feedback enable row level security;
revoke all on public.portal_student_feedback from public, anon, authenticated;

do $$
declare
  table_name text;
begin
  foreach table_name in array array['portal_topics', 'portal_schedule', 'portal_resources'] loop
    execute format('alter table public.%I enable row level security', table_name);
    execute format('drop policy if exists approved_read on public.%I', table_name);
    execute format('drop policy if exists public_published_read on public.%I', table_name);
    execute format(
      'create policy public_published_read on public.%I for select to anon, authenticated using (published)',
      table_name
    );
    execute format('grant select on public.%I to anon, authenticated', table_name);
  end loop;
end;
$$;

drop policy if exists portal_resource_read on storage.objects;
create policy portal_resource_read
  on storage.objects
  for select to anon, authenticated
  using (
    bucket_id = 'portal-resources'
    and exists (
      select 1
      from public.portal_resources r
      where r.storage_path = name
        and r.published
    )
  );

-- Anonymous feedback works without creating student accounts.
alter table public.portal_student_feedback alter column user_id drop not null;
drop policy if exists portal_feedback_submit_approved on public.portal_student_feedback;
drop policy if exists portal_feedback_submit_public on public.portal_student_feedback;
create policy portal_feedback_submit_public
  on public.portal_student_feedback
  for insert to anon, authenticated
  with check (user_id is null);
grant insert on public.portal_student_feedback to anon, authenticated;
grant select, delete on public.portal_student_feedback to authenticated;

drop policy if exists portal_feedback_admin_read on public.portal_student_feedback;
create policy portal_feedback_admin_read
  on public.portal_student_feedback
  for select to authenticated
  using (public.portal_admin());

drop policy if exists portal_feedback_admin_delete on public.portal_student_feedback;
create policy portal_feedback_admin_delete
  on public.portal_student_feedback
  for delete to authenticated
  using (public.portal_admin());

notify pgrst, 'reload schema';

commit;
