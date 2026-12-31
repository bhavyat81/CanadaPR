'use client';

import { useRouter } from 'next/navigation';
import { useI18n } from '@/lib/i18n';
import type { PremiumStatus } from '@/lib/premium';
import { remainingFreeMessages } from '@/lib/premium';

export default function MessageLimitBanner({ status }: { status: PremiumStatus | null }) {
  const { t } = useI18n();
  const router = useRouter();
  if (!status || status.is_premium) return null;
  const left = remainingFreeMessages(status);
  if (left > 20) return null;

  return (
    <div className="px-4 py-2 bg-red-50 dark:bg-red-950/40 border-t border-red-100 dark:border-red-900 text-[13px] text-red-800 dark:text-red-200 flex items-center justify-between gap-3">
      <span>
        {left === 0 ? t('dailyLimit') : `${left} ${t('messagesLeft')}`}
      </span>
      <button onClick={() => router.push('/premium')} className="font-semibold whitespace-nowrap">
        {t('upgrade')}
      </button>
    </div>
  );
}
