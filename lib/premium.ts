import { supabase } from '@/lib/supabase';
import { DAILY_FREE_MESSAGE_LIMIT } from '@/lib/appVersion';

export interface PremiumStatus {
  is_premium: boolean;
  source?: string | null;
  expires_at?: string | null;
  product_id?: string | null;
  gifted_by?: string | null;
  messages_used_today: number;
  daily_limit: number;
  is_supporter: boolean;
  show_supporter_badge: boolean;
  supporter_until?: string | null;
}

const EMPTY: PremiumStatus = {
  is_premium: false,
  messages_used_today: 0,
  daily_limit: DAILY_FREE_MESSAGE_LIMIT,
  is_supporter: false,
  show_supporter_badge: true,
};

export async function loadPremiumStatus(): Promise<PremiumStatus> {
  const { data, error } = await supabase.rpc('get_my_premium_status');
  if (error || !data) return EMPTY;
  const row = data as PremiumStatus;
  return {
    ...EMPTY,
    ...row,
    is_premium: !!row.is_premium,
    messages_used_today: Number(row.messages_used_today ?? 0),
    daily_limit: Number(row.daily_limit ?? DAILY_FREE_MESSAGE_LIMIT),
    is_supporter: !!row.is_supporter,
    show_supporter_badge: row.show_supporter_badge !== false,
  };
}

export async function loadPublicBadges(userIds: string[]): Promise<Record<string, { is_premium: boolean; is_supporter: boolean }>> {
  if (userIds.length === 0) return {};
  const { data, error } = await supabase.rpc('get_public_badges', { p_user_ids: userIds });
  if (error || !Array.isArray(data)) return {};
  const map: Record<string, { is_premium: boolean; is_supporter: boolean }> = {};
  (data as Array<{ user_id: string; is_premium: boolean; is_supporter: boolean }>).forEach((row) => {
    map[row.user_id] = { is_premium: !!row.is_premium, is_supporter: !!row.is_supporter };
  });
  return map;
}

export function remainingFreeMessages(status: PremiumStatus): number {
  if (status.is_premium) return Number.POSITIVE_INFINITY;
  return Math.max(0, status.daily_limit - status.messages_used_today);
}

export function isDailyLimitError(error: { message?: string } | null | undefined): boolean {
  return !!error?.message && /daily_message_limit/i.test(error.message);
}
