-- Canada Chat – additive chat photos, hide-for-me, and soft delete.
-- Safe for existing users: new columns, tables, bucket, and functions only.
-- Run AFTER schema_v122.

ALTER TABLE messages ADD COLUMN IF NOT EXISTS media_url TEXT;
ALTER TABLE messages ADD COLUMN IF NOT EXISTS media_type TEXT;
ALTER TABLE messages ADD COLUMN IF NOT EXISTS deleted_at TIMESTAMPTZ;
ALTER TABLE messages ADD COLUMN IF NOT EXISTS deleted_by UUID REFERENCES profiles(id) ON DELETE SET NULL;

CREATE TABLE IF NOT EXISTS hidden_messages (
  user_id UUID NOT NULL REFERENCES profiles(id) ON DELETE CASCADE,
  message_id UUID NOT NULL REFERENCES messages(id) ON DELETE CASCADE,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  PRIMARY KEY (user_id, message_id)
);

ALTER TABLE hidden_messages ENABLE ROW LEVEL SECURITY;

DROP POLICY IF EXISTS "Users manage own hidden messages" ON hidden_messages;
CREATE POLICY "Users manage own hidden messages"
  ON hidden_messages FOR ALL
  USING (auth.uid() = user_id)
  WITH CHECK (auth.uid() = user_id);

INSERT INTO storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
VALUES ('chat-media', 'chat-media', false, 10485760, ARRAY['image/jpeg', 'image/png', 'image/webp'])
ON CONFLICT (id) DO UPDATE
SET public = false,
    file_size_limit = 10485760,
    allowed_mime_types = ARRAY['image/jpeg', 'image/png', 'image/webp'];

-- Path format: <group_key with ':' replaced by '__'>/<user_id>/<file>
CREATE OR REPLACE FUNCTION chat_media_group_key(object_name TEXT)
RETURNS TEXT
LANGUAGE sql
IMMUTABLE
AS $$
  SELECT replace(split_part(object_name, '/', 1), '__', ':');
$$;

DROP POLICY IF EXISTS "Group members can read chat media" ON storage.objects;
CREATE POLICY "Group members can read chat media"
  ON storage.objects FOR SELECT
  USING (
    bucket_id = 'chat-media'
    AND EXISTS (
      SELECT 1 FROM group_members
      WHERE group_members.user_id = auth.uid()
        AND group_members.group_key = chat_media_group_key(name)
    )
  );

DROP POLICY IF EXISTS "Group members can upload own chat media" ON storage.objects;
CREATE POLICY "Group members can upload own chat media"
  ON storage.objects FOR INSERT
  WITH CHECK (
    bucket_id = 'chat-media'
    AND split_part(name, '/', 2) = auth.uid()::text
    AND EXISTS (
      SELECT 1 FROM group_members
      WHERE group_members.user_id = auth.uid()
        AND group_members.group_key = chat_media_group_key(name)
    )
  );

DROP POLICY IF EXISTS "Senders and admins can delete chat media" ON storage.objects;
CREATE POLICY "Senders and admins can delete chat media"
  ON storage.objects FOR DELETE
  USING (
    bucket_id = 'chat-media'
    AND (
      split_part(name, '/', 2) = auth.uid()::text
      OR EXISTS (
        SELECT 1 FROM profiles
        WHERE profiles.id = auth.uid()
          AND profiles.role IN ('admin', 'creator_admin')
      )
    )
  );

CREATE OR REPLACE FUNCTION soft_delete_message(p_message_id UUID)
RETURNS TEXT
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  msg messages%ROWTYPE;
  actor_role TEXT;
  media_path TEXT;
BEGIN
  SELECT * INTO msg FROM messages WHERE id = p_message_id;
  IF NOT FOUND THEN
    RAISE EXCEPTION 'Message not found';
  END IF;

  SELECT role INTO actor_role FROM profiles WHERE id = auth.uid();

  IF msg.sender_id <> auth.uid()
     AND COALESCE(actor_role, 'member') NOT IN ('admin', 'creator_admin') THEN
    RAISE EXCEPTION 'Not allowed to delete this message';
  END IF;

  IF msg.sender_id = auth.uid()
     AND COALESCE(actor_role, 'member') NOT IN ('admin', 'creator_admin')
     AND msg.created_at < now() - interval '48 hours' THEN
    RAISE EXCEPTION 'Messages can be deleted for everyone within 48 hours';
  END IF;

  media_path := COALESCE(msg.media_url, msg.image_url);

  UPDATE messages
  SET content = '',
      image_url = NULL,
      media_url = NULL,
      media_type = NULL,
      deleted_at = now(),
      deleted_by = auth.uid()
  WHERE id = p_message_id;

  RETURN media_path;
END;
$$;

REVOKE ALL ON FUNCTION soft_delete_message(UUID) FROM PUBLIC;
GRANT EXECUTE ON FUNCTION soft_delete_message(UUID) TO authenticated;
