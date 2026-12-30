-- Canada Chat v1.3.0 – additive Premium, DMs, gifts, message caps, PRia support.
-- Run AFTER schema_v124_primary_group.sql.
-- Safe for the live 1.2.2 app:
--   * only ADD COLUMN / CREATE TABLE / CREATE FUNCTION / CREATE POLICY
--   * no drops of existing tables, no deletes of users/messages
--   * old clients omit client_app_version, so the daily cap does not apply to them
--   * extra columns are ignored by the current app

-- ---------------------------------------------------------------------------
-- 1. Optional client version on group messages. Old inserts leave this NULL.
-- ---------------------------------------------------------------------------
ALTER TABLE messages ADD COLUMN IF NOT EXISTS client_app_version TEXT;

-- ---------------------------------------------------------------------------
-- 2. Server-side premium entitlements. Clients can read, never write.
-- ---------------------------------------------------------------------------
CREATE TABLE IF NOT EXISTS premium_entitlements (
  user_id UUID PRIMARY KEY REFERENCES profiles(id) ON DELETE CASCADE,
  is_active BOOLEAN NOT NULL DEFAULT false,
  source TEXT NOT NULL DEFAULT 'subscription'
    CHECK (source IN ('subscription', 'gift', 'promo')),
  product_id TEXT,
  store TEXT,
  original_transaction_id TEXT,
  expires_at TIMESTAMPTZ,
  environment TEXT,
  updated_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

CREATE INDEX IF NOT EXISTS premium_entitlements_active_idx
  ON premium_entitlements (is_active, expires_at);

ALTER TABLE premium_entitlements ENABLE ROW LEVEL SECURITY;

DROP POLICY IF EXISTS "Anyone authenticated can view premium badges" ON premium_entitlements;
CREATE POLICY "Anyone authenticated can view premium badges"
  ON premium_entitlements FOR SELECT
  TO authenticated
  USING (true);

-- No INSERT/UPDATE/DELETE policies for clients. Service role and SECURITY DEFINER only.

CREATE TABLE IF NOT EXISTS premium_events (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  event_id TEXT UNIQUE,
  user_id UUID REFERENCES profiles(id) ON DELETE SET NULL,
  event_type TEXT NOT NULL,
  product_id TEXT,
  payload JSONB,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

ALTER TABLE premium_events ENABLE ROW LEVEL SECURITY;

CREATE TABLE IF NOT EXISTS premium_gift_purchases (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  buyer_id UUID NOT NULL REFERENCES profiles(id) ON DELETE CASCADE,
  recipient_id UUID REFERENCES profiles(id) ON DELETE SET NULL,
  product_id TEXT NOT NULL,
  transaction_id TEXT NOT NULL UNIQUE,
  status TEXT NOT NULL DEFAULT 'purchased'
    CHECK (status IN ('purchased', 'assigned', 'refunded')),
  assigned_at TIMESTAMPTZ,
  expires_at TIMESTAMPTZ,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

ALTER TABLE premium_gift_purchases ENABLE ROW LEVEL SECURITY;

DROP POLICY IF EXISTS "Buyers and recipients can view their gifts" ON premium_gift_purchases;
CREATE POLICY "Buyers and recipients can view their gifts"
  ON premium_gift_purchases FOR SELECT
  TO authenticated
  USING (auth.uid() = buyer_id OR auth.uid() = recipient_id);

CREATE TABLE IF NOT EXISTS premium_requests (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  requester_id UUID NOT NULL REFERENCES profiles(id) ON DELETE CASCADE,
  target_id UUID NOT NULL REFERENCES profiles(id) ON DELETE CASCADE,
  thread_id UUID,
  status TEXT NOT NULL DEFAULT 'pending'
    CHECK (status IN ('pending', 'gifted', 'declined')),
  created_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

ALTER TABLE premium_requests ENABLE ROW LEVEL SECURITY;

DROP POLICY IF EXISTS "Participants can view premium requests" ON premium_requests;
CREATE POLICY "Participants can view premium requests"
  ON premium_requests FOR SELECT
  TO authenticated
  USING (auth.uid() = requester_id OR auth.uid() = target_id);

DROP POLICY IF EXISTS "Free users can request premium" ON premium_requests;
CREATE POLICY "Free users can request premium"
  ON premium_requests FOR INSERT
  TO authenticated
  WITH CHECK (auth.uid() = requester_id AND requester_id <> target_id);

-- ---------------------------------------------------------------------------
-- 3. Direct messages
-- ---------------------------------------------------------------------------
CREATE TABLE IF NOT EXISTS dm_threads (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_a UUID NOT NULL REFERENCES profiles(id) ON DELETE CASCADE,
  user_b UUID NOT NULL REFERENCES profiles(id) ON DELETE CASCADE,
  started_by UUID NOT NULL REFERENCES profiles(id) ON DELETE CASCADE,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  last_message_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  CONSTRAINT dm_threads_distinct_users CHECK (user_a <> user_b),
  CONSTRAINT dm_threads_ordered CHECK (user_a < user_b),
  CONSTRAINT dm_threads_unique_pair UNIQUE (user_a, user_b)
);

CREATE INDEX IF NOT EXISTS dm_threads_user_a_idx ON dm_threads (user_a, last_message_at DESC);
CREATE INDEX IF NOT EXISTS dm_threads_user_b_idx ON dm_threads (user_b, last_message_at DESC);

ALTER TABLE dm_threads ENABLE ROW LEVEL SECURITY;

DROP POLICY IF EXISTS "Participants can view DM threads" ON dm_threads;
CREATE POLICY "Participants can view DM threads"
  ON dm_threads FOR SELECT
  TO authenticated
  USING (auth.uid() = user_a OR auth.uid() = user_b);

CREATE TABLE IF NOT EXISTS dm_messages (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  thread_id UUID NOT NULL REFERENCES dm_threads(id) ON DELETE CASCADE,
  sender_id UUID NOT NULL REFERENCES profiles(id) ON DELETE CASCADE,
  content TEXT NOT NULL,
  client_app_version TEXT,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

CREATE INDEX IF NOT EXISTS dm_messages_thread_created_idx
  ON dm_messages (thread_id, created_at);

ALTER TABLE dm_messages ENABLE ROW LEVEL SECURITY;

DROP POLICY IF EXISTS "Participants can view DM messages" ON dm_messages;
CREATE POLICY "Participants can view DM messages"
  ON dm_messages FOR SELECT
  TO authenticated
  USING (
    EXISTS (
      SELECT 1 FROM dm_threads t
      WHERE t.id = thread_id
        AND (t.user_a = auth.uid() OR t.user_b = auth.uid())
    )
  );

-- ---------------------------------------------------------------------------
-- 4. Daily usage counter for the new client. Old app never writes this table.
-- ---------------------------------------------------------------------------
CREATE TABLE IF NOT EXISTS message_usage_daily (
  user_id UUID NOT NULL REFERENCES profiles(id) ON DELETE CASCADE,
  usage_date DATE NOT NULL,
  message_count INTEGER NOT NULL DEFAULT 0,
  PRIMARY KEY (user_id, usage_date)
);

ALTER TABLE message_usage_daily ENABLE ROW LEVEL SECURITY;

DROP POLICY IF EXISTS "Users can view own daily usage" ON message_usage_daily;
CREATE POLICY "Users can view own daily usage"
  ON message_usage_daily FOR SELECT
  TO authenticated
  USING (auth.uid() = user_id);

-- ---------------------------------------------------------------------------
-- 5. Helpers
-- ---------------------------------------------------------------------------
CREATE OR REPLACE FUNCTION is_user_premium(uid UUID)
RETURNS BOOLEAN
LANGUAGE sql
STABLE
SECURITY DEFINER
SET search_path = public
AS $$
  SELECT EXISTS (
    SELECT 1
    FROM premium_entitlements e
    WHERE e.user_id = uid
      AND e.is_active = true
      AND (e.expires_at IS NULL OR e.expires_at > now())
  );
$$;

REVOKE ALL ON FUNCTION is_user_premium(UUID) FROM PUBLIC;
GRANT EXECUTE ON FUNCTION is_user_premium(UUID) TO authenticated;

CREATE OR REPLACE FUNCTION users_are_blocked(a UUID, b UUID)
RETURNS BOOLEAN
LANGUAGE sql
STABLE
SECURITY DEFINER
SET search_path = public
AS $$
  SELECT EXISTS (
    SELECT 1 FROM blocks
    WHERE (blocker_id = a AND blocked_id = b)
       OR (blocker_id = b AND blocked_id = a)
  );
$$;

REVOKE ALL ON FUNCTION users_are_blocked(UUID, UUID) FROM PUBLIC;
GRANT EXECUTE ON FUNCTION users_are_blocked(UUID, UUID) TO authenticated;

CREATE OR REPLACE FUNCTION daily_message_limit()
RETURNS INTEGER
LANGUAGE sql
IMMUTABLE
AS $$ SELECT 100; $$;

CREATE OR REPLACE FUNCTION enforce_new_client_message_limit(p_user UUID, p_version TEXT)
RETURNS VOID
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  used INTEGER;
BEGIN
  -- Live 1.2.2 clients omit client_app_version. Leave them uncapped.
  IF p_version IS NULL OR btrim(p_version) = '' THEN
    RETURN;
  END IF;

  IF is_user_premium(p_user) THEN
    RETURN;
  END IF;

  INSERT INTO message_usage_daily (user_id, usage_date, message_count)
  VALUES (p_user, (timezone('utc', now()))::date, 0)
  ON CONFLICT (user_id, usage_date) DO NOTHING;

  SELECT message_count INTO used
  FROM message_usage_daily
  WHERE user_id = p_user
    AND usage_date = (timezone('utc', now()))::date
  FOR UPDATE;

  IF COALESCE(used, 0) >= daily_message_limit() THEN
    RAISE EXCEPTION 'daily_message_limit'
      USING ERRCODE = 'P0001',
            HINT = 'Free members can send 100 messages a day. Premium is unlimited.';
  END IF;

  UPDATE message_usage_daily
  SET message_count = message_count + 1
  WHERE user_id = p_user
    AND usage_date = (timezone('utc', now()))::date;
END;
$$;

CREATE OR REPLACE FUNCTION trg_messages_daily_limit()
RETURNS TRIGGER
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
BEGIN
  PERFORM enforce_new_client_message_limit(NEW.sender_id, NEW.client_app_version);
  RETURN NEW;
END;
$$;

DROP TRIGGER IF EXISTS messages_daily_limit ON messages;
CREATE TRIGGER messages_daily_limit
  BEFORE INSERT ON messages
  FOR EACH ROW
  EXECUTE FUNCTION trg_messages_daily_limit();

CREATE OR REPLACE FUNCTION trg_dm_messages_guard()
RETURNS TRIGGER
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  thread dm_threads%ROWTYPE;
  other UUID;
BEGIN
  SELECT * INTO thread FROM dm_threads WHERE id = NEW.thread_id;
  IF NOT FOUND THEN
    RAISE EXCEPTION 'dm_thread_missing';
  END IF;

  IF NEW.sender_id <> thread.user_a AND NEW.sender_id <> thread.user_b THEN
    RAISE EXCEPTION 'dm_not_participant';
  END IF;

  other := CASE WHEN NEW.sender_id = thread.user_a THEN thread.user_b ELSE thread.user_a END;

  IF users_are_blocked(NEW.sender_id, other) THEN
    RAISE EXCEPTION 'dm_blocked';
  END IF;

  PERFORM enforce_new_client_message_limit(NEW.sender_id, COALESCE(NEW.client_app_version, '1.3.0'));

  UPDATE dm_threads SET last_message_at = now() WHERE id = NEW.thread_id;
  RETURN NEW;
END;
$$;

DROP TRIGGER IF EXISTS dm_messages_guard ON dm_messages;
CREATE TRIGGER dm_messages_guard
  BEFORE INSERT ON dm_messages
  FOR EACH ROW
  EXECUTE FUNCTION trg_dm_messages_guard();

DROP POLICY IF EXISTS "Participants can send DM messages" ON dm_messages;
CREATE POLICY "Participants can send DM messages"
  ON dm_messages FOR INSERT
  TO authenticated
  WITH CHECK (
    auth.uid() = sender_id
    AND EXISTS (
      SELECT 1 FROM dm_threads t
      WHERE t.id = thread_id
        AND (t.user_a = auth.uid() OR t.user_b = auth.uid())
    )
  );

CREATE OR REPLACE FUNCTION start_dm_thread(other_user UUID)
RETURNS dm_threads
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  me UUID := auth.uid();
  a UUID;
  b UUID;
  existing dm_threads%ROWTYPE;
  created dm_threads%ROWTYPE;
BEGIN
  IF me IS NULL THEN
    RAISE EXCEPTION 'not_authenticated';
  END IF;
  IF other_user IS NULL OR other_user = me THEN
    RAISE EXCEPTION 'invalid_dm_target';
  END IF;
  IF users_are_blocked(me, other_user) THEN
    RAISE EXCEPTION 'dm_blocked';
  END IF;

  a := LEAST(me, other_user);
  b := GREATEST(me, other_user);

  SELECT * INTO existing FROM dm_threads WHERE user_a = a AND user_b = b;
  IF FOUND THEN
    RETURN existing;
  END IF;

  IF NOT is_user_premium(me) THEN
    RAISE EXCEPTION 'premium_required_to_start_dm'
      USING HINT = 'Premium members can start a direct message. Free members can reply when a premium member writes first.';
  END IF;

  INSERT INTO dm_threads (user_a, user_b, started_by)
  VALUES (a, b, me)
  RETURNING * INTO created;

  RETURN created;
END;
$$;

REVOKE ALL ON FUNCTION start_dm_thread(UUID) FROM PUBLIC;
GRANT EXECUTE ON FUNCTION start_dm_thread(UUID) TO authenticated;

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
  used INTEGER := 0;
BEGIN
  IF uid IS NULL THEN
    RAISE EXCEPTION 'not_authenticated';
  END IF;

  SELECT * INTO ent FROM premium_entitlements WHERE user_id = uid;
  SELECT COALESCE(message_count, 0) INTO used
  FROM message_usage_daily
  WHERE user_id = uid
    AND usage_date = (timezone('utc', now()))::date;

  RETURN jsonb_build_object(
    'is_premium', is_user_premium(uid),
    'source', ent.source,
    'expires_at', ent.expires_at,
    'product_id', ent.product_id,
    'daily_used', COALESCE(used, 0),
    'daily_limit', daily_message_limit()
  );
END;
$$;

REVOKE ALL ON FUNCTION get_my_premium_status() FROM PUBLIC;
GRANT EXECUTE ON FUNCTION get_my_premium_status() TO authenticated;

CREATE OR REPLACE FUNCTION list_premium_user_ids(user_ids UUID[])
RETURNS TABLE (user_id UUID)
LANGUAGE sql
STABLE
SECURITY DEFINER
SET search_path = public
AS $$
  SELECT e.user_id
  FROM premium_entitlements e
  WHERE e.user_id = ANY(user_ids)
    AND e.is_active = true
    AND (e.expires_at IS NULL OR e.expires_at > now());
$$;

REVOKE ALL ON FUNCTION list_premium_user_ids(UUID[]) FROM PUBLIC;
GRANT EXECUTE ON FUNCTION list_premium_user_ids(UUID[]) TO authenticated;

CREATE OR REPLACE FUNCTION apply_premium_entitlement(
  p_user UUID,
  p_active BOOLEAN,
  p_source TEXT,
  p_product TEXT,
  p_store TEXT,
  p_original_tx TEXT,
  p_expires TIMESTAMPTZ,
  p_environment TEXT
)
RETURNS VOID
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
BEGIN
  INSERT INTO premium_entitlements (
    user_id, is_active, source, product_id, store,
    original_transaction_id, expires_at, environment, updated_at
  ) VALUES (
    p_user, p_active, COALESCE(p_source, 'subscription'), p_product, p_store,
    p_original_tx, p_expires, p_environment, now()
  )
  ON CONFLICT (user_id) DO UPDATE SET
    is_active = EXCLUDED.is_active,
    source = CASE
      WHEN premium_entitlements.source = 'subscription'
        AND premium_entitlements.is_active
        AND (premium_entitlements.expires_at IS NULL OR premium_entitlements.expires_at > now())
        AND EXCLUDED.source = 'gift'
      THEN premium_entitlements.source
      ELSE EXCLUDED.source
    END,
    product_id = COALESCE(EXCLUDED.product_id, premium_entitlements.product_id),
    store = COALESCE(EXCLUDED.store, premium_entitlements.store),
    original_transaction_id = COALESCE(EXCLUDED.original_transaction_id, premium_entitlements.original_transaction_id),
    expires_at = CASE
      WHEN premium_entitlements.expires_at IS NULL AND premium_entitlements.is_active THEN premium_entitlements.expires_at
      WHEN EXCLUDED.expires_at IS NULL THEN premium_entitlements.expires_at
      WHEN premium_entitlements.expires_at IS NULL THEN EXCLUDED.expires_at
      ELSE GREATEST(premium_entitlements.expires_at, EXCLUDED.expires_at)
    END,
    environment = COALESCE(EXCLUDED.environment, premium_entitlements.environment),
    updated_at = now();

  -- If the incoming event deactivates a subscription, keep a still-valid gift.
  IF p_active = false THEN
    UPDATE premium_entitlements e
    SET is_active = true,
        source = 'gift',
        updated_at = now()
    WHERE e.user_id = p_user
      AND EXISTS (
        SELECT 1 FROM premium_gift_purchases g
        WHERE g.recipient_id = p_user
          AND g.status = 'assigned'
          AND g.expires_at > now()
      );
  END IF;
END;
$$;

REVOKE ALL ON FUNCTION apply_premium_entitlement(UUID, BOOLEAN, TEXT, TEXT, TEXT, TEXT, TIMESTAMPTZ, TEXT) FROM PUBLIC;

CREATE OR REPLACE FUNCTION assign_premium_gift(
  p_buyer UUID,
  p_recipient UUID,
  p_transaction_id TEXT,
  p_product_id TEXT
)
RETURNS premium_gift_purchases
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  gift premium_gift_purchases%ROWTYPE;
  expiry TIMESTAMPTZ := now() + interval '31 days';
BEGIN
  IF p_buyer IS NULL OR p_recipient IS NULL OR p_buyer = p_recipient THEN
    RAISE EXCEPTION 'invalid_gift_target';
  END IF;
  IF NOT is_user_premium(p_buyer) THEN
    RAISE EXCEPTION 'premium_required_to_gift';
  END IF;
  IF is_user_premium(p_recipient) THEN
    RAISE EXCEPTION 'recipient_already_premium';
  END IF;
  IF users_are_blocked(p_buyer, p_recipient) THEN
    RAISE EXCEPTION 'dm_blocked';
  END IF;

  INSERT INTO premium_gift_purchases (buyer_id, recipient_id, product_id, transaction_id, status, assigned_at, expires_at)
  VALUES (p_buyer, p_recipient, COALESCE(p_product_id, 'com.bhavyat.canadapr.premium.gift.month'), p_transaction_id, 'assigned', now(), expiry)
  ON CONFLICT (transaction_id) DO UPDATE SET
    recipient_id = EXCLUDED.recipient_id,
    status = 'assigned',
    assigned_at = now(),
    expires_at = COALESCE(premium_gift_purchases.expires_at, EXCLUDED.expires_at)
  WHERE premium_gift_purchases.buyer_id = p_buyer
    AND premium_gift_purchases.status <> 'refunded'
  RETURNING * INTO gift;

  IF gift.id IS NULL THEN
    RAISE EXCEPTION 'gift_transaction_unavailable';
  END IF;

  PERFORM apply_premium_entitlement(
    p_recipient, true, 'gift', gift.product_id, 'APP_STORE', gift.transaction_id, gift.expires_at, NULL
  );

  UPDATE premium_requests
  SET status = 'gifted'
  WHERE requester_id = p_recipient
    AND target_id = p_buyer
    AND status = 'pending';

  RETURN gift;
END;
$$;

REVOKE ALL ON FUNCTION assign_premium_gift(UUID, UUID, TEXT, TEXT) FROM PUBLIC;

CREATE OR REPLACE FUNCTION refund_premium_gift(p_transaction_id TEXT)
RETURNS VOID
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  gift premium_gift_purchases%ROWTYPE;
BEGIN
  UPDATE premium_gift_purchases
  SET status = 'refunded'
  WHERE transaction_id = p_transaction_id
  RETURNING * INTO gift;

  IF gift.recipient_id IS NULL THEN
    RETURN;
  END IF;

  UPDATE premium_entitlements
  SET is_active = false,
      updated_at = now()
  WHERE user_id = gift.recipient_id
    AND source = 'gift'
    AND original_transaction_id = p_transaction_id
    AND NOT EXISTS (
      SELECT 1 FROM premium_entitlements e
      WHERE e.user_id = gift.recipient_id
        AND e.source = 'subscription'
        AND e.is_active
        AND (e.expires_at IS NULL OR e.expires_at > now())
    );
END;
$$;

REVOKE ALL ON FUNCTION refund_premium_gift(TEXT) FROM PUBLIC;

CREATE OR REPLACE FUNCTION get_admin_premium_overview()
RETURNS JSONB
LANGUAGE plpgsql
STABLE
SECURITY DEFINER
SET search_path = public
AS $$
BEGIN
  IF NOT is_app_admin() THEN
    RAISE EXCEPTION 'insufficient_permissions';
  END IF;

  RETURN jsonb_build_object(
    'active_subscribers', (
      SELECT COUNT(*) FROM premium_entitlements
      WHERE is_active AND source = 'subscription'
        AND (expires_at IS NULL OR expires_at > now())
    ),
    'active_gifts', (
      SELECT COUNT(*) FROM premium_gift_purchases
      WHERE status = 'assigned' AND expires_at > now()
    ),
    'subscribers', COALESCE((
      SELECT jsonb_agg(jsonb_build_object(
        'user_id', e.user_id,
        'display_name', COALESCE(p.display_name, 'Unknown'),
        'source', e.source,
        'product_id', e.product_id,
        'expires_at', e.expires_at,
        'updated_at', e.updated_at
      ) ORDER BY e.updated_at DESC)
      FROM premium_entitlements e
      LEFT JOIN profiles p ON p.id = e.user_id
      WHERE e.is_active AND (e.expires_at IS NULL OR e.expires_at > now())
    ), '[]'::jsonb),
    'gifts', COALESCE((
      SELECT jsonb_agg(jsonb_build_object(
        'id', g.id,
        'buyer_id', g.buyer_id,
        'buyer_name', COALESCE(bp.display_name, 'Unknown'),
        'recipient_id', g.recipient_id,
        'recipient_name', COALESCE(rp.display_name, 'Unassigned'),
        'status', g.status,
        'expires_at', g.expires_at,
        'created_at', g.created_at
      ) ORDER BY g.created_at DESC)
      FROM premium_gift_purchases g
      LEFT JOIN profiles bp ON bp.id = g.buyer_id
      LEFT JOIN profiles rp ON rp.id = g.recipient_id
    ), '[]'::jsonb)
  );
END;
$$;

REVOKE ALL ON FUNCTION get_admin_premium_overview() FROM PUBLIC;
GRANT EXECUTE ON FUNCTION get_admin_premium_overview() TO authenticated;

-- Notify DM recipients when they opted into notifications.
CREATE OR REPLACE FUNCTION notify_dm_recipient()
RETURNS TRIGGER
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  thread dm_threads%ROWTYPE;
  recipient UUID;
  sender_name TEXT;
BEGIN
  SELECT * INTO thread FROM dm_threads WHERE id = NEW.thread_id;
  recipient := CASE WHEN NEW.sender_id = thread.user_a THEN thread.user_b ELSE thread.user_a END;
  SELECT display_name INTO sender_name FROM profiles WHERE id = NEW.sender_id;

  INSERT INTO user_notifications (user_id, group_key, title, body)
  SELECT
    recipient,
    'dm:' || NEW.thread_id::text,
    'New direct message',
    LEFT(COALESCE(sender_name, 'Someone') || ': ' || COALESCE(NEW.content, ''), 140)
  FROM profiles p
  WHERE p.id = recipient
    AND COALESCE(p.notifications_enabled, false) = true
    AND NOT users_are_blocked(NEW.sender_id, recipient);

  RETURN NEW;
END;
$$;

DROP TRIGGER IF EXISTS on_new_dm_notify ON dm_messages;
CREATE TRIGGER on_new_dm_notify
  AFTER INSERT ON dm_messages
  FOR EACH ROW
  EXECUTE FUNCTION notify_dm_recipient();

DO $$
BEGIN
  ALTER PUBLICATION supabase_realtime ADD TABLE dm_messages;
EXCEPTION
  WHEN duplicate_object THEN NULL;
  WHEN undefined_object THEN NULL;
END $$;

DO $$
BEGIN
  ALTER PUBLICATION supabase_realtime ADD TABLE dm_threads;
EXCEPTION
  WHEN duplicate_object THEN NULL;
  WHEN undefined_object THEN NULL;
END $$;
