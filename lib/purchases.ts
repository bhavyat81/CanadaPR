import { Capacitor } from '@capacitor/core';
import { supabase } from '@/lib/supabase';
import {
  GIFT_PRODUCT_ID,
  MANAGE_SUBSCRIPTIONS_ITMS,
  MANAGE_SUBSCRIPTIONS_URL,
  PREMIUM_PRODUCT_ID,
  SUPPORTER_PRODUCT_ID,
  TIP_PRODUCTS,
} from '@/lib/appVersion';
import {
  PURCHASES_UNAVAILABLE,
  friendlyPurchaseError,
  isPurchaseCancelled,
  withTimeout,
} from '@/lib/purchaseErrors';

export { PURCHASES_UNAVAILABLE, friendlyPurchaseError, isPurchaseCancelled, withTimeout };

export type PurchaseKind = 'premium' | 'gift' | 'tip' | 'supporter';

export interface StoreProductInfo {
  id: string;
  title: string;
  priceString: string;
  kind: PurchaseKind;
}

const IOS_KEY = process.env.NEXT_PUBLIC_REVENUECAT_IOS_KEY || 'appl_LuxPwVQZMlbWqtIbstKjHBeMkvI';

let configuredFor: string | null = null;

function isNativeIos(): boolean {
  return Capacitor.isNativePlatform() && Capacitor.getPlatform() === 'ios';
}

async function getPurchases() {
  const mod = await import('@revenuecat/purchases-capacitor');
  return mod.Purchases;
}

async function ensurePurchasesReady(): Promise<void> {
  const { data } = await supabase.auth.getSession();
  const userId = data.session?.user?.id;
  if (!userId) throw new Error('Please sign in again.');
  const ready = await withTimeout(configurePurchases(userId));
  if (!ready) throw new Error(PURCHASES_UNAVAILABLE);
}

export async function configurePurchases(userId: string): Promise<boolean> {
  if (!isNativeIos() || !IOS_KEY) return false;
  const Purchases = await getPurchases();
  if (configuredFor !== userId) {
    await Purchases.configure({ apiKey: IOS_KEY, appUserID: userId });
    configuredFor = userId;
  } else {
    await Purchases.logIn({ appUserID: userId });
  }
  return true;
}

export async function listStoreProducts(): Promise<StoreProductInfo[]> {
  if (!isNativeIos() || !IOS_KEY) return fallbackCatalog();
  try {
    await ensurePurchasesReady();
    const Purchases = await getPurchases();
    const ids = [
      PREMIUM_PRODUCT_ID,
      GIFT_PRODUCT_ID,
      SUPPORTER_PRODUCT_ID,
      ...TIP_PRODUCTS.map((tip) => tip.id),
    ];
    const { products } = await withTimeout(Purchases.getProducts({ productIdentifiers: ids }));
    return products.map((product) => ({
      id: product.identifier,
      title: product.title,
      priceString: product.priceString,
      kind: kindFor(product.identifier),
    }));
  } catch {
    return [];
  }
}

export async function purchaseProduct(productId: string): Promise<{ transactionId: string | null }> {
  if (!isNativeIos() || !IOS_KEY) {
    throw new Error(PURCHASES_UNAVAILABLE);
  }
  try {
    await ensurePurchasesReady();
    const Purchases = await getPurchases();
    const { products } = await withTimeout(Purchases.getProducts({ productIdentifiers: [productId] }));
    const product = products[0];
    if (!product) throw new Error(PURCHASES_UNAVAILABLE);
    const result = await withTimeout(Purchases.purchaseStoreProduct({ product }));
    const transactionId =
      result.transaction?.transactionIdentifier ||
      result.productIdentifier ||
      null;
    await syncPurchaseWithServer(
      kindFor(productId) === 'tip'
        ? { tip_product_id: productId, tip_transaction_id: transactionId }
        : {}
    );
    return { transactionId };
  } catch (error) {
    if (isPurchaseCancelled(error)) {
      const cancelled = new Error('cancelled');
      (cancelled as Error & { userCancelled?: boolean }).userCancelled = true;
      throw cancelled;
    }
    throw new Error(PURCHASES_UNAVAILABLE);
  }
}

export async function restorePurchases(): Promise<void> {
  if (!isNativeIos() || !IOS_KEY) {
    throw new Error(PURCHASES_UNAVAILABLE);
  }
  try {
    await ensurePurchasesReady();
    const Purchases = await getPurchases();
    await withTimeout(Purchases.restorePurchases());
    await syncPurchaseWithServer();
  } catch (error) {
    if (isPurchaseCancelled(error)) {
      const cancelled = new Error('cancelled');
      (cancelled as Error & { userCancelled?: boolean }).userCancelled = true;
      throw cancelled;
    }
    throw new Error(PURCHASES_UNAVAILABLE);
  }
}

export async function logOutPurchases(): Promise<void> {
  if (!isNativeIos() || !IOS_KEY || !configuredFor) {
    configuredFor = null;
    return;
  }
  try {
    const Purchases = await getPurchases();
    await Purchases.logOut();
  } catch {
    // Logout should still clear the Canada Chat session if RevenueCat is unavailable.
  }
  configuredFor = null;
}

export async function getSubscriptionManagementUrl(): Promise<string> {
  if (isNativeIos() && IOS_KEY) {
    try {
      const Purchases = await getPurchases();
      const { customerInfo } = await Purchases.getCustomerInfo();
      if (customerInfo.managementURL) return customerInfo.managementURL;
    } catch {
      // Fall through to Apple's subscription page.
    }
    return MANAGE_SUBSCRIPTIONS_ITMS;
  }
  return MANAGE_SUBSCRIPTIONS_URL;
}

export async function openSubscriptionManagement(): Promise<void> {
  const url = await getSubscriptionManagementUrl();
  window.location.href = url;
}

export async function syncPurchaseWithServer(extra: Record<string, unknown> = {}): Promise<void> {
  const { data } = await supabase.auth.getSession();
  const token = data.session?.access_token;
  const url = process.env.NEXT_PUBLIC_SUPABASE_URL;
  if (!token || !url) return;
  await fetch(`${url}/functions/v1/sync-purchase`, {
    method: 'POST',
    headers: {
      Authorization: `Bearer ${token}`,
      'Content-Type': 'application/json',
    },
    body: JSON.stringify(extra),
  });
}

export async function assignGift(recipientId: string, transactionId: string): Promise<void> {
  const { data } = await supabase.auth.getSession();
  const token = data.session?.access_token;
  const url = process.env.NEXT_PUBLIC_SUPABASE_URL;
  if (!token || !url) throw new Error('Please sign in again.');
  const response = await fetch(`${url}/functions/v1/assign-gift`, {
    method: 'POST',
    headers: {
      Authorization: `Bearer ${token}`,
      'Content-Type': 'application/json',
    },
    body: JSON.stringify({ recipient_id: recipientId, transaction_id: transactionId }),
  });
  const payload = await response.json().catch(() => ({}));
  if (!response.ok) {
    throw new Error(payload.error || 'Could not assign this gift.');
  }
}

function kindFor(productId: string): PurchaseKind {
  if (productId === PREMIUM_PRODUCT_ID) return 'premium';
  if (productId === GIFT_PRODUCT_ID) return 'gift';
  if (productId === SUPPORTER_PRODUCT_ID) return 'supporter';
  return 'tip';
}

function fallbackCatalog(): StoreProductInfo[] {
  return [
    { id: PREMIUM_PRODUCT_ID, title: 'Canada Chat Premium', priceString: '$4.99', kind: 'premium' },
    { id: GIFT_PRODUCT_ID, title: 'Gift Premium (1 month)', priceString: '$4.99', kind: 'gift' },
    { id: SUPPORTER_PRODUCT_ID, title: 'Monthly supporter', priceString: '$2.99', kind: 'supporter' },
    ...TIP_PRODUCTS.map((tip) => ({
      id: tip.id,
      title: `Tip ${tip.label}`,
      priceString: tip.label,
      kind: 'tip' as const,
    })),
  ];
}
