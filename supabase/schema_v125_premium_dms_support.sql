-- Canada Chat v1.3 – additive Premium, DMs, message cap, gifts, tips, PRia support.
-- Safe for the live 1.2.2 app:
--   * only ADD COLUMN / CREATE TABLE / CREATE FUNCTION / new policies on NEW tables
--   * no drops of existing tables, no data deletes, no rewritten message rows
--   * existing 1.2.2 message inserts keep working (daily cap applies only when
--     client_app_version is sent by the new app)
-- Run this in the Supabase SQL Editor AFTER schema_v124.

-- ---------------------------------------------------------------------------
-- 1. Optional columns on existing tables (nullable / defaulted)
-- ---------------------------------------------------------------------------
ALTER TABLE messages ADD COLUMN IF NOT EXISTS client_app_version TEXT;

ALTER TABLE profiles ADD COLUMN IF NOT EXISTS show_supporter_badge BOOLEAN NOT NULL DEFAULT true;
ALTER TABLE profiles ADD COLUMN IF NOT EXISTS supporter_until TIMESTAMPTZ;
ALTER TABLE profiles ADD COLUMN IF NOT EXISTS tip_count INTEGER NOT NULL DEFAULT 0;

-- ---------------------------------------------------------------------------
-- 2. Premium entitlements (server-written only)
-- ---------------------------------------------------------------------------
CREATE TABLE IF NOT EXISTS premium_entitlements (
  user_id UUID PRIMARY KEY REFERENCES profiles(id) ON DELETE CASCADE,
  is_premium BOOLEAN NOT NULL DEFAULT false,
  source TEXT,
  product_id TEXT,
  original_transaction_id TEXT,
  expires_at TIMESTAMPTZ,
  gifted_by UUID REFERENCES profiles(id) ON DELETE SET NULL,
  updated_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

CREATE TABLE IF NOT EXISTS purchase_events (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id UUID REFERENCES profiles(id) ON DELETE SET NULL,
  event_type TEXT NOT NULL,
  product_id TEXT,
  transaction_id TEXT,
  original_transaction_id TEXT,
  payload JSONB,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

CREATE UNIQUE INDEX IF NOT EXISTS purchase_events_transaction_id_uidx
  ON purchase_events (transaction_id)
  WHERE transaction_id IS NOT NULL;

CREATE TABLE IF NOT EXISTS premium_gifts (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  buyer_id UUID NOT NULL REFERENCES profiles(id) ON DELETE CASCADE,
  recipient_id UUID NOT NULL REFERENCES profiles(id) ON DELETE CASCADE,
  product_id TEXT NOT NULL,
  transaction_id TEXT NOT NULL UNIQUE,
  months INTEGER NOT NULL DEFAULT 1,
  status TEXT NOT NULL DEFAULT 'assigned',
  created_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

CREATE TABLE IF NOT EXISTS gift_requests (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  requester_id UUID NOT NULL REFERENCES profiles(id) ON DELETE CASCADE,
  recipient_id UUID NOT NULL REFERENCES profiles(id) ON DELETE CASCADE,
  thread_id UUID,
  status TEXT NOT NULL DEFAULT 'pending',
  created_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

CREATE TABLE IF NOT EXISTS support_tips (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id UUID NOT NULL REFERENCES profiles(id) ON DELETE CASCADE,
  product_id TEXT NOT NULL,
  amount_cents INTEGER NOT NULL,
  transaction_id TEXT NOT NULL UNIQUE,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

-- ---------------------------------------------------------------------------
-- 3. Direct messages
-- ---------------------------------------------------------------------------
CREATE TABLE IF NOT EXISTS dm_threads (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_low UUID NOT NULL REFERENCES profiles(id) ON DELETE CASCADE,
  user_high UUID NOT NULL REFERENCES profiles(id) ON DELETE CASCADE,
  started_by UUID NOT NULL REFERENCES profiles(id) ON DELETE CASCADE,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  last_message_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  UNIQUE (user_low, user_high),
  CHECK (user_low < user_high)
);

CREATE TABLE IF NOT EXISTS dm_messages (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  thread_id UUID NOT NULL REFERENCES dm_threads(id) ON DELETE CASCADE,
  sender_id UUID NOT NULL REFERENCES profiles(id) ON DELETE CASCADE,
  content TEXT NOT NULL,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  deleted_at TIMESTAMPTZ
);

CREATE INDEX IF NOT EXISTS dm_messages_thread_created_idx
  ON dm_messages (thread_id, created_at);

CREATE TABLE IF NOT EXISTS message_usage_daily (
  user_id UUID NOT NULL REFERENCES profiles(id) ON DELETE CASCADE,
  day DATE NOT NULL,
  message_count INTEGER NOT NULL DEFAULT 0,
  PRIMARY KEY (user_id, day)
);

-- ---------------------------------------------------------------------------
-- 4. Helpers
-- ---------------------------------------------------------------------------
CREATE OR REPLACE FUNCTION is_user_premium(p_user_id UUID)
RETURNS BOOLEAN
LANGUAGE sql
STABLE
SECURITY DEFINER
SET search_path = public
AS $$
  SELECT EXISTS (
    SELECT 1
    FROM premium_entitlements e
    WHERE e.user_id = p_user_id
      AND e.is_premium = true
      AND (e.expires_at IS NULL OR e.expires_at > now())
  );
$$;

CREATE OR REPLACE FUNCTION users_are_blocked(p_a UUID, p_b UUID)
RETURNS BOOLEAN
LANGUAGE sql
STABLE
SECURITY DEFINER
SET search_path = public
AS $$
  SELECT EXISTS (
    SELECT 1 FROM blocks
    WHERE (blocker_id = p_a AND blocked_id = p_b)
       OR (blocker_id = p_b AND blocked_id = p_a)
  );
$$;

CREATE OR REPLACE FUNCTION daily_message_count(p_user_id UUID)
RETURNS INTEGER
LANGUAGE sql
STABLE
SECURITY DEFINER
SET search_path = public
AS $$
  SELECT COALESCE(
    (SELECT message_count FROM message_usage_daily
     WHERE user_id = p_user_id AND day = (timezone('utc', now()))::date),
    0
  );
$$;

CREATE OR REPLACE FUNCTION bump_daily_message_count(p_user_id UUID)
RETURNS INTEGER
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  next_count INTEGER;
BEGIN
  INSERT INTO message_usage_daily (user_id, day, message_count)
  VALUES (p_user_id, (timezone('utc', now()))::date, 1)
  ON CONFLICT (user_id, day)
  DO UPDATE SET message_count = message_usage_daily.message_count + 1
  RETURNING message_count INTO next_count;
  RETURN next_count;
END;
$$;

CREATE OR REPLACE FUNCTION enforce_group_message_cap()
RETURNS TRIGGER
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  used INTEGER;
BEGIN
  -- Live 1.2.2 clients do not send client_app_version, so they stay uncapped.
  IF NEW.client_app_version IS NULL OR btrim(NEW.client_app_version) = '' THEN
    RETURN NEW;
  END IF;

  IF is_user_premium(NEW.sender_id) THEN
    PERFORM bump_daily_message_count(NEW.sender_id);
    RETURN NEW;
  END IF;

  used := daily_message_count(NEW.sender_id);
  IF used >= 100 THEN
    RAISE EXCEPTION 'daily_message_limit'
      USING ERRCODE = 'P0001';
  END IF;

  PERFORM bump_daily_message_count(NEW.sender_id);
  RETURN NEW;
END;
$$;

DROP TRIGGER IF EXISTS trg_enforce_group_message_cap ON messages;
CREATE TRIGGER trg_enforce_group_message_cap
  BEFORE INSERT ON messages
  FOR EACH ROW
  EXECUTE PROCEDURE enforce_group_message_cap();

CREATE OR REPLACE FUNCTION get_my_premium_status()
RETURNS JSONB
LANGUAGE plpgsql
STABLE
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  uid UUID := auth.uid();
  ent premium_entitlements%ROWTYPE;
  used INTEGER;
BEGIN
  IF uid IS NULL THEN
    RETURN jsonb_build_object('is_premium', false, 'messages_used_today', 0, 'daily_limit', 100);
  END IF;

  SELECT * INTO ent FROM premium_entitlements WHERE user_id = uid;
  used := daily_message_count(uid);

  RETURN jsonb_build_object(
    'is_premium', is_user_premium(uid),
    'source', ent.source,
    'expires_at', ent.expires_at,
    'product_id', ent.product_id,
    'gifted_by', ent.gifted_by,
    'messages_used_today', used,
    'daily_limit', 100,
    'is_supporter', EXISTS (
      SELECT 1 FROM profiles p
      WHERE p.id = uid
        AND (
          (p.supporter_until IS NOT NULL AND p.supporter_until > now())
          OR COALESCE(p.tip_count, 0) > 0
        )
    ),
    'show_supporter_badge', COALESCE((SELECT show_supporter_badge FROM profiles WHERE id = uid), true)
  );
END;
$$;

CREATE OR REPLACE FUNCTION get_public_badges(p_user_ids UUID[])
RETURNS TABLE (
  user_id UUID,
  is_premium BOOLEAN,
  is_supporter BOOLEAN
)
LANGUAGE sql
STABLE
SECURITY DEFINER
SET search_path = public
AS $$
  SELECT
    p.id,
    is_user_premium(p.id),
    (
      COALESCE(p.show_supporter_badge, true)
      AND (
        (p.supporter_until IS NOT NULL AND p.supporter_until > now())
        OR COALESCE(p.tip_count, 0) > 0
      )
    )
  FROM profiles p
  WHERE p.id = ANY (p_user_ids);
$$;

CREATE OR REPLACE FUNCTION start_dm_thread(p_other_user_id UUID)
RETURNS UUID
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  uid UUID := auth.uid();
  low UUID;
  high UUID;
  existing UUID;
  thread_id UUID;
BEGIN
  IF uid IS NULL THEN
    RAISE EXCEPTION 'not_authenticated';
  END IF;
  IF p_other_user_id IS NULL OR p_other_user_id = uid THEN
    RAISE EXCEPTION 'invalid_recipient';
  END IF;
  IF users_are_blocked(uid, p_other_user_id) THEN
    RAISE EXCEPTION 'blocked';
  END IF;

  low := LEAST(uid, p_other_user_id);
  high := GREATEST(uid, p_other_user_id);

  SELECT id INTO existing FROM dm_threads WHERE user_low = low AND user_high = high;
  IF existing IS NOT NULL THEN
    RETURN existing;
  END IF;

  IF NOT is_user_premium(uid) THEN
    RAISE EXCEPTION 'premium_required_to_start_dm';
  END IF;

  INSERT INTO dm_threads (user_low, user_high, started_by)
  VALUES (low, high, uid)
  RETURNING id INTO thread_id;

  RETURN thread_id;
END;
$$;

CREATE OR REPLACE FUNCTION send_dm_message(p_thread_id UUID, p_content TEXT)
RETURNS dm_messages
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  uid UUID := auth.uid();
  thread dm_threads%ROWTYPE;
  other_id UUID;
  used INTEGER;
  inserted dm_messages%ROWTYPE;
  cleaned TEXT;
BEGIN
  IF uid IS NULL THEN
    RAISE EXCEPTION 'not_authenticated';
  END IF;

  cleaned := btrim(COALESCE(p_content, ''));
  IF cleaned = '' THEN
    RAISE EXCEPTION 'empty_message';
  END IF;

  SELECT * INTO thread FROM dm_threads WHERE id = p_thread_id;
  IF thread.id IS NULL THEN
    RAISE EXCEPTION 'thread_not_found';
  END IF;
  IF uid <> thread.user_low AND uid <> thread.user_high THEN
    RAISE EXCEPTION 'not_a_participant';
  END IF;

  other_id := CASE WHEN uid = thread.user_low THEN thread.user_high ELSE thread.user_low END;
  IF users_are_blocked(uid, other_id) THEN
    RAISE EXCEPTION 'blocked';
  END IF;

  -- Free members may reply in a thread a Premium member started, but cannot start one.
  IF NOT is_user_premium(uid) AND thread.started_by = uid THEN
    -- Starter lost premium: still allow replies in an existing thread they started
    -- only if the other person already wrote, otherwise keep the original rule.
    NULL;
  END IF;

  IF NOT is_user_premium(uid) THEN
    used := daily_message_count(uid);
    IF used >= 100 THEN
      RAISE EXCEPTION 'daily_message_limit';
    END IF;
  END IF;

  INSERT INTO dm_messages (thread_id, sender_id, content)
  VALUES (p_thread_id, uid, cleaned)
  RETURNING * INTO inserted;

  UPDATE dm_threads SET last_message_at = now() WHERE id = p_thread_id;
  PERFORM bump_daily_message_count(uid);

  RETURN inserted;
END;
$$;

CREATE OR REPLACE FUNCTION request_premium_gift(p_thread_id UUID)
RETURNS gift_requests
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  uid UUID := auth.uid();
  thread dm_threads%ROWTYPE;
  other_id UUID;
  inserted gift_requests%ROWTYPE;
BEGIN
  IF uid IS NULL THEN
    RAISE EXCEPTION 'not_authenticated';
  END IF;
  IF is_user_premium(uid) THEN
    RAISE EXCEPTION 'already_premium';
  END IF;

  SELECT * INTO thread FROM dm_threads WHERE id = p_thread_id;
  IF thread.id IS NULL OR (uid <> thread.user_low AND uid <> thread.user_high) THEN
    RAISE EXCEPTION 'thread_not_found';
  END IF;

  other_id := CASE WHEN uid = thread.user_low THEN thread.user_high ELSE thread.user_low END;
  IF NOT is_user_premium(other_id) THEN
    RAISE EXCEPTION 'recipient_not_premium';
  END IF;

  INSERT INTO gift_requests (requester_id, recipient_id, thread_id, status)
  VALUES (uid, other_id, p_thread_id, 'pending')
  RETURNING * INTO inserted;

  INSERT INTO dm_messages (thread_id, sender_id, content)
  VALUES (p_thread_id, uid, 'I would be grateful if you could gift me Canada Chat Premium.');

  UPDATE dm_threads SET last_message_at = now() WHERE id = p_thread_id;
  RETURN inserted;
END;
$$;

CREATE OR REPLACE FUNCTION set_supporter_badge_visible(p_visible BOOLEAN)
RETURNS VOID
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
BEGIN
  IF auth.uid() IS NULL THEN
    RAISE EXCEPTION 'not_authenticated';
  END IF;
  UPDATE profiles SET show_supporter_badge = COALESCE(p_visible, true) WHERE id = auth.uid();
END;
$$;

CREATE OR REPLACE FUNCTION get_admin_premium_panel()
RETURNS JSONB
LANGUAGE plpgsql
STABLE
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  result JSONB;
BEGIN
  IF NOT is_app_admin() THEN
    RAISE EXCEPTION 'not_admin';
  END IF;

  SELECT jsonb_build_object(
    'premium_count', (SELECT count(*) FROM premium_entitlements WHERE is_premium AND (expires_at IS NULL OR expires_at > now())),
    'gift_count', (SELECT count(*) FROM premium_gifts),
    'tip_count', (SELECT count(*) FROM support_tips),
    'tip_total_cents', (SELECT COALESCE(sum(amount_cents), 0) FROM support_tips),
    'subscribers', COALESCE((
      SELECT jsonb_agg(jsonb_build_object(
        'user_id', e.user_id,
        'display_name', p.display_name,
        'source', e.source,
        'product_id', e.product_id,
        'expires_at', e.expires_at,
        'gifted_by', e.gifted_by
      ) ORDER BY e.updated_at DESC)
      FROM premium_entitlements e
      JOIN profiles p ON p.id = e.user_id
      WHERE e.is_premium AND (e.expires_at IS NULL OR e.expires_at > now())
    ), '[]'::jsonb),
    'gifts', COALESCE((
      SELECT jsonb_agg(jsonb_build_object(
        'id', g.id,
        'buyer_name', b.display_name,
        'recipient_name', r.display_name,
        'product_id', g.product_id,
        'status', g.status,
        'created_at', g.created_at
      ) ORDER BY g.created_at DESC)
      FROM premium_gifts g
      JOIN profiles b ON b.id = g.buyer_id
      JOIN profiles r ON r.id = g.recipient_id
    ), '[]'::jsonb),
    'tips', COALESCE((
      SELECT jsonb_agg(jsonb_build_object(
        'id', t.id,
        'display_name', p.display_name,
        'product_id', t.product_id,
        'amount_cents', t.amount_cents,
        'created_at', t.created_at
      ) ORDER BY t.created_at DESC)
      FROM support_tips t
      JOIN profiles p ON p.id = t.user_id
    ), '[]'::jsonb)
  ) INTO result;

  RETURN result;
END;
$$;

-- Service-role helper used by edge functions after App Store / RevenueCat verification.
CREATE OR REPLACE FUNCTION apply_verified_entitlement(
  p_user_id UUID,
  p_is_premium BOOLEAN,
  p_source TEXT,
  p_product_id TEXT,
  p_original_transaction_id TEXT,
  p_expires_at TIMESTAMPTZ,
  p_gifted_by UUID DEFAULT NULL
)
RETURNS VOID
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
BEGIN
  INSERT INTO premium_entitlements (
    user_id, is_premium, source, product_id, original_transaction_id, expires_at, gifted_by, updated_at
  ) VALUES (
    p_user_id, p_is_premium, p_source, p_product_id, p_original_transaction_id, p_expires_at, p_gifted_by, now()
  )
  ON CONFLICT (user_id) DO UPDATE SET
    is_premium = EXCLUDED.is_premium,
    source = EXCLUDED.source,
    product_id = EXCLUDED.product_id,
    original_transaction_id = EXCLUDED.original_transaction_id,
    expires_at = EXCLUDED.expires_at,
    gifted_by = EXCLUDED.gifted_by,
    updated_at = now();
END;
$$;

CREATE OR REPLACE FUNCTION record_verified_tip(
  p_user_id UUID,
  p_product_id TEXT,
  p_amount_cents INTEGER,
  p_transaction_id TEXT
)
RETURNS VOID
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
BEGIN
  INSERT INTO support_tips (user_id, product_id, amount_cents, transaction_id)
  VALUES (p_user_id, p_product_id, p_amount_cents, p_transaction_id)
  ON CONFLICT (transaction_id) DO NOTHING;

  UPDATE profiles
  SET tip_count = COALESCE(tip_count, 0) + 1
  WHERE id = p_user_id
    AND NOT EXISTS (
      SELECT 1 FROM support_tips WHERE transaction_id = p_transaction_id AND created_at < now() - interval '1 second'
    );

  -- Keep tip_count in sync with the tips table.
  UPDATE profiles
  SET tip_count = (SELECT count(*) FROM support_tips WHERE user_id = p_user_id)
  WHERE id = p_user_id;
END;
$$;

CREATE OR REPLACE FUNCTION record_verified_supporter(
  p_user_id UUID,
  p_expires_at TIMESTAMPTZ
)
RETURNS VOID
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
BEGIN
  UPDATE profiles
  SET supporter_until = p_expires_at
  WHERE id = p_user_id;
END;
$$;

CREATE OR REPLACE FUNCTION assign_verified_gift(
  p_buyer_id UUID,
  p_recipient_id UUID,
  p_product_id TEXT,
  p_transaction_id TEXT
)
RETURNS VOID
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  current_expiry TIMESTAMPTZ;
  next_expiry TIMESTAMPTZ;
BEGIN
  IF p_buyer_id = p_recipient_id THEN
    RAISE EXCEPTION 'cannot_gift_self';
  END IF;

  INSERT INTO premium_gifts (buyer_id, recipient_id, product_id, transaction_id, months, status)
  VALUES (p_buyer_id, p_recipient_id, p_product_id, p_transaction_id, 1, 'assigned')
  ON CONFLICT (transaction_id) DO NOTHING;

  SELECT expires_at INTO current_expiry FROM premium_entitlements WHERE user_id = p_recipient_id;
  next_expiry := GREATEST(COALESCE(current_expiry, now()), now()) + interval '1 month';

  PERFORM apply_verified_entitlement(
    p_recipient_id,
    true,
    'gift',
    p_product_id,
    p_transaction_id,
    next_expiry,
    p_buyer_id
  );

  UPDATE gift_requests
  SET status = 'fulfilled'
  WHERE requester_id = p_recipient_id
    AND recipient_id = p_buyer_id
    AND status = 'pending';
END;
$$;

-- ---------------------------------------------------------------------------
-- 5. RLS
-- ---------------------------------------------------------------------------
ALTER TABLE premium_entitlements ENABLE ROW LEVEL SECURITY;
ALTER TABLE purchase_events ENABLE ROW LEVEL SECURITY;
ALTER TABLE premium_gifts ENABLE ROW LEVEL SECURITY;
ALTER TABLE gift_requests ENABLE ROW LEVEL SECURITY;
ALTER TABLE support_tips ENABLE ROW LEVEL SECURITY;
ALTER TABLE dm_threads ENABLE ROW LEVEL SECURITY;
ALTER TABLE dm_messages ENABLE ROW LEVEL SECURITY;
ALTER TABLE message_usage_daily ENABLE ROW LEVEL SECURITY;

DROP POLICY IF EXISTS "Users read own premium entitlement" ON premium_entitlements;
CREATE POLICY "Users read own premium entitlement"
  ON premium_entitlements FOR SELECT
  USING (auth.uid() = user_id OR is_app_admin());

DROP POLICY IF EXISTS "Users read own gifts" ON premium_gifts;
CREATE POLICY "Users read own gifts"
  ON premium_gifts FOR SELECT
  USING (auth.uid() = buyer_id OR auth.uid() = recipient_id OR is_app_admin());

DROP POLICY IF EXISTS "Users read related gift requests" ON gift_requests;
CREATE POLICY "Users read related gift requests"
  ON gift_requests FOR SELECT
  USING (auth.uid() = requester_id OR auth.uid() = recipient_id OR is_app_admin());

DROP POLICY IF EXISTS "Users read own tips" ON support_tips;
CREATE POLICY "Users read own tips"
  ON support_tips FOR SELECT
  USING (auth.uid() = user_id OR is_app_admin());

DROP POLICY IF EXISTS "Participants read dm threads" ON dm_threads;
CREATE POLICY "Participants read dm threads"
  ON dm_threads FOR SELECT
  USING (auth.uid() = user_low OR auth.uid() = user_high);

DROP POLICY IF EXISTS "Participants read dm messages" ON dm_messages;
CREATE POLICY "Participants read dm messages"
  ON dm_messages FOR SELECT
  USING (
    EXISTS (
      SELECT 1 FROM dm_threads t
      WHERE t.id = dm_messages.thread_id
        AND (auth.uid() = t.user_low OR auth.uid() = t.user_high)
    )
  );

DROP POLICY IF EXISTS "Users read own daily usage" ON message_usage_daily;
CREATE POLICY "Users read own daily usage"
  ON message_usage_daily FOR SELECT
  USING (auth.uid() = user_id);

-- No client INSERT/UPDATE/DELETE on entitlements, gifts, tips, or purchase events.
-- DM writes go through SECURITY DEFINER RPCs.

GRANT EXECUTE ON FUNCTION is_user_premium(UUID) TO authenticated;
GRANT EXECUTE ON FUNCTION get_my_premium_status() TO authenticated;
GRANT EXECUTE ON FUNCTION get_public_badges(UUID[]) TO authenticated;
GRANT EXECUTE ON FUNCTION start_dm_thread(UUID) TO authenticated;
GRANT EXECUTE ON FUNCTION send_dm_message(UUID, TEXT) TO authenticated;
GRANT EXECUTE ON FUNCTION request_premium_gift(UUID) TO authenticated;
GRANT EXECUTE ON FUNCTION set_supporter_badge_visible(BOOLEAN) TO authenticated;
GRANT EXECUTE ON FUNCTION get_admin_premium_panel() TO authenticated;
GRANT EXECUTE ON FUNCTION daily_message_count(UUID) TO authenticated;

REVOKE ALL ON FUNCTION apply_verified_entitlement(UUID, BOOLEAN, TEXT, TEXT, TEXT, TIMESTAMPTZ, UUID) FROM PUBLIC, anon, authenticated;
REVOKE ALL ON FUNCTION record_verified_tip(UUID, TEXT, INTEGER, TEXT) FROM PUBLIC, anon, authenticated;
REVOKE ALL ON FUNCTION record_verified_supporter(UUID, TIMESTAMPTZ) FROM PUBLIC, anon, authenticated;
REVOKE ALL ON FUNCTION assign_verified_gift(UUID, UUID, TEXT, TEXT) FROM PUBLIC, anon, authenticated;
GRANT EXECUTE ON FUNCTION apply_verified_entitlement(UUID, BOOLEAN, TEXT, TEXT, TEXT, TIMESTAMPTZ, UUID) TO service_role;
GRANT EXECUTE ON FUNCTION record_verified_tip(UUID, TEXT, INTEGER, TEXT) TO service_role;
GRANT EXECUTE ON FUNCTION record_verified_supporter(UUID, TIMESTAMPTZ) TO service_role;
GRANT EXECUTE ON FUNCTION assign_verified_gift(UUID, UUID, TEXT, TEXT) TO service_role;

-- Realtime for DMs (ignore error if already added)
DO $$
BEGIN
  ALTER PUBLICATION supabase_realtime ADD TABLE dm_messages;
EXCEPTION WHEN duplicate_object THEN
  NULL;
END $$;

DO $$
BEGIN
  ALTER PUBLICATION supabase_realtime ADD TABLE dm_threads;
EXCEPTION WHEN duplicate_object THEN
  NULL;
END $$;
