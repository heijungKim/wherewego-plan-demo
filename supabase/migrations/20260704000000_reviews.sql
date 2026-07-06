-- Sample reviews shown on trending course cards

create table reviews (
  id uuid primary key default gen_random_uuid(),
  course_id text not null references courses(id) on delete cascade,
  author text not null,
  rating numeric(2,1) not null,
  content text not null,
  created_at timestamptz not null default now()
);

create index reviews_course_id_idx on reviews(course_id);

alter table reviews enable row level security;

create policy "Public read access to reviews"
  on reviews for select
  using (true);

grant select on reviews to anon, authenticated;
