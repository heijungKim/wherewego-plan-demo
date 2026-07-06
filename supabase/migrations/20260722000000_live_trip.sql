-- 실시간 여행 진행 모드: 목적지 도착 체크 + 퀘스트 모드.
alter table plan_items add column visited_at timestamptz;

create table quest_completions (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users(id) on delete cascade,
  plan_item_id uuid not null references plan_items(id) on delete cascade,
  quest_key text not null,
  completed_at timestamptz not null default now(),
  unique (plan_item_id, quest_key)
);

create index quest_completions_plan_item_id_idx on quest_completions(plan_item_id);

alter table quest_completions enable row level security;

create policy "Users manage their own quest completions"
  on quest_completions for all
  using (auth.uid() = user_id)
  with check (auth.uid() = user_id);

grant select, insert, update, delete on quest_completions to authenticated;
