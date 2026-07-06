-- Richer spot request submissions: a detailed 구/군 alongside the 시/도,
-- a reference photo, and a free-form list of "해볼 만한 것" recommendations.
alter table spot_requests
  add column district text,
  add column image_url text,
  add column highlights text[] not null default '{}';

-- Storage for the reference photo. Public read (these just support admin
-- review, no privacy concern); upload restricted to the uploader's own
-- folder (path is always "{user_id}/...").
insert into storage.buckets (id, name, public)
values ('spot-request-photos', 'spot-request-photos', true)
on conflict (id) do nothing;

create policy "Anyone can view spot request photos"
  on storage.objects for select
  using (bucket_id = 'spot-request-photos');

create policy "Users upload their own spot request photos"
  on storage.objects for insert
  with check (
    bucket_id = 'spot-request-photos'
    and auth.uid()::text = (storage.foldername(name))[1]
  );
