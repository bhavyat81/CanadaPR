// RevenueCat webhook → premium_entitlements / gift purchases.
// Secret: REVENUECAT_WEBHOOK_SECRET (Authorization header from the RevenueCat dashboard)
// SUPABASE_URL and SUPABASE_SERVICE_ROLE_KEY are provided by Supabase.

import { createClient } from 'https://esm.sh/@supabase/supabase-js@2';

const PREMIUM_PRODUCT = 'com.bhavyat.canadapr.premium.monthly';
const GIFT_PRODUCT = 'com.bhavyat.canadapr.premium.gift.month';

type RcEvent = {
  id?: string;
  type?: string;
  app_user_id?: string;
  product_id?: string;
  entitlement_ids?: string[];
  expiration_at_ms?: number | null;
  original_transaction_id?: string;
  transaction_id?: string;
  store?: string;
  environment?: string;
};

function json(body: unknown, status = 200) {
  return new Response(JSON.stringify(body), {
    status,
    headers: { 'Content-Type': 'application/json' },
  });
}

Deno.serve(async (req) => {
  if (req.method !== 'POST') return json({ error: 'method_not_allowed' }, 405);

  const expected = Deno.env.get('REVENUECAT_WEBHOOK_SECRET') ?? '';
  const auth = req.headers.get('Authorization') ?? '';
  if (!expected || (auth !== expected && auth !== `Bearer ${expected}`)) {
    return json({ error: 'unauthorized' }, 401);
  }

  const payload = await req.json();
  const event = (payload.event ?? payload) as RcEvent;
  const type = event.type ?? 'UNKNOWN';
  const userId = event.app_user_id ?? '';
  const productId = event.product_id ?? '';

  const supabase = createClient(
    Deno.env.get('SUPABASE_URL') ?? '',
    Deno.env.get('SUPABASE_SERVICE_ROLE_KEY') ?? ''
  );

  if (event.id) {
    const { error } = await supabase.from('premium_events').insert({
      event_id: event.id,
      user_id: userId || null,
      event_type: type,
      product_id: productId || null,
      payload,
    });
    if (error && error.code === '23505') return json({ ok: true, duplicate: true });
  }

  if (type === 'TEST') return json({ ok: true, test: true });

  const expires = event.expiration_at_ms ? new Date(event.expiration_at_ms).toISOString() : null;
  const tx = event.transaction_id || event.original_transaction_id || event.id || '';

  if (productId === GIFT_PRODUCT || type === 'NON_RENEWING_PURCHASE') {
    if (type === 'CANCELLATION' || type === 'REFUND') {
      await supabase.rpc('refund_premium_gift', { p_transaction_id: tx });
      return json({ ok: true, refunded: true });
    }
    if (userId && tx) {
      await supabase.from('premium_gift_purchases').upsert({
        buyer_id: userId,
        product_id: productId || GIFT_PRODUCT,
        transaction_id: tx,
        status: 'purchased',
      }, { onConflict: 'transaction_id' });
    }
    return json({ ok: true, gift: true });
  }

  const activating = ['INITIAL_PURCHASE', 'RENEWAL', 'UNCANCELLATION', 'PRODUCT_CHANGE', 'NON_RENEWING_PURCHASE'].includes(type);
  const deactivating = ['EXPIRATION', 'CANCELLATION'].includes(type) && type === 'EXPIRATION';
  const refund = type === 'CANCELLATION' && (event as { cancel_reason?: string }).cancel_reason === 'CUSTOMER_SUPPORT';

  if (!userId) return json({ ok: true, ignored: true });

  if (activating || productId === PREMIUM_PRODUCT) {
    if (['EXPIRATION'].includes(type) || refund) {
      await supabase.rpc('apply_premium_entitlement', {
        p_user: userId,
        p_active: false,
        p_source: 'subscription',
        p_product: productId || PREMIUM_PRODUCT,
        p_store: event.store ?? 'APP_STORE',
        p_original_tx: event.original_transaction_id ?? tx,
        p_expires: expires,
        p_environment: event.environment ?? null,
      });
    } else if (activating) {
      await supabase.rpc('apply_premium_entitlement', {
        p_user: userId,
        p_active: true,
        p_source: 'subscription',
        p_product: productId || PREMIUM_PRODUCT,
        p_store: event.store ?? 'APP_STORE',
        p_original_tx: event.original_transaction_id ?? tx,
        p_expires: expires,
        p_environment: event.environment ?? null,
      });
    }
  } else if (deactivating || type === 'EXPIRATION') {
    await supabase.rpc('apply_premium_entitlement', {
      p_user: userId,
      p_active: false,
      p_source: 'subscription',
      p_product: productId || PREMIUM_PRODUCT,
      p_store: event.store ?? 'APP_STORE',
      p_original_tx: event.original_transaction_id ?? tx,
      p_expires: expires,
      p_environment: event.environment ?? null,
    });
  }

  return json({ ok: true });
});
