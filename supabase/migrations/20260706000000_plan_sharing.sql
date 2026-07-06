-- Lets users publish a finished plan publicly and get liked by others.

alter table plans add column is_public boolean not null default false;
alter table plans add column region region;
alter table plans add column category category;
alter table plans add column concept concept;
alter table plans add column likes_count integer not null default 0;

create index plans_public_idx on plans(is_public) where is_public = true;
create index plans_public_filter_idx on plans(is_public, category, concept, region);

create table plan_likes (
  id uuid primary key default gen_random_uuid(),
  plan_id uuid not null references plans(id) on delete cascade,
  user_id uuid not null references auth.users(id) on delete cascade,
  created_at timestamptz not null default now(),
  unique (plan_id, user_id)
);

create index plan_likes_plan_id_idx on plan_likes(plan_id);

alter table plan_likes enable row level security;

create policy "Anyone signed in can read likes"
  on plan_likes for select
  using (true);

create policy "Users manage their own likes"
  on plan_likes for insert
  with check (auth.uid() = user_id);

create policy "Users remove their own likes"
  on plan_likes for delete
  using (auth.uid() = user_id);

grant select, insert, delete on plan_likes to authenticated;

-- Public plans (and their items) become readable by any signed-in user, in
-- addition to the existing "owner can do everything" policy.
create policy "Anyone can read public plans"
  on plans for select
  using (is_public = true);

create policy "Anyone can read items of public plans"
  on plan_items for select
  using (exists (select 1 from plans p where p.id = plan_items.plan_id and p.is_public = true));

-- Keep plans.likes_count in sync with plan_likes rows.
create function public.handle_plan_like_insert()
returns trigger
language plpgsql
security definer
set search_path = public
as $$
begin
  update plans set likes_count = likes_count + 1 where id = new.plan_id;
  return new;
end;
$$;

create function public.handle_plan_like_delete()
returns trigger
language plpgsql
security definer
set search_path = public
as $$
begin
  update plans set likes_count = greatest(likes_count - 1, 0) where id = old.plan_id;
  return old;
end;
$$;

create trigger plan_likes_after_insert
after insert on plan_likes
for each row execute function public.handle_plan_like_insert();

create trigger plan_likes_after_delete
after delete on plan_likes
for each row execute function public.handle_plan_like_delete();
