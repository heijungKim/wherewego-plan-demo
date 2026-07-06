-- Core content tables for "오늘 어디가?"

create type category as enum ('자연', '도심', '문화', '액티비티', '휴양');
create type concept as enum ('혼자', '커플', '가족', '친구', '반려동물');
create type region as enum ('서울', '부산', '제주', '강릉', '여수', '경주', '전주', '속초');
create type spot_type as enum ('명소', '맛집', '놀거리');

create table courses (
  id text primary key,
  title text not null,
  region region not null,
  category category not null,
  concept concept not null,
  cover_image text not null,
  tags text[] not null default '{}',
  rating numeric(2,1) not null default 0,
  likes integer not null default 0,
  description text not null default '',
  trending boolean not null default false,
  created_at timestamptz not null default now()
);

create table spots (
  id text primary key,
  course_id text not null references courses(id) on delete cascade,
  name text not null,
  type spot_type not null,
  region region not null,
  image text not null,
  description text not null default '',
  rating numeric(2,1) not null default 0,
  created_at timestamptz not null default now()
);

create index spots_course_id_idx on spots(course_id);
create index spots_region_idx on spots(region);
create index courses_filter_idx on courses(category, concept, region);

alter table courses enable row level security;
alter table spots enable row level security;

create policy "Public read access to courses"
  on courses for select
  using (true);

create policy "Public read access to spots"
  on spots for select
  using (true);

grant usage on schema public to anon, authenticated;
grant select on courses to anon, authenticated;
grant select on spots to anon, authenticated;
