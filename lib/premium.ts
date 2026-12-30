import { supabase } from '@/lib/supabase';

export const PREMIUM_PRODUCT_ID = 'com.bhavyat.canadapr.premium.monthly';
export const GIFT_PRODUCT_ID = 'com.bhavyat.canadapr.premium.gift.month';
export const PREMIUM_ENTITLEMENT_ID = 'premium';
export const PREMIUM_PRICE_LABEL = '$4.99 USD';
export const PREMIUM_PERIOD_LABEL = 'month';
export const FREE_DAILY_MESSAGE_LIMIT = 100;
export const MANAGE_SUBSCRIPTIONS_URL = 'https://apps.apple.com/account/subscriptions';

export interface PremiumStatus {
  isPremium: boolean;
  source: string | null;
  expiresAt: string | null;
  productId: string | null;
  dailyUsed: number;
  dailyLimit: number;
}

const EMPTY_STATUS: PremiumStatus = {
  isPremium: false,
  source: null,
  expiresAt: null,
  productId: null,
  dailyUsed: 0,
  dailyLimit: FREE_DAILY_MESSAGE_LIMIT,
};

export async function fetchPremiumStatus(): Promise<PremiumStatus> {
  const { data, error } = await supabase.rpc('get_my_premium_status');
  if (error || !data) return EMPTY_STATUS;
  const row = data as {
    is_premium?: boolean;
    source?: string | null;
    expires_at?: string | null;
    product_id?: string | null;
    daily_used?: number;
    daily_limit?: number;
  };
  return {
    isPremium: !!row.is_premium,
    source: row.source ?? null,
    expiresAt: row.expires_at ?? null,
    productId: row.product_id ?? null,
    dailyUsed: row.daily_used ?? 0,
    dailyLimit: row.daily_limit ?? FREE_DAILY_MESSAGE_LIMIT,
  };
}

export async function fetchPremiumUserIds(userIds: string[]): Promise<Set<string>> {
  const unique = [...new Set(userIds.filter(Boolean))];
  if (unique.length === 0) return new Set();
  const { data, error } = await supabase.rpc('list_premium_user_ids', { user_ids: unique });
  if (error || !data) return new Set();
  return new Set((data as Array<{ user_id: string }>).map((row) => row.user_id));
}

export function remainingFreeMessages(status: PremiumStatus): number {
  if (status.isPremium) return Number.POSITIVE_INFINITY;
  return Math.max(0, status.dailyLimit - status.dailyUsed);
}

export function isDailyLimitError(error: { message?: string; hint?: string } | null): boolean {
  const text = `${error?.message ?? ''} ${error?.hint ?? ''}`.toLowerCase();
  return text.includes('daily_message_limit');
}
