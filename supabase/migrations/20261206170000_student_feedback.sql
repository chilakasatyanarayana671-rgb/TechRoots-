begin;

create table if not exists public.portal_student_feedback (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users(id) on delete cascade,
  category text not null check (category in ('lesson', 'website', 'virtual_lab', 'other')),
  message text not null check (char_length(trim(message)) between 5 and 2000),
  created_at timestamptz not null default now()
);

alter table public.portal_student_feedback enable row level security;
revoke all on public.portal_student_feedback from public, anon, authenticated;
grant select, insert on public.portal_student_feedback to authenticated;

drop policy if exists portal_feedback_submit_approved on public.portal_student_feedback;
create policy portal_feedback_submit_approved
  on public.portal_student_feedback
  for insert to authenticated
  with check (
    user_id = auth.uid()
    and public.portal_access() = 'approved'
  );

drop policy if exists portal_feedback_read_own on public.portal_student_feedback;
create policy portal_feedback_read_own
  on public.portal_student_feedback
  for select to authenticated
  using (user_id = auth.uid());

drop policy if exists portal_feedback_admin_read on public.portal_student_feedback;
create policy portal_feedback_admin_read
  on public.portal_student_feedback
  for select to authenticated
  using (public.portal_admin());

commit;
