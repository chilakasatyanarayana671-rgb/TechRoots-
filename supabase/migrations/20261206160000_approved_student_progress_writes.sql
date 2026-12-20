begin;

-- Remove the old self-service FOR ALL policy, which allowed any signed-in
-- user to write their own progress regardless of student approval status.
drop policy if exists portal_progress_own on public.portal_learning_progress;

create policy portal_progress_read_own
  on public.portal_learning_progress
  for select to authenticated
  using (user_id = auth.uid());

create policy portal_progress_insert_approved
  on public.portal_learning_progress
  for insert to authenticated
  with check (
    user_id = auth.uid()
    and public.portal_access() = 'approved'
  );

create policy portal_progress_update_approved
  on public.portal_learning_progress
  for update to authenticated
  using (
    user_id = auth.uid()
    and public.portal_access() = 'approved'
  )
  with check (
    user_id = auth.uid()
    and public.portal_access() = 'approved'
  );

commit;
