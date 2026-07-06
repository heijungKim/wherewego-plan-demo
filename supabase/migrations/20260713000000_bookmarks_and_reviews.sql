-- Bookmarks: private "save for later", separate from public likes.
create table plan_bookmarks (
  id uuid primary key default gen_random_uuid(),
  plan_id uuid not null references plans(id) on delete cascade,
  user_id uuid not null references auth.users(id) on delete cascade,
  created_at timestamptz not null default now(),
  unique (plan_id, user_id)
);

create index plan_bookmarks_user_id_idx on plan_bookmarks(user_id);

alter table plan_bookmarks enable row level security;

create policy "Users manage their own bookmarks"
  on plan_bookmarks for all
  using (auth.uid() = user_id)
  with check (auth.uid() = user_id);

grant select, insert, delete on plan_bookmarks to authenticated;

-- Real reviews written by signed-in users about a shared plan (as opposed to
-- the seeded `reviews` table, which covers curated courses/spots).
create table plan_reviews (
  id uuid primary key default gen_random_uuid(),
  plan_id uuid not null references plans(id) on delete cascade,
  user_id uuid not null references auth.users(id) on delete cascade,
  rating numeric(2,1) not null check (rating >= 1 and rating <= 5),
  content text not null,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  unique (plan_id, user_id)
);

create index plan_reviews_plan_id_idx on plan_reviews(plan_id);

alter table plan_reviews enable row level security;

create policy "Anyone signed in can read plan reviews"
  on plan_reviews for select
  using (true);

create policy "Users write their own plan reviews"
  on plan_reviews for insert
  with check (auth.uid() = user_id);

create policy "Users edit their own plan reviews"
  on plan_reviews for update
  using (auth.uid() = user_id)
  with check (auth.uid() = user_id);

create policy "Users delete their own plan reviews"
  on plan_reviews for delete
  using (auth.uid() = user_id);

grant select, insert, update, delete on plan_reviews to authenticated;
