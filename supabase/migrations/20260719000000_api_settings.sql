-- Lets the admin set/rotate third-party API keys (Anthropic, Kakao, ODsay,
-- Google Places, Naver) from /admin/settings instead of editing .env.local
-- and restarting the server. RLS is enabled with zero policies — only
-- service_role (which bypasses RLS but still needs the table grant, per this
-- project's convention of never relying on default privileges) may touch it;
-- anon and authenticated get nothing.
create table api_settings (
  key text primary key,
  value text,
  updated_at timestamptz not null default now()
);

alter table api_settings enable row level security;

grant select, insert, update on api_settings to service_role;
