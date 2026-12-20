begin;

alter table public.team_members
  add column if not exists photo_path text,
  add column if not exists qualification_te text,
  add column if not exists biography_te text,
  add column if not exists role_te text;

create or replace function public.guard_team_member_limit()
returns trigger
language plpgsql
security definer
set search_path=''
as $$
declare
  host_count integer;
begin
  if new.deleted_at is null then
    select count(*) into host_count
    from public.team_members
    where deleted_at is null
      and id is distinct from new.id;

    if host_count >= 5 then
      raise exception 'Meet Our Team supports exactly five host profiles';
    end if;
  end if;
  return new;
end;
$$;

revoke all on function public.guard_team_member_limit()
  from public,anon,authenticated;

drop trigger if exists guard_team_member_limit on public.team_members;
create trigger guard_team_member_limit
before insert or update on public.team_members
for each row execute function public.guard_team_member_limit();

insert into storage.buckets(
  id,
  name,
  public,
  file_size_limit,
  allowed_mime_types
)
values(
  'team-photos',
  'team-photos',
  true,
  5242880,
  array['image/jpeg','image/png','image/webp']
)
on conflict(id) do update
set public=excluded.public,
    file_size_limit=excluded.file_size_limit,
    allowed_mime_types=excluded.allowed_mime_types;

drop policy if exists team_photo_admin on storage.objects;
create policy team_photo_admin
  on storage.objects
  for all to authenticated
  using(bucket_id='team-photos' and public.portal_admin())
  with check(bucket_id='team-photos' and public.portal_admin());

drop policy if exists team_photo_public on storage.objects;
create policy team_photo_public
  on storage.objects
  for select
  using(bucket_id='team-photos');

commit;
