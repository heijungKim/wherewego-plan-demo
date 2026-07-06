-- A "plan" is now literally built by picking individual real spots and
-- stringing them together, rather than bundling pre-made courses.
alter table plan_items drop column course_id;
alter table plan_items add column spot_id text not null references spots(id) on delete cascade;

create index plan_items_spot_id_idx on plan_items(spot_id);
