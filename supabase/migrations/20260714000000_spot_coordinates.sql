-- Real lat/lng for map display, sourced from TourAPI (mapx/mapy).
alter table spots add column latitude numeric(9,6);
alter table spots add column longitude numeric(9,6);
