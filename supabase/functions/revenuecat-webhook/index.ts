// RevenueCat webhook: verifies Authorization header, then writes entitlements
// with the service role. Clients never write premium status.
// Secrets: REVENUECAT_WEBHOOK_AUTH, SUPABASE_URL, SUPABASE_SERVICE_ROLE_KEY

import { createClient } from 'https://esm.sh/@supabase/supabase-js@2';

const PREMIUM_PRODUCTS = new Set([
  'com.bhavyat.canadapr.premium.monthly',
]);
const GIFT_PRODUCT = 'com.bhavyat.canadapr.premium.gift.month';
const SUPPORTER_PRODUCT = 'com.bhavyat.canadapr.supporter.monthly';
const TIP_AMOUNTS: Record<string, number> = {
  'com.bhavyat.canadapr.tip.099': 99,
  'com.bhavyat.canadapr.tip.299': 299,
  'com.bhavyat.canadapr.tip.499': 499,
  'com.bhavyat.canadapr.tip.999': 999,
  'com.bhavyat.canadapr.tip.1999': 1999,
};

type RcEvent = {
  type?: string;
  app_user_id?: string;
  product_id?: string;
  transaction_id?: string;
  original_transaction_id?: string;
  expiration_at_ms?: number | null;
  transferred_from?: string[];
  cancel_reason?: string | null;
  price?: number | null;
};

Deno.serve(async (req) => {
  const expected = Deno.env.get('REVENUECAT_WEBHOOK_AUTH') ?? '';
  const auth = req.headers.get('Authorization') ?? '';
  if (!expected || auth !== expected) {
    return new Response('unauthorized', { status: 401 });
  }

  const body = await req.json();
  const event = (body.event ?? body) as RcEvent;
  const userId = event.app_user_id;
  const productId = event.product_id ?? '';
  const type = event.type ?? '';

  if (type === 'TEST') {
    return new Response('ok', { status: 200 });
  }

  const supabase = createClient(
    Deno.env.get('SUPABASE_URL') ?? '',
    Deno.env.get('SUPABASE_SERVICE_ROLE_KEY') ?? ''
  );

  if (userId) {
    await supabase.from('purchase_events').insert({
      user_id: userId,
      event_type: type,
      product_id: productId,
      transaction_id: event.transaction_id ?? null,
      original_transaction_id: event.original_transaction_id ?? null,
      payload: body,
    });
  }

  if (!userId) {
    return new Response('ignored', { status: 200 });
  }

  const expiresAt = event.expiration_at_ms
    ? new Date(event.expiration_at_ms).toISOString()
    : null;

  const expiredTypes = new Set(['EXPIRATION', 'CANCELLATION']);
  const refundTypes = new Set(['REFUND', 'REFUND_REVERSED']);

  // Turning off auto-renewal keeps access until the paid period ends.
  // RevenueCat sends EXPIRATION when that period ends.
  const refunded = type === 'REFUND' || (
    type === 'CANCELLATION' && (
      event.cancel_reason === 'CUSTOMER_SUPPORT'
      || (typeof event.price === 'number' && event.price < 0)
    )
  );
  if (
    type === 'CANCELLATION'
    && !refunded
    && (PREMIUM_PRODUCTS.has(productId) || productId === SUPPORTER_PRODUCT)
    && event.expiration_at_ms
    && event.expiration_at_ms > Date.now()
  ) {
    return new Response('ok', { status: 200 });
  }

  if (PREMIUM_PRODUCTS.has(productId)) {
    const active = !expiredTypes.has(type) && type !== 'REFUND';
    await supabase.rpc('apply_verified_entitlement', {
      p_user_id: userId,
      p_is_premium: active,
      p_source: 'apple_subscription',
      p_product_id: productId,
      p_original_transaction_id: event.original_transaction_id ?? event.transaction_id ?? null,
      p_expires_at: active ? expiresAt : new Date().toISOString(),
      p_gifted_by: null,
    });
  }

  if (productId === SUPPORTER_PRODUCT) {
    const active = !expiredTypes.has(type) && type !== 'REFUND';
    await supabase.rpc('record_verified_supporter', {
      p_user_id: userId,
      p_expires_at: active ? expiresAt : new Date().toISOString(),
    });
  }

  if (TIP_AMOUNTS[productId] && (type === 'NON_RENEWING_PURCHASE' || type === 'INITIAL_PURCHASE')) {
    await supabase.rpc('record_verified_tip', {
      p_user_id: userId,
      p_product_id: productId,
      p_amount_cents: TIP_AMOUNTS[productId],
      p_transaction_id: event.transaction_id ?? `${userId}-${productId}-${Date.now()}`,
    });
  }

  if (productId === GIFT_PRODUCT && refunded) {
    await supabase
      .from('premium_gifts')
      .update({ status: 'refunded' })
      .eq('transaction_id', event.transaction_id ?? '');
  }

  if (refundTypes.has(type) && PREMIUM_PRODUCTS.has(productId) && type === 'REFUND') {
    await supabase.rpc('apply_verified_entitlement', {
      p_user_id: userId,
      p_is_premium: false,
      p_source: 'apple_subscription',
      p_product_id: productId,
      p_original_transaction_id: event.original_transaction_id ?? null,
      p_expires_at: new Date().toISOString(),
      p_gifted_by: null,
    });
  }

  return new Response('ok', { status: 200 });
});
