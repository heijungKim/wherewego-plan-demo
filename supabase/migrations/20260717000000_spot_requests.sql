-- User-submitted "please add this spot" requests. There's no admin role
-- concept anywhere else in this app, so review happens via a single-owner
-- admin page gated by ADMIN_EMAIL (see src/app/admin/spot-requests) using the
-- service-role key to bypass RLS — regular users can only see their own.
create table spot_requests (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users(id) on delete cascade,
  name text not null,
  region text,
  type text,
  address text,
  reason text,
  status text not null default 'pending' check (status in ('pending', 'approved', 'rejected')),
  created_at timestamptz not null default now()
);

create index spot_requests_user_id_idx on spot_requests(user_id);

alter table spot_requests enable row level security;

create policy "Users read their own spot requests"
  on spot_requests for select
  using (auth.uid() = user_id);

create policy "Users submit their own spot requests"
  on spot_requests for insert
  with check (auth.uid() = user_id);

grant select, insert on spot_requests to authenticated;

-- service_role bypasses RLS but still needs an explicit table grant here —
-- this project doesn't rely on default privileges (see every other table's
-- migration), so without this the admin page's service-role client would
-- silently get an empty list back instead of an error.
grant select, update on spot_requests to service_role;
