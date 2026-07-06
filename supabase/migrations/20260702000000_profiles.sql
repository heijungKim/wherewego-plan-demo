-- User profile fields collected at signup

create type gender as enum ('남성', '여성', '선택안함');

create table profiles (
  id uuid primary key references auth.users(id) on delete cascade,
  name text not null,
  birth_date date not null,
  gender gender not null,
  phone text not null,
  created_at timestamptz not null default now()
);

alter table profiles enable row level security;

create policy "Users can read their own profile"
  on profiles for select
  using (auth.uid() = id);

create policy "Users can insert their own profile"
  on profiles for insert
  with check (auth.uid() = id);

create policy "Users can update their own profile"
  on profiles for update
  using (auth.uid() = id);

grant usage on schema public to anon, authenticated;
grant select, insert, update on profiles to authenticated;
