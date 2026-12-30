import { isNativeCapacitor } from '@/lib/capacitor';
import { supabase } from '@/lib/supabase';
import {
  GIFT_PRODUCT_ID,
  MANAGE_SUBSCRIPTIONS_URL,
  PREMIUM_PRODUCT_ID,
} from '@/lib/premium';

const IOS_KEY = process.env.NEXT_PUBLIC_REVENUECAT_IOS_API_KEY || '';

export function iapAvailable(): boolean {
  return isNativeCapacitor() && !!IOS_KEY;
}

async function loadPurchases() {
  const mod = await import('@revenuecat/purchases-capacitor');
  return mod.Purchases;
}

export async function configureIap(userId: string): Promise<void> {
  if (!iapAvailable()) return;
  const Purchases = await loadPurchases();
  await Purchases.configure({ apiKey: IOS_KEY, appUserID: userId });
}

export async function purchasePremium(): Promise<{ ok: boolean; message?: string }> {
  if (!iapAvailable()) {
    return { ok: false, message: 'Subscriptions are available in the Canada Chat iOS app.' };
  }
  try {
    const Purchases = await loadPurchases();
    const offerings = await Purchases.getOfferings();
    const pkg =
      offerings.current?.availablePackages.find((item) => item.product.identifier === PREMIUM_PRODUCT_ID) ??
      offerings.current?.availablePackages[0];
    if (!pkg) {
      const products = await Purchases.getProducts({ productIdentifiers: [PREMIUM_PRODUCT_ID] });
      const product = products.products[0];
      if (!product) return { ok: false, message: 'Premium product is not available yet.' };
      await Purchases.purchaseStoreProduct({ product });
    } else {
      await Purchases.purchasePackage({ aPackage: pkg });
    }
    await syncPremiumWithServer();
    return { ok: true };
  } catch (err) {
    const message = err instanceof Error ? err.message : 'Purchase cancelled.';
    if (/cancel/i.test(message)) return { ok: false, message: 'Purchase cancelled.' };
    return { ok: false, message };
  }
}

export async function restorePurchases(): Promise<{ ok: boolean; message?: string }> {
  if (!iapAvailable()) {
    return { ok: false, message: 'Restore is available in the Canada Chat iOS app.' };
  }
  try {
    const Purchases = await loadPurchases();
    await Purchases.restorePurchases();
    await syncPremiumWithServer();
    return { ok: true };
  } catch (err) {
    return { ok: false, message: err instanceof Error ? err.message : 'Could not restore purchases.' };
  }
}

export async function purchaseGift(): Promise<{ ok: boolean; transactionId?: string; message?: string }> {
  if (!iapAvailable()) {
    return { ok: false, message: 'Gifts are purchased in the Canada Chat iOS app.' };
  }
  try {
    const Purchases = await loadPurchases();
    const products = await Purchases.getProducts({ productIdentifiers: [GIFT_PRODUCT_ID] });
    const product = products.products[0];
    if (!product) return { ok: false, message: 'Gift product is not available yet.' };
    const result = await Purchases.purchaseStoreProduct({ product });
    const transactionId =
      result.transaction?.transactionIdentifier ||
      result.productIdentifier ||
      `${GIFT_PRODUCT_ID}:${Date.now()}`;
    return { ok: true, transactionId };
  } catch (err) {
    const message = err instanceof Error ? err.message : 'Purchase cancelled.';
    if (/cancel/i.test(message)) return { ok: false, message: 'Purchase cancelled.' };
    return { ok: false, message };
  }
}

export async function syncPremiumWithServer(): Promise<void> {
  const { data } = await supabase.auth.getSession();
  const token = data.session?.access_token;
  const url = process.env.NEXT_PUBLIC_SUPABASE_URL;
  if (!token || !url) return;
  await fetch(`${url}/functions/v1/sync-premium`, {
    method: 'POST',
    headers: {
      Authorization: `Bearer ${token}`,
      'Content-Type': 'application/json',
    },
    body: JSON.stringify({}),
  }).catch(() => undefined);
}

export async function assignGiftOnServer(recipientId: string, transactionId: string): Promise<{ ok: boolean; message?: string }> {
  const { data } = await supabase.auth.getSession();
  const token = data.session?.access_token;
  const url = process.env.NEXT_PUBLIC_SUPABASE_URL;
  if (!token || !url) return { ok: false, message: 'Sign in to send a gift.' };
  const response = await fetch(`${url}/functions/v1/assign-premium-gift`, {
    method: 'POST',
    headers: {
      Authorization: `Bearer ${token}`,
      'Content-Type': 'application/json',
    },
    body: JSON.stringify({ recipient_id: recipientId, transaction_id: transactionId }),
  });
  const payload = await response.json().catch(() => ({}));
  if (!response.ok) {
    return { ok: false, message: payload.error || 'Could not assign this gift.' };
  }
  return { ok: true };
}

export function openManageSubscriptions(): void {
  if (typeof window === 'undefined') return;
  window.open(MANAGE_SUBSCRIPTIONS_URL, '_blank', 'noopener,noreferrer');
}
