export const PURCHASES_UNAVAILABLE =
  "Purchases aren't available right now. Please try again later.";
export const PURCHASE_TIMEOUT_MS = 15000;

export function withTimeout<T>(promise: Promise<T>, ms = PURCHASE_TIMEOUT_MS): Promise<T> {
  return new Promise<T>((resolve, reject) => {
    const timer = setTimeout(() => reject(new Error(PURCHASES_UNAVAILABLE)), ms);
    promise.then(
      (value) => {
        clearTimeout(timer);
        resolve(value);
      },
      (error) => {
        clearTimeout(timer);
        reject(error);
      }
    );
  });
}

export function isPurchaseCancelled(error: unknown): boolean {
  if (!error || typeof error !== 'object') {
    return typeof error === 'string' && /cancel/i.test(error);
  }
  const row = error as { userCancelled?: boolean; code?: string | number; message?: string };
  if (row.userCancelled) return true;
  const code = String(row.code ?? '');
  if (code === '1' || /PURCHASE_CANCELLED|PurchaseCancelled/i.test(code)) return true;
  return /cancel/i.test(row.message ?? '');
}

export function friendlyPurchaseError(error: unknown): string | null {
  if (isPurchaseCancelled(error)) return null;
  return PURCHASES_UNAVAILABLE;
}
