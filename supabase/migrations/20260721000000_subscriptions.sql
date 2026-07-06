-- Toss Payments 정기구독 (월 자동결제). billing_key is sensitive — no grant to
-- authenticated at all, even for the owner's own row; the user's sanitized
-- status (no billing_key) is fetched server-side with the service role and
-- passed down as props, same pattern as spot_requests/inquiries admin data.
create table subscriptions (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users(id) on delete cascade unique,
  customer_key text not null unique, -- Toss customerKey; = user_id as text
  billing_key text,
  status text not null default 'inactive' check (status in ('inactive', 'active', 'past_due', 'cancelled')),
  plan_amount integer not null default 9900,
  current_period_start timestamptz,
  current_period_end timestamptz,
  next_billing_at timestamptz,
  cancelled_at timestamptz,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create table subscription_payments (
  id uuid primary key default gen_random_uuid(),
  subscription_id uuid not null references subscriptions(id) on delete cascade,
  toss_payment_key text,
  order_id text not null,
  amount integer not null,
  status text not null check (status in ('success', 'failed')),
  failure_reason text,
  paid_at timestamptz not null default now()
);

create index subscription_payments_subscription_id_idx on subscription_payments(subscription_id);

alter table subscriptions enable row level security;
alter table subscription_payments enable row level security;

-- No policies at all — only service_role touches these tables (RLS-bypassed
-- but still needs the explicit grant, per this project's convention).
grant select, insert, update on subscriptions to service_role;
grant select, insert on subscription_payments to service_role;
