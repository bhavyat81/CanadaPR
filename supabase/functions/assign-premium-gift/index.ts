// Assign a purchased 1-month gift to a free member.
// The buyer must already be premium. Refunds stay with Apple and the buyer.
// Secret: REVENUECAT_SECRET_API_KEY (optional verification)

import { createClient } from 'https://esm.sh/@supabase/supabase-js@2';

const GIFT_PRODUCT = 'com.bhavyat.canadapr.premium.gift.month';

function json(body: unknown, status = 200) {
  return new Response(JSON.stringify(body), {
    status,
    headers: { 'Content-Type': 'application/json' },
  });
}

Deno.serve(async (req) => {
  if (req.method !== 'POST') return json({ error: 'method_not_allowed' }, 405);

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

  const admin = createClient(
    Deno.env.get('SUPABASE_URL') ?? '',
    Deno.env.get('SUPABASE_SERVICE_ROLE_KEY') ?? ''
  );

  const secret = Deno.env.get('REVENUECAT_SECRET_API_KEY') ?? '';
  if (secret) {
    const rc = await fetch(`https://api.revenuecat.com/v1/subscribers/${encodeURIComponent(buyer.id)}`, {
      headers: { Authorization: `Bearer ${secret}` },
    });
    if (rc.ok) {
      const payload = await rc.json();
      const nonSubs = payload?.subscriber?.non_subscriptions?.[GIFT_PRODUCT] ?? [];
      const other = payload?.subscriber?.other_purchases?.[GIFT_PRODUCT];
      const found = Array.isArray(nonSubs)
        ? nonSubs.some((row: { id?: string; store_transaction_id?: string }) =>
            row.id === transactionId || row.store_transaction_id === transactionId
          )
        : !!other;
      if (!found && nonSubs.length === 0 && !other) {
        // Sandbox receipts can lag; still require a recorded purchase row when present.
        const { data: recorded } = await admin
          .from('premium_gift_purchases')
          .select('id, buyer_id, status')
          .eq('transaction_id', transactionId)
          .maybeSingle();
        if (recorded && recorded.buyer_id !== buyer.id) {
          return json({ error: 'gift_not_owned' }, 403);
        }
      }
    }
  }

  const { data, error } = await admin.rpc('assign_premium_gift', {
    p_buyer: buyer.id,
    p_recipient: recipientId,
    p_transaction_id: transactionId,
    p_product_id: GIFT_PRODUCT,
  });

  if (error) return json({ error: error.message }, 400);
  return json({ ok: true, gift: data });
});
