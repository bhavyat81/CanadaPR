-- Canada Chat v1.2.2 – additive monitoring, mute, reads, and push support
-- Safe for the currently released app: new tables/functions only.
-- Run AFTER schema_v120 and schema_v121.

CREATE TABLE IF NOT EXISTS app_events (
  id UUID DEFAULT gen_random_uuid() PRIMARY KEY,
  user_id UUID REFERENCES auth.users(id) ON DELETE SET NULL,
  event_type TEXT NOT NULL,
  platform TEXT,
  device_id TEXT,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

CREATE INDEX IF NOT EXISTS app_events_type_created_idx
  ON app_events (event_type, created_at DESC);

ALTER TABLE app_events ENABLE ROW LEVEL SECURITY;

DROP POLICY IF EXISTS "Users can insert own app events" ON app_events;
CREATE POLICY "Users can insert own app events"
  ON app_events FOR INSERT
  WITH CHECK (auth.uid() = user_id OR user_id IS NULL);

-- No SELECT policy for regular users. Admins read through get_admin_monitoring().

CREATE TABLE IF NOT EXISTS group_mutes (
  user_id UUID NOT NULL REFERENCES profiles(id) ON DELETE CASCADE,
  group_key TEXT NOT NULL,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  PRIMARY KEY (user_id, group_key)
);

ALTER TABLE group_mutes ENABLE ROW LEVEL SECURITY;

DROP POLICY IF EXISTS "Users manage own mutes" ON group_mutes;
CREATE POLICY "Users manage own mutes"
  ON group_mutes FOR ALL
  USING (auth.uid() = user_id)
  WITH CHECK (auth.uid() = user_id);

CREATE TABLE IF NOT EXISTS group_reads (
  user_id UUID NOT NULL REFERENCES profiles(id) ON DELETE CASCADE,
  group_key TEXT NOT NULL,
  last_read_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  PRIMARY KEY (user_id, group_key)
);

ALTER TABLE group_reads ENABLE ROW LEVEL SECURITY;

DROP POLICY IF EXISTS "Users manage own reads" ON group_reads;
CREATE POLICY "Users manage own reads"
  ON group_reads FOR ALL
  USING (auth.uid() = user_id)
  WITH CHECK (auth.uid() = user_id);

CREATE TABLE IF NOT EXISTS push_tokens (
  id UUID DEFAULT gen_random_uuid() PRIMARY KEY,
  user_id UUID NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
  token TEXT NOT NULL,
  platform TEXT NOT NULL DEFAULT 'ios',
  created_at TIMESTAMPTZ DEFAULT now(),
  updated_at TIMESTAMPTZ DEFAULT now(),
  UNIQUE(user_id, token)
);

ALTER TABLE push_tokens ENABLE ROW LEVEL SECURITY;

DROP POLICY IF EXISTS "Users can manage own tokens" ON push_tokens;
CREATE POLICY "Users can manage own tokens"
  ON push_tokens FOR ALL
  USING (auth.uid() = user_id)
  WITH CHECK (auth.uid() = user_id);

CREATE OR REPLACE FUNCTION log_app_event(p_event_type TEXT, p_platform TEXT DEFAULT NULL, p_device_id TEXT DEFAULT NULL)
RETURNS void
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
BEGIN
  INSERT INTO app_events (user_id, event_type, platform, device_id)
  VALUES (auth.uid(), p_event_type, p_platform, p_device_id);
END;
$$;

REVOKE ALL ON FUNCTION log_app_event(TEXT, TEXT, TEXT) FROM PUBLIC;
GRANT EXECUTE ON FUNCTION log_app_event(TEXT, TEXT, TEXT) TO authenticated;
GRANT EXECUTE ON FUNCTION log_app_event(TEXT, TEXT, TEXT) TO anon;

CREATE OR REPLACE FUNCTION get_admin_monitoring(p_days INTEGER DEFAULT 7)
RETURNS jsonb
LANGUAGE plpgsql
STABLE
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  since TIMESTAMPTZ;
  result jsonb;
BEGIN
  IF NOT is_app_admin() THEN
    RAISE EXCEPTION 'insufficient_permissions';
  END IF;

  IF p_days <= 1 THEN
    since := date_trunc('day', now());
  ELSE
    since := now() - make_interval(days => p_days);
  END IF;

  SELECT jsonb_build_object(
    'range_days', p_days,
    'totals', jsonb_build_object(
      'signups', (SELECT COUNT(*) FROM profiles),
      'logins', (SELECT COUNT(*) FROM app_events WHERE event_type = 'login'),
      'deletions', (SELECT COUNT(*) FROM app_events WHERE event_type = 'account_deleted'),
      'first_opens', (SELECT COUNT(*) FROM app_events WHERE event_type = 'first_open')
    ),
    'period', jsonb_build_object(
      'signups', (SELECT COUNT(*) FROM profiles WHERE created_at >= since),
      'logins', (SELECT COUNT(*) FROM app_events WHERE event_type = 'login' AND created_at >= since),
      'deletions', (SELECT COUNT(*) FROM app_events WHERE event_type = 'account_deleted' AND created_at >= since),
      'first_opens', (SELECT COUNT(*) FROM app_events WHERE event_type = 'first_open' AND created_at >= since)
    ),
    'daily', COALESCE((
      SELECT jsonb_agg(row_to_json(d) ORDER BY d.day DESC)
      FROM (
        SELECT day::date AS day,
          COUNT(*) FILTER (WHERE kind = 'signup') AS signups,
          COUNT(*) FILTER (WHERE kind = 'login') AS logins,
          COUNT(*) FILTER (WHERE kind = 'account_deleted') AS deletions,
          COUNT(*) FILTER (WHERE kind = 'first_open') AS first_opens
        FROM (
          SELECT created_at::date AS day, 'signup' AS kind FROM profiles WHERE created_at >= since
          UNION ALL
          SELECT created_at::date, event_type FROM app_events
            WHERE created_at >= since AND event_type IN ('login', 'account_deleted', 'first_open')
        ) events
        GROUP BY day
      ) d
    ), '[]'::jsonb),
    'group_counts', COALESCE((
      SELECT jsonb_agg(jsonb_build_object('group_key', group_key, 'count', count) ORDER BY count DESC)
      FROM (
        SELECT group_key, COUNT(*)::int AS count
        FROM group_members
        GROUP BY group_key
      ) g
    ), '[]'::jsonb)
  ) INTO result;

  RETURN result;
END;
$$;

REVOKE ALL ON FUNCTION get_admin_monitoring(INTEGER) FROM PUBLIC;
GRANT EXECUTE ON FUNCTION get_admin_monitoring(INTEGER) TO authenticated;

CREATE OR REPLACE FUNCTION get_unread_counts()
RETURNS TABLE(group_key TEXT, unread INTEGER)
LANGUAGE sql
STABLE
SECURITY DEFINER
SET search_path = public
AS $$
  SELECT gm.group_key,
    COUNT(m.id)::int AS unread
  FROM group_members gm
  LEFT JOIN group_reads gr
    ON gr.user_id = gm.user_id AND gr.group_key = gm.group_key
  LEFT JOIN messages m
    ON m.group_month = gm.group_key
   AND m.sender_id <> gm.user_id
   AND m.created_at > COALESCE(gr.last_read_at, 'epoch'::timestamptz)
  WHERE gm.user_id = auth.uid()
  GROUP BY gm.group_key;
$$;

REVOKE ALL ON FUNCTION get_unread_counts() FROM PUBLIC;
GRANT EXECUTE ON FUNCTION get_unread_counts() TO authenticated;
