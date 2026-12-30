// Buyer purchases the non-renewing gift product, then assigns it to a free user.
// Refunds go to the original purchaser (Apple guideline 3.1.1).
// Secrets: REVENUECAT_SECRET_API_KEY, SUPABASE_URL, SUPABASE_ANON_KEY, SUPABASE_SERVICE_ROLE_KEY

import { createClient } from 'https://esm.sh/@supabase/supabase-js@2';

const GIFT_PRODUCT = 'com.bhavyat.canadapr.premium.gift.month';

Deno.serve(async (req) => {
  if (req.method === 'OPTIONS') {
    return new Response('ok', { headers: cors() });
  }

  const authHeader = req.headers.get('Authorization') ?? '';
  const supabaseUser = createClient(
    Deno.env.get('SUPABASE_URL') ?? '',
    Deno.env.get('SUPABASE_ANON_KEY') ?? '',
    { global: { headers: { Authorization: authHeader } } }
  );
  const { data: userData } = await supabaseUser.auth.getUser();
  const buyer = userData.user;
  if (!buyer) return json({ error: 'unauthorized' }, 401);

  const body = await req.json();
  const recipientId = String(body.recipient_id ?? '');
  const transactionId = String(body.transaction_id ?? '');
  if (!recipientId || !transactionId) return json({ error: 'missing_fields' }, 400);
  if (recipientId === buyer.id) return json({ error: 'cannot_gift_self' }, 400);

  const secret = Deno.env.get('REVENUECAT_SECRET_API_KEY') ?? '';
  if (!secret) return json({ error: 'revenuecat_not_configured' }, 503);

  const rc = await fetch(`https://api.revenuecat.com/v1/subscribers/${encodeURIComponent(buyer.id)}`, {
    headers: { Authorization: `Bearer ${secret}` },
  });
  if (!rc.ok) return json({ error: 'revenuecat_lookup_failed' }, 502);
  const payload = await rc.json();
  const purchases = payload.subscriber?.non_subscriptions?.[GIFT_PRODUCT] ?? [];
  const match = Array.isArray(purchases)
    ? purchases.find((row: { id?: string; store_transaction_id?: string }) =>
        row.id === transactionId || row.store_transaction_id === transactionId
      )
    : null;
  if (!match) return json({ error: 'gift_purchase_not_verified' }, 403);

  const admin = createClient(
    Deno.env.get('SUPABASE_URL') ?? '',
    Deno.env.get('SUPABASE_SERVICE_ROLE_KEY') ?? ''
  );

  const { data: existing } = await admin
    .from('premium_gifts')
    .select('id')
    .eq('transaction_id', transactionId)
    .maybeSingle();
  if (existing) return json({ error: 'gift_already_assigned' }, 409);

  const { error } = await admin.rpc('assign_verified_gift', {
    p_buyer_id: buyer.id,
    p_recipient_id: recipientId,
    p_product_id: GIFT_PRODUCT,
    p_transaction_id: transactionId,
  });
  if (error) return json({ error: error.message }, 400);

  return json({ ok: true });
});

function cors() {
  return {
    'Access-Control-Allow-Origin': '*',
    'Access-Control-Allow-Headers': 'authorization, content-type',
  };
}

function json(body: unknown, status = 200) {
  return new Response(JSON.stringify(body), {
    status,
    headers: { ...cors(), 'Content-Type': 'application/json' },
  });
}
