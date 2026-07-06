-- Real, type-specific "recommended" facts pulled straight from TourAPI's
-- detailIntro2 fields (e.g. a restaurant's registered 대표메뉴, an
-- attraction's 체험안내, a festival's 프로그램). Never generated/guessed —
-- if the source field is empty for a spot, no rows exist for it.

create table spot_highlights (
  id uuid primary key default gen_random_uuid(),
  spot_id text not null references spots(id) on delete cascade,
  category text not null,
  item text not null,
  position integer not null default 0
);

create index spot_highlights_spot_id_idx on spot_highlights(spot_id, position);

alter table spot_highlights enable row level security;

create policy "Public read access to spot_highlights"
  on spot_highlights for select
  using (true);

grant select on spot_highlights to anon, authenticated;
