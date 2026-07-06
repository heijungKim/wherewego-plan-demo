-- General user inquiries/support questions (문의사항), separate from
-- spot_requests (which are specifically "please add this place"). Same
-- admin-review shape: users see only their own, admin uses the service role
-- to see and reply to all.
create table inquiries (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users(id) on delete cascade,
  subject text not null,
  content text not null,
  status text not null default 'pending' check (status in ('pending', 'answered', 'closed')),
  admin_reply text,
  replied_at timestamptz,
  created_at timestamptz not null default now()
);

create index inquiries_user_id_idx on inquiries(user_id);

alter table inquiries enable row level security;

create policy "Users read their own inquiries"
  on inquiries for select
  using (auth.uid() = user_id);

create policy "Users submit their own inquiries"
  on inquiries for insert
  with check (auth.uid() = user_id);

grant select, insert on inquiries to authenticated;

-- service_role bypasses RLS but still needs the explicit table grant (see
-- spot_requests migration for why — this project doesn't rely on default
-- privileges).
grant select, update on inquiries to service_role;
