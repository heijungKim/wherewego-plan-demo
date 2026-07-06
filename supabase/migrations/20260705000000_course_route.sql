-- Turns each course into an ordered route: stops (spots) get a 1..N position,
-- and reviews can now be attached to a specific stop as well as a course.

alter table spots add column position integer not null default 0;
alter table reviews add column spot_id text references spots(id) on delete cascade;

create index spots_course_position_idx on spots(course_id, position);
create index reviews_spot_id_idx on reviews(spot_id);
