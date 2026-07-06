-- Expose only the safe, non-sensitive profile fields (name) so a plan's
-- creator can be shown to other users on shared plan pages. The base
-- `profiles` table stays locked down to its own row via existing RLS;
-- this view runs with the view owner's privileges, not the caller's, so it
-- deliberately bypasses that RLS to publish just the id/name pair.
create view public_profiles as
select id, name from profiles;

grant select on public_profiles to authenticated;
