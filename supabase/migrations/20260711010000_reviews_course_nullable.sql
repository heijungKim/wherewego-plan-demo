-- Reviews on a standalone spot (no owning course) have no course to attach to.
alter table reviews alter column course_id drop not null;
