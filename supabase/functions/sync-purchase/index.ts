// After a native purchase or restore, the app calls this function with the
// user JWT. The function asks RevenueCat for the subscriber record using the
// secret API key, then writes entitlements. The client is never trusted.
// Secrets: REVENUECAT_SECRET_API_KEY, SUPABASE_URL, SUPABASE_ANON_KEY, SUPABASE_SERVICE_ROLE_KEY

import { createClient } from 'https://esm.sh/@supabase/supabase-js@2';

const PREMIUM_ENTITLEMENT = 'premium';
const SUPPORTER_ENTITLEMENT = 'supporter';
const TIP_AMOUNTS: Record<string, number> = {
  'com.bhavyat.canadapr.tip.099': 99,
  'com.bhavyat.canadapr.tip.299': 299,
  'com.bhavyat.canadapr.tip.499': 499,
  'com.bhavyat.canadapr.tip.999': 999,
  'com.bhavyat.canadapr.tip.1999': 1999,
};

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
  const user = userData.user;
  if (!user) {
    return json({ error: 'unauthorized' }, 401);
  }

  const secret = Deno.env.get('REVENUECAT_SECRET_API_KEY') ?? '';
  if (!secret) {
    return json({ error: 'revenuecat_not_configured', is_premium: false }, 200);
  }

  const rc = await fetch(`https://api.revenuecat.com/v1/subscribers/${encodeURIComponent(user.id)}`, {
    headers: { Authorization: `Bearer ${secret}` },
  });
  if (!rc.ok) {
    return json({ error: 'revenuecat_lookup_failed' }, 502);
  }
  const payload = await rc.json();
  const subscriber = payload.subscriber ?? {};
  const entitlements = subscriber.entitlements ?? {};
  const premium = entitlements[PREMIUM_ENTITLEMENT];
  const supporter = entitlements[SUPPORTER_ENTITLEMENT];

  const admin = createClient(
    Deno.env.get('SUPABASE_URL') ?? '',
    Deno.env.get('SUPABASE_SERVICE_ROLE_KEY') ?? ''
  );

  const premiumActive = !!(premium && (!premium.expires_date || new Date(premium.expires_date) > new Date()));
  const { data: existing } = await admin
    .from('premium_entitlements')
    .select('source, expires_at, is_premium')
    .eq('user_id', user.id)
    .maybeSingle();
  const giftStillActive = existing?.source === 'gift'
    && existing?.is_premium
    && existing?.expires_at
    && new Date(existing.expires_at) > new Date();

  const adminStillActive = existing?.source === 'admin'
    && existing?.is_premium
    && (!existing.expires_at || new Date(existing.expires_at) > new Date());

  // A restore/sync must not wipe still-active gifted or admin-granted Premium.
  if (premiumActive || (!giftStillActive && !adminStillActive)) {
    await admin.rpc('apply_verified_entitlement', {
      p_user_id: user.id,
      p_is_premium: premiumActive,
      p_source: 'apple_subscription',
      p_product_id: premium?.product_identifier ?? 'com.bhavyat.canadapr.premium.monthly',
      p_original_transaction_id: premium?.purchase_date ?? null,
      p_expires_at: premium?.expires_date ?? null,
      p_gifted_by: null,
    });
  }

  if (supporter) {
    const supporterActive = !supporter.expires_date || new Date(supporter.expires_date) > new Date();
    await admin.rpc('record_verified_supporter', {
      p_user_id: user.id,
      p_expires_at: supporterActive ? supporter.expires_date : new Date().toISOString(),
    });
  }

  const body = await req.json().catch(() => ({}));
  const tipProduct = typeof body.tip_product_id === 'string' ? body.tip_product_id : '';
  const tipTx = typeof body.tip_transaction_id === 'string' ? body.tip_transaction_id : '';
  if (tipProduct && TIP_AMOUNTS[tipProduct] && tipTx) {
    const nonSubs = subscriber.non_subscriptions ?? {};
    const purchases = nonSubs[tipProduct] ?? [];
    const match = Array.isArray(purchases)
      ? purchases.find((row: { id?: string; store_transaction_id?: string }) =>
          row.id === tipTx || row.store_transaction_id === tipTx
        )
      : null;
    if (match) {
      await admin.rpc('record_verified_tip', {
        p_user_id: user.id,
        p_product_id: tipProduct,
        p_amount_cents: TIP_AMOUNTS[tipProduct],
        p_transaction_id: tipTx,
      });
    }
  }

  return json({ ok: true, is_premium: premiumActive });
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
