// Sync the signed-in user's RevenueCat subscriber record into premium_entitlements.
// Secret: REVENUECAT_SECRET_API_KEY
// Never trust a client-supplied premium flag.

import { createClient } from 'https://esm.sh/@supabase/supabase-js@2';

const PREMIUM_ENTITLEMENT = 'premium';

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
  const user = userData.user;
  if (!user) return json({ error: 'unauthorized' }, 401);

  const secret = Deno.env.get('REVENUECAT_SECRET_API_KEY') ?? '';
  const admin = createClient(
    Deno.env.get('SUPABASE_URL') ?? '',
    Deno.env.get('SUPABASE_SERVICE_ROLE_KEY') ?? ''
  );

  if (!secret) {
    return json({ ok: true, synced: false });
  }

  const rc = await fetch(`https://api.revenuecat.com/v1/subscribers/${encodeURIComponent(user.id)}`, {
    headers: { Authorization: `Bearer ${secret}` },
  });
  if (!rc.ok) return json({ error: 'revenuecat_lookup_failed' }, 502);
  const body = await rc.json();
  const entitlement = body?.subscriber?.entitlements?.[PREMIUM_ENTITLEMENT];
  const expires = entitlement?.expires_date ?? null;
  const active = !!entitlement && (!expires || new Date(expires).getTime() > Date.now());

  await admin.rpc('apply_premium_entitlement', {
    p_user: user.id,
    p_active: active,
    p_source: 'subscription',
    p_product: entitlement?.product_identifier ?? 'com.bhavyat.canadapr.premium.monthly',
    p_store: 'APP_STORE',
    p_original_tx: entitlement?.purchase_date ?? null,
    p_expires: expires,
    p_environment: null,
  });

  return json({ ok: true, synced: true, is_premium: active, expires_at: expires });
});
