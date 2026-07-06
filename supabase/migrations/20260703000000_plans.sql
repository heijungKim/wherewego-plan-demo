-- Review count detail for courses, and user-built travel plans

alter table courses add column review_count integer not null default 0;

create table plans (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users(id) on delete cascade,
  title text not null,
  created_at timestamptz not null default now()
);

create table plan_items (
  id uuid primary key default gen_random_uuid(),
  plan_id uuid not null references plans(id) on delete cascade,
  user_id uuid not null references auth.users(id) on delete cascade,
  course_id text not null references courses(id) on delete cascade,
  position integer not null default 0,
  created_at timestamptz not null default now()
);

create index plans_user_id_idx on plans(user_id);
create index plan_items_plan_id_idx on plan_items(plan_id);

alter table plans enable row level security;
alter table plan_items enable row level security;

create policy "Users manage their own plans"
  on plans for all
  using (auth.uid() = user_id)
  with check (auth.uid() = user_id);

create policy "Users manage their own plan items"
  on plan_items for all
  using (auth.uid() = user_id)
  with check (auth.uid() = user_id);

grant select, insert, update, delete on plans to authenticated;
grant select, insert, update, delete on plan_items to authenticated;
