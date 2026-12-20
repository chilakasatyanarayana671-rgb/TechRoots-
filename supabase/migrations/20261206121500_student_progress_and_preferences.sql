begin;

create table if not exists public.portal_student_preferences(
  user_id uuid primary key references auth.users(id) on delete cascade,
  language text not null default 'en' check(language in ('en','te')),
  updated_at timestamptz not null default now()
);

create table if not exists public.portal_learning_progress(
  user_id uuid not null references auth.users(id) on delete cascade,
  topic_id uuid not null references public.portal_topics(id) on delete cascade,
  completed boolean not null default false,
  last_accessed_at timestamptz not null default now(),
  completed_at timestamptz,
  primary key(user_id, topic_id)
);

alter table public.portal_student_preferences enable row level security;
alter table public.portal_learning_progress enable row level security;

revoke all on public.portal_student_preferences, public.portal_learning_progress
  from public, anon, authenticated;
grant select,insert,update on public.portal_student_preferences
  to authenticated;
grant select,insert,update on public.portal_learning_progress
  to authenticated;

drop policy if exists portal_preferences_own on public.portal_student_preferences;
create policy portal_preferences_own
  on public.portal_student_preferences
  for all to authenticated
  using(user_id=auth.uid())
  with check(user_id=auth.uid());

drop policy if exists portal_progress_own on public.portal_learning_progress;
create policy portal_progress_own
  on public.portal_learning_progress
  for all to authenticated
  using(user_id=auth.uid())
  with check(user_id=auth.uid());

drop policy if exists portal_preferences_admin on public.portal_student_preferences;
create policy portal_preferences_admin
  on public.portal_student_preferences
  for all to authenticated
  using(public.portal_admin())
  with check(public.portal_admin());

drop policy if exists portal_progress_admin on public.portal_learning_progress;
create policy portal_progress_admin
  on public.portal_learning_progress
  for select to authenticated
  using(public.portal_admin());

create or replace function public.portal_touch_topic(
  topic_uuid uuid,
  mark_completed boolean default false
)
returns void
language plpgsql
security definer
set search_path=''
as $$
begin
  if public.portal_access() <> 'approved' then
    raise exception 'Only approved students can update learning progress';
  end if;

  insert into public.portal_learning_progress(
    user_id,
    topic_id,
    completed,
    last_accessed_at,
    completed_at
  )
  values (
    auth.uid(),
    topic_uuid,
    mark_completed,
    now(),
    case when mark_completed then now() else null end
  )
  on conflict(user_id,topic_id) do update
    set last_accessed_at=now(),
        completed=public.portal_learning_progress.completed or excluded.completed,
        completed_at=case
          when public.portal_learning_progress.completed or excluded.completed
          then coalesce(public.portal_learning_progress.completed_at,now())
          else null
        end;
end;
$$;

revoke all on function public.portal_touch_topic(uuid,boolean)
  from public,anon,authenticated;
grant execute on function public.portal_touch_topic(uuid,boolean)
  to authenticated;

commit;
