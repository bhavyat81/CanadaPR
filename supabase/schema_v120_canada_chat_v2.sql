-- Canada Chat v2 – additive, backward-compatible migration
-- Safe for the currently released app:
--   * only ADD COLUMN / CREATE TABLE / CREATE FUNCTION
--   * no drops, no data deletes, no breaking policy changes
--   * existing message inserts keep working
-- Run this in the Supabase SQL Editor before releasing the new app build.

-- 1. Optional profile preferences. Defaults keep existing users un-notified
--    until they opt in, and do not require the old app to know these columns.
ALTER TABLE profiles ADD COLUMN IF NOT EXISTS notifications_enabled BOOLEAN NOT NULL DEFAULT false;
ALTER TABLE profiles ADD COLUMN IF NOT EXISTS disclaimer_accepted_at TIMESTAMPTZ;

-- 2. Configurable admin allowlist. Used only inside SECURITY DEFINER functions.
CREATE TABLE IF NOT EXISTS admin_allowlist (
  email TEXT PRIMARY KEY
);

INSERT INTO admin_allowlist (email)
VALUES ('bhavyat81admin@gmail.com')
ON CONFLICT (email) DO NOTHING;

ALTER TABLE admin_allowlist ENABLE ROW LEVEL SECURITY;

-- No client policies: the table is readable only through SECURITY DEFINER helpers.

CREATE OR REPLACE FUNCTION is_app_admin()
RETURNS boolean
LANGUAGE sql
STABLE
SECURITY DEFINER
SET search_path = public
AS $$
  SELECT EXISTS (
    SELECT 1
    FROM auth.users u
    LEFT JOIN profiles p ON p.id = u.id
    WHERE u.id = auth.uid()
      AND (
        EXISTS (
          SELECT 1 FROM admin_allowlist a
          WHERE lower(a.email) = lower(u.email)
        )
        OR COALESCE(p.role, 'member') IN ('admin', 'creator_admin')
      )
  );
$$;

REVOKE ALL ON FUNCTION is_app_admin() FROM PUBLIC;
GRANT EXECUTE ON FUNCTION is_app_admin() TO authenticated;

-- 3. In-app notifications for joined-group activity.
CREATE TABLE IF NOT EXISTS user_notifications (
  id UUID DEFAULT gen_random_uuid() PRIMARY KEY,
  user_id UUID NOT NULL REFERENCES profiles(id) ON DELETE CASCADE,
  group_key TEXT,
  title TEXT NOT NULL,
  body TEXT,
  read_at TIMESTAMPTZ,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

CREATE INDEX IF NOT EXISTS user_notifications_user_created_idx
  ON user_notifications (user_id, created_at DESC);

ALTER TABLE user_notifications ENABLE ROW LEVEL SECURITY;

DROP POLICY IF EXISTS "Users can view own notifications" ON user_notifications;
CREATE POLICY "Users can view own notifications"
  ON user_notifications FOR SELECT
  USING (auth.uid() = user_id);

DROP POLICY IF EXISTS "Users can update own notifications" ON user_notifications;
CREATE POLICY "Users can update own notifications"
  ON user_notifications FOR UPDATE
  USING (auth.uid() = user_id)
  WITH CHECK (auth.uid() = user_id);

CREATE OR REPLACE FUNCTION notify_group_members_of_message()
RETURNS trigger
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
BEGIN
  INSERT INTO user_notifications (user_id, group_key, title, body)
  SELECT
    gm.user_id,
    NEW.group_month,
    'New message in your group',
    LEFT(COALESCE(NEW.sender_name, 'Someone') || ': ' || COALESCE(NEW.content, ''), 140)
  FROM group_members gm
  JOIN profiles p ON p.id = gm.user_id
  WHERE gm.group_key = NEW.group_month
    AND gm.user_id <> NEW.sender_id
    AND COALESCE(p.notifications_enabled, false) = true;

  RETURN NEW;
END;
$$;

DROP TRIGGER IF EXISTS on_new_message_notify_members ON messages;
CREATE TRIGGER on_new_message_notify_members
  AFTER INSERT ON messages
  FOR EACH ROW
  EXECUTE FUNCTION notify_group_members_of_message();

-- 4. Admin overview. Enforced in the database, not only in the UI.
CREATE OR REPLACE FUNCTION get_admin_overview()
RETURNS jsonb
LANGUAGE plpgsql
STABLE
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  result jsonb;
BEGIN
  IF NOT is_app_admin() THEN
    RAISE EXCEPTION 'insufficient_permissions';
  END IF;

  SELECT jsonb_build_object(
    'daily_signups', COALESCE((
      SELECT jsonb_agg(jsonb_build_object('day', day, 'count', count) ORDER BY day DESC)
      FROM (
        SELECT created_at::date AS day, COUNT(*)::int AS count
        FROM profiles
        GROUP BY created_at::date
        ORDER BY created_at::date DESC
        LIMIT 30
      ) daily
    ), '[]'::jsonb),
    'group_counts', COALESCE((
      SELECT jsonb_agg(jsonb_build_object('group_key', group_key, 'count', count) ORDER BY count DESC, group_key)
      FROM (
        SELECT group_key, COUNT(*)::int AS count
        FROM group_members
        GROUP BY group_key
      ) groups
    ), '[]'::jsonb),
    'users_by_group', COALESCE((
      SELECT jsonb_agg(jsonb_build_object(
        'group_key', gm.group_key,
        'user_id', gm.user_id,
        'display_name', COALESCE(p.display_name, 'Unknown'),
        'joined_at', gm.joined_at
      ) ORDER BY gm.group_key, p.display_name)
      FROM group_members gm
      LEFT JOIN profiles p ON p.id = gm.user_id
    ), '[]'::jsonb)
  ) INTO result;

  RETURN result;
END;
$$;

REVOKE ALL ON FUNCTION get_admin_overview() FROM PUBLIC;
GRANT EXECUTE ON FUNCTION get_admin_overview() TO authenticated;
