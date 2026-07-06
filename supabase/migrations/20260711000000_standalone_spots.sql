-- A spot is a real place first, and a "course" is just a bundle of spots
-- someone picked — so a spot no longer has to belong to a course to exist.
alter table spots alter column course_id drop not null;

-- More real cities beyond the original 8 curated-course regions, so the spot
-- pool isn't limited to wherever a pre-made course happens to exist.
alter type region add value if not exists '인천';
alter type region add value if not exists '대구';
alter type region add value if not exists '대전';
alter type region add value if not exists '광주';
alter type region add value if not exists '울산';
alter type region add value if not exists '춘천';
alter type region add value if not exists '안동';
alter type region add value if not exists '통영';
