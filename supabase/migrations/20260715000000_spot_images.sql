-- Extra gallery photos per spot (TourAPI detailImage2), shown as a slideshow
-- in the spot detail popup. spots.image stays the single cover photo used in
-- cards/lists.

create table spot_images (
  id uuid primary key default gen_random_uuid(),
  spot_id text not null references spots(id) on delete cascade,
  url text not null,
  position integer not null default 0
);

create index spot_images_spot_id_idx on spot_images(spot_id, position);

alter table spot_images enable row level security;

create policy "Public read access to spot_images"
  on spot_images for select
  using (true);

grant select on spot_images to anon, authenticated;
