-- Canada Chat v1.2.1 – additive only
-- Safe for the currently released app:
--   * ADD COLUMN only
--   * no drops, no deletes, no rewritten policies
-- Existing accounts, groups, and messages keep working.
-- Run this in the Supabase SQL Editor before releasing the new build.

ALTER TABLE profiles ADD COLUMN IF NOT EXISTS avatar TEXT;
ALTER TABLE profiles ADD COLUMN IF NOT EXISTS pnp_province TEXT;
ALTER TABLE profiles ADD COLUMN IF NOT EXISTS onboarding_completed_at TIMESTAMPTZ;
