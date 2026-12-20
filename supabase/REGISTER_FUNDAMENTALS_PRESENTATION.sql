-- Upload the PPTX to the private portal-resources bucket first, using this
-- exact object name, then run this script in the Supabase SQL Editor.
begin;

do $$
declare
  object_name constant text := 'fundamentals-of-electronics-and-embedded-systems.pptx';
begin
  if to_regclass('public.portal_resources') is null then
    raise exception 'Missing public.portal_resources. Apply the student portal migrations first.';
  end if;

  if not exists (
    select 1
    from storage.buckets
    where id = 'portal-resources'
  ) then
    raise exception 'Missing portal-resources bucket. Apply the resource upload migration first.';
  end if;

  if not exists (
    select 1
    from storage.objects
    where bucket_id = 'portal-resources'
      and name = object_name
  ) then
    raise exception 'Upload the PPTX to portal-resources as % before running this script.', object_name;
  end if;

  insert into public.portal_resources (
    title_en,
    title_te,
    category,
    storage_path,
    published
  )
  values (
    'Fundamentals of Electronics and Embedded Systems',
    'Fundamentals of Electronics and Embedded Systems',
    'Electronics and Embedded Systems',
    object_name,
    true
  )
  on conflict (storage_path) do update
  set title_en = excluded.title_en,
      title_te = excluded.title_te,
      category = excluded.category,
      published = excluded.published;
end;
$$;

commit;
