-- Canada Chat – additive primary group.
-- Safe for existing users: one nullable column, no backfill, no rewritten rows.
-- If the column is missing, the app falls back to the user's earliest joined group.

ALTER TABLE profiles ADD COLUMN IF NOT EXISTS primary_group_key TEXT;
ALTER TABLE profiles ADD COLUMN IF NOT EXISTS home_hidden_groups TEXT[] DEFAULT '{}';
