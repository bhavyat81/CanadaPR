-- Canada Chat v1.3 build 10 – additive reports, admin grants, message limit, PRia FAQ.
-- Safe for live 1.2.2:
--   * ADD COLUMN / CREATE TABLE / CREATE VIEW / CREATE OR REPLACE FUNCTION only
--   * no drops of existing tables, no rewritten user rows
--   * 1.2.2 message inserts still omit client_app_version, so they stay uncapped
-- Run AFTER schema_v125. If v125 has not been run yet, run v125 first, then this file.

-- ---------------------------------------------------------------------------
-- 1. Account-tied premium view (same rows as premium_entitlements)
-- ---------------------------------------------------------------------------
CREATE OR REPLACE VIEW user_premium WITH (security_invoker = true) AS
SELECT
  user_id,
  is_premium,
  source,
  product_id,
  original_transaction_id,
  expires_at,
  gifted_by,
  updated_at
FROM premium_entitlements;

-- ---------------------------------------------------------------------------
-- 2. Reports: optional note/type, admin read/update
-- ---------------------------------------------------------------------------
ALTER TABLE reports ADD COLUMN IF NOT EXISTS note TEXT;
ALTER TABLE reports ADD COLUMN IF NOT EXISTS report_type TEXT;

DROP POLICY IF EXISTS "Admins can view all reports" ON reports;
CREATE POLICY "Admins can view all reports"
  ON reports FOR SELECT
  USING (is_app_admin());

DROP POLICY IF EXISTS "Admins can update reports" ON reports;
CREATE POLICY "Admins can update reports"
  ON reports FOR UPDATE
  USING (is_app_admin())
  WITH CHECK (is_app_admin());

-- ---------------------------------------------------------------------------
-- 3. Configurable free daily limit (default 100)
-- ---------------------------------------------------------------------------
CREATE TABLE IF NOT EXISTS app_settings (
  key TEXT PRIMARY KEY,
  value TEXT NOT NULL,
  updated_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

INSERT INTO app_settings (key, value)
VALUES ('daily_free_message_limit', '100')
ON CONFLICT (key) DO NOTHING;

ALTER TABLE app_settings ENABLE ROW LEVEL SECURITY;

DROP POLICY IF EXISTS "Anyone signed in can read app settings" ON app_settings;
CREATE POLICY "Anyone signed in can read app settings"
  ON app_settings FOR SELECT
  USING (auth.uid() IS NOT NULL);

CREATE OR REPLACE FUNCTION daily_free_message_limit()
RETURNS INTEGER
LANGUAGE sql
STABLE
SECURITY DEFINER
SET search_path = public
AS $$
  SELECT GREATEST(
    1,
    COALESCE(
      (SELECT NULLIF(value, '')::integer FROM app_settings WHERE key = 'daily_free_message_limit'),
      100
    )
  );
$$;

-- ---------------------------------------------------------------------------
-- 4. Mute / ban flags (nullable, unused by 1.2.2)
-- ---------------------------------------------------------------------------
ALTER TABLE profiles ADD COLUMN IF NOT EXISTS muted_until TIMESTAMPTZ;
ALTER TABLE profiles ADD COLUMN IF NOT EXISTS banned_at TIMESTAMPTZ;

CREATE OR REPLACE FUNCTION user_is_restricted(p_user_id UUID)
RETURNS BOOLEAN
LANGUAGE sql
STABLE
SECURITY DEFINER
SET search_path = public
AS $$
  SELECT EXISTS (
    SELECT 1 FROM profiles p
    WHERE p.id = p_user_id
      AND (
        p.banned_at IS NOT NULL
        OR (p.muted_until IS NOT NULL AND p.muted_until > now())
      )
  );
$$;

-- ---------------------------------------------------------------------------
-- 5. Admin audit log
-- ---------------------------------------------------------------------------
CREATE TABLE IF NOT EXISTS premium_admin_audit (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  admin_id UUID REFERENCES profiles(id) ON DELETE SET NULL,
  target_user_id UUID REFERENCES profiles(id) ON DELETE SET NULL,
  action TEXT NOT NULL,
  reason TEXT NOT NULL,
  expires_at TIMESTAMPTZ,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

ALTER TABLE premium_admin_audit ENABLE ROW LEVEL SECURITY;

DROP POLICY IF EXISTS "Admins read premium audit" ON premium_admin_audit;
CREATE POLICY "Admins read premium audit"
  ON premium_admin_audit FOR SELECT
  USING (is_app_admin());

-- ---------------------------------------------------------------------------
-- 6. Optional PRia FAQ overrides
-- ---------------------------------------------------------------------------
CREATE TABLE IF NOT EXISTS pria_faq (
  id TEXT PRIMARY KEY,
  topic TEXT,
  keywords TEXT[] DEFAULT '{}',
  question_en TEXT NOT NULL,
  answer_en TEXT NOT NULL,
  question_hi TEXT,
  answer_hi TEXT,
  question_pa TEXT,
  answer_pa TEXT,
  question_fr TEXT,
  answer_fr TEXT,
  href TEXT,
  official_url TEXT,
  updated_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

ALTER TABLE pria_faq ENABLE ROW LEVEL SECURITY;

DROP POLICY IF EXISTS "Signed-in users read PRia FAQ" ON pria_faq;
CREATE POLICY "Signed-in users read PRia FAQ"
  ON pria_faq FOR SELECT
  USING (auth.uid() IS NOT NULL);

-- ---------------------------------------------------------------------------
-- 7. Cap uses the configurable limit; still skips 1.2.2 clients
-- ---------------------------------------------------------------------------
CREATE OR REPLACE FUNCTION enforce_group_message_cap()
RETURNS TRIGGER
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  used INTEGER;
  cap INTEGER;
BEGIN
  IF user_is_restricted(NEW.sender_id) THEN
    RAISE EXCEPTION 'account_restricted'
      USING ERRCODE = 'P0001';
  END IF;

  -- Live 1.2.2 clients do not send client_app_version, so they stay uncapped.
  IF NEW.client_app_version IS NULL OR btrim(NEW.client_app_version) = '' THEN
    RETURN NEW;
  END IF;

  IF is_user_premium(NEW.sender_id) THEN
    PERFORM bump_daily_message_count(NEW.sender_id);
    RETURN NEW;
  END IF;

  cap := daily_free_message_limit();
  used := daily_message_count(NEW.sender_id);
  IF used >= cap THEN
    RAISE EXCEPTION 'daily_message_limit'
      USING ERRCODE = 'P0001';
  END IF;

  PERFORM bump_daily_message_count(NEW.sender_id);
  RETURN NEW;
END;
$$;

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
    RETURN jsonb_build_object('is_premium', false, 'messages_used_today', 0, 'daily_limit', daily_free_message_limit());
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
    'daily_limit', daily_free_message_limit(),
    'is_supporter', EXISTS (
      SELECT 1 FROM profiles p
      WHERE p.id = uid
        AND (
          (p.supporter_until IS NOT NULL AND p.supporter_until > now())
          OR COALESCE(p.tip_count, 0) > 0
        )
    ),
    'supporter_until', (SELECT supporter_until FROM profiles WHERE id = uid),
    'show_supporter_badge', COALESCE((SELECT show_supporter_badge FROM profiles WHERE id = uid), true)
  );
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
  cap INTEGER;
  inserted dm_messages%ROWTYPE;
  cleaned TEXT;
BEGIN
  IF uid IS NULL THEN
    RAISE EXCEPTION 'not_authenticated';
  END IF;
  IF user_is_restricted(uid) THEN
    RAISE EXCEPTION 'account_restricted';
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

  IF NOT is_user_premium(uid) THEN
    cap := daily_free_message_limit();
    used := daily_message_count(uid);
    IF used >= cap THEN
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

-- ---------------------------------------------------------------------------
-- 8. Admin RPCs
-- ---------------------------------------------------------------------------
CREATE OR REPLACE FUNCTION get_pending_report_count()
RETURNS INTEGER
LANGUAGE plpgsql
STABLE
SECURITY DEFINER
SET search_path = public
AS $$
BEGIN
  IF NOT is_app_admin() THEN
    RETURN 0;
  END IF;
  RETURN (SELECT count(*) FROM reports WHERE COALESCE(status, 'pending') = 'pending');
END;
$$;

CREATE OR REPLACE FUNCTION admin_grant_premium(
  p_user_id UUID,
  p_reason TEXT,
  p_expires_at TIMESTAMPTZ DEFAULT (now() + interval '1 month')
)
RETURNS VOID
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
BEGIN
  IF NOT is_app_admin() THEN
    RAISE EXCEPTION 'not_admin';
  END IF;
  IF btrim(COALESCE(p_reason, '')) = '' THEN
    RAISE EXCEPTION 'reason_required';
  END IF;

  PERFORM apply_verified_entitlement(
    p_user_id, true, 'admin', 'admin.grant', NULL, p_expires_at, NULL
  );

  INSERT INTO premium_admin_audit (admin_id, target_user_id, action, reason, expires_at)
  VALUES (auth.uid(), p_user_id, 'grant', btrim(p_reason), p_expires_at);
END;
$$;

CREATE OR REPLACE FUNCTION admin_revoke_premium(p_user_id UUID, p_reason TEXT)
RETURNS VOID
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
BEGIN
  IF NOT is_app_admin() THEN
    RAISE EXCEPTION 'not_admin';
  END IF;
  IF btrim(COALESCE(p_reason, '')) = '' THEN
    RAISE EXCEPTION 'reason_required';
  END IF;

  PERFORM apply_verified_entitlement(
    p_user_id, false, 'admin', 'admin.revoke', NULL, now(), NULL
  );

  INSERT INTO premium_admin_audit (admin_id, target_user_id, action, reason, expires_at)
  VALUES (auth.uid(), p_user_id, 'revoke', btrim(p_reason), now());
END;
$$;

CREATE OR REPLACE FUNCTION admin_set_daily_limit(p_limit INTEGER, p_reason TEXT)
RETURNS VOID
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
BEGIN
  IF NOT is_app_admin() THEN
    RAISE EXCEPTION 'not_admin';
  END IF;
  IF p_limit IS NULL OR p_limit < 1 THEN
    RAISE EXCEPTION 'invalid_limit';
  END IF;

  INSERT INTO app_settings (key, value, updated_at)
  VALUES ('daily_free_message_limit', p_limit::text, now())
  ON CONFLICT (key) DO UPDATE SET value = EXCLUDED.value, updated_at = now();

  INSERT INTO premium_admin_audit (admin_id, target_user_id, action, reason, expires_at)
  VALUES (auth.uid(), NULL, 'set_daily_limit', COALESCE(NULLIF(btrim(p_reason), ''), 'limit change') || ' → ' || p_limit::text, NULL);
END;
$$;

CREATE OR REPLACE FUNCTION admin_mute_user(p_user_id UUID, p_hours INTEGER, p_reason TEXT)
RETURNS VOID
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
BEGIN
  IF NOT is_app_admin() THEN
    RAISE EXCEPTION 'not_admin';
  END IF;
  UPDATE profiles
  SET muted_until = now() + make_interval(hours => GREATEST(COALESCE(p_hours, 24), 1))
  WHERE id = p_user_id;

  INSERT INTO premium_admin_audit (admin_id, target_user_id, action, reason, expires_at)
  VALUES (auth.uid(), p_user_id, 'mute', COALESCE(NULLIF(btrim(p_reason), ''), 'muted'), now() + make_interval(hours => GREATEST(COALESCE(p_hours, 24), 1)));
END;
$$;

CREATE OR REPLACE FUNCTION admin_ban_user(p_user_id UUID, p_reason TEXT)
RETURNS VOID
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
BEGIN
  IF NOT is_app_admin() THEN
    RAISE EXCEPTION 'not_admin';
  END IF;
  UPDATE profiles SET banned_at = now() WHERE id = p_user_id;

  INSERT INTO premium_admin_audit (admin_id, target_user_id, action, reason, expires_at)
  VALUES (auth.uid(), p_user_id, 'ban', COALESCE(NULLIF(btrim(p_reason), ''), 'banned'), NULL);
END;
$$;

CREATE OR REPLACE FUNCTION admin_delete_reported_message(p_message_id TEXT, p_reason TEXT)
RETURNS VOID
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
BEGIN
  IF NOT is_app_admin() THEN
    RAISE EXCEPTION 'not_admin';
  END IF;
  IF p_message_id IS NULL OR btrim(p_message_id) = '' THEN
    RETURN;
  END IF;

  UPDATE messages
  SET deleted_at = now(), deleted_by = auth.uid(), content = ''
  WHERE id::text = p_message_id;

  UPDATE dm_messages
  SET deleted_at = now(), content = ''
  WHERE id::text = p_message_id;

  INSERT INTO premium_admin_audit (admin_id, target_user_id, action, reason, expires_at)
  VALUES (auth.uid(), NULL, 'delete_message', COALESCE(NULLIF(btrim(p_reason), ''), p_message_id), NULL);
END;
$$;

CREATE OR REPLACE FUNCTION admin_upsert_pria_faq(
  p_id TEXT,
  p_question_en TEXT,
  p_answer_en TEXT,
  p_topic TEXT DEFAULT NULL,
  p_keywords TEXT[] DEFAULT '{}'
)
RETURNS VOID
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
BEGIN
  IF NOT is_app_admin() THEN
    RAISE EXCEPTION 'not_admin';
  END IF;

  INSERT INTO pria_faq (id, topic, keywords, question_en, answer_en, updated_at)
  VALUES (p_id, p_topic, COALESCE(p_keywords, '{}'), p_question_en, p_answer_en, now())
  ON CONFLICT (id) DO UPDATE SET
    topic = EXCLUDED.topic,
    keywords = EXCLUDED.keywords,
    question_en = EXCLUDED.question_en,
    answer_en = EXCLUDED.answer_en,
    updated_at = now();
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
    'supporter_count', (SELECT count(*) FROM profiles WHERE (supporter_until IS NOT NULL AND supporter_until > now()) OR COALESCE(tip_count, 0) > 0),
    'gift_count', (SELECT count(*) FROM premium_gifts),
    'tip_count', (SELECT count(*) FROM support_tips),
    'tip_total_cents', (SELECT COALESCE(sum(amount_cents), 0) FROM support_tips),
    'daily_limit', daily_free_message_limit(),
    'pending_reports', (SELECT count(*) FROM reports WHERE COALESCE(status, 'pending') = 'pending'),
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
    'supporters', COALESCE((
      SELECT jsonb_agg(jsonb_build_object(
        'user_id', p.id,
        'display_name', p.display_name,
        'supporter_until', p.supporter_until,
        'tip_count', p.tip_count
      ) ORDER BY p.display_name)
      FROM profiles p
      WHERE (p.supporter_until IS NOT NULL AND p.supporter_until > now()) OR COALESCE(p.tip_count, 0) > 0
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
    ), '[]'::jsonb),
    'audit', COALESCE((
      SELECT jsonb_agg(jsonb_build_object(
        'id', a.id,
        'action', a.action,
        'reason', a.reason,
        'target_user_id', a.target_user_id,
        'expires_at', a.expires_at,
        'created_at', a.created_at
      ) ORDER BY a.created_at DESC)
      FROM premium_admin_audit a
    ), '[]'::jsonb)
  ) INTO result;

  RETURN result;
END;
$$;

GRANT EXECUTE ON FUNCTION daily_free_message_limit() TO authenticated;
GRANT EXECUTE ON FUNCTION get_pending_report_count() TO authenticated;
GRANT EXECUTE ON FUNCTION admin_grant_premium(UUID, TEXT, TIMESTAMPTZ) TO authenticated;
GRANT EXECUTE ON FUNCTION admin_revoke_premium(UUID, TEXT) TO authenticated;
GRANT EXECUTE ON FUNCTION admin_set_daily_limit(INTEGER, TEXT) TO authenticated;
GRANT EXECUTE ON FUNCTION admin_mute_user(UUID, INTEGER, TEXT) TO authenticated;
GRANT EXECUTE ON FUNCTION admin_ban_user(UUID, TEXT) TO authenticated;
GRANT EXECUTE ON FUNCTION admin_delete_reported_message(TEXT, TEXT) TO authenticated;
GRANT EXECUTE ON FUNCTION admin_upsert_pria_faq(TEXT, TEXT, TEXT, TEXT, TEXT[]) TO authenticated;
GRANT SELECT ON user_premium TO authenticated;
