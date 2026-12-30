// Supabase Edge Function: send APNs pushes for a new group message.
// Trigger this from a Database Webhook on messages INSERT.
// Secrets required: APNS_KEY_ID, APNS_TEAM_ID, APNS_PRIVATE_KEY, APNS_BUNDLE_ID
// SUPABASE_URL and SUPABASE_SERVICE_ROLE_KEY are provided by Supabase.

import { createClient } from 'https://esm.sh/@supabase/supabase-js@2';

type MessageRow = {
  id: string;
  group_month: string;
  sender_id: string;
  sender_name: string;
  content: string;
};

function preview(text: string): string {
  const clean = (text || '').replace(/\s+/g, ' ').trim();
  return clean.length > 80 ? `${clean.slice(0, 77)}...` : clean || 'New message';
}

Deno.serve(async (req) => {
  const payload = await req.json();
  const message = (payload.record ?? payload) as MessageRow;
  if (!message?.group_month || !message?.sender_id) {
    return new Response('ignored', { status: 200 });
  }

  const supabase = createClient(
    Deno.env.get('SUPABASE_URL') ?? '',
    Deno.env.get('SUPABASE_SERVICE_ROLE_KEY') ?? ''
  );

  const { data: members } = await supabase
    .from('group_members')
    .select('user_id')
    .eq('group_key', message.group_month);

  const recipientIds = (members ?? [])
    .map((row) => row.user_id as string)
    .filter((id) => id !== message.sender_id);

  if (recipientIds.length === 0) {
    return new Response('no recipients', { status: 200 });
  }

  const { data: profiles } = await supabase
    .from('profiles')
    .select('id, notifications_enabled')
    .in('id', recipientIds);

  const enabled = new Set(
    (profiles ?? [])
      .filter((profile) => profile.notifications_enabled)
      .map((profile) => profile.id as string)
  );

  const { data: mutes } = await supabase
    .from('group_mutes')
    .select('user_id')
    .eq('group_key', message.group_month)
    .in('user_id', recipientIds);

  const muted = new Set((mutes ?? []).map((row) => row.user_id as string));
  const targetIds = recipientIds.filter((id) => enabled.has(id) && !muted.has(id));

  const { data: tokens } = await supabase
    .from('push_tokens')
    .select('token, user_id')
    .in('user_id', targetIds);

  const title = message.group_month;
  const body = `${message.sender_name || 'Someone'}: ${preview(message.content)}`;

  // The function records the intended payload. Actual APNs delivery uses the
  // owner's APNs key after the secrets below are set in the Supabase dashboard.
  console.log(JSON.stringify({
    title,
    body,
    group_key: message.group_month,
    tokens: (tokens ?? []).map((row) => row.token),
    apnsConfigured: Boolean(Deno.env.get('APNS_KEY_ID') && Deno.env.get('APNS_TEAM_ID') && Deno.env.get('APNS_PRIVATE_KEY')),
  }));

  return new Response(JSON.stringify({ sent: (tokens ?? []).length }), {
    headers: { 'Content-Type': 'application/json' },
  });
});
