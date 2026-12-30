'use client';

import { useEffect, useState } from 'react';
import { useRouter } from 'next/navigation';
import { useAuth } from '@/components/AuthProvider';
import { useLanguage } from '@/components/LanguageProvider';
import { usePremium } from '@/components/PremiumProvider';
import PageLoader from '@/components/PageLoader';
import { iapAvailable, openManageSubscriptions, purchasePremium, restorePurchases } from '@/lib/iap';
import { PREMIUM_PRICE_LABEL } from '@/lib/premium';
import { navigateBack, parentRoute } from '@/lib/navigation';

export default function PremiumPage() {
  const { user, loading } = useAuth();
  const { t } = useLanguage();
  const premium = usePremium();
  const router = useRouter();
  const [busy, setBusy] = useState(false);
  const [message, setMessage] = useState('');

  useEffect(() => {
    if (!loading && !user) router.push('/login');
  }, [user, loading, router]);

  if (loading || !user) return <PageLoader label={t('loading')} />;

  const run = async (fn: () => Promise<{ ok: boolean; message?: string }>) => {
    setBusy(true);
    setMessage('');
    const result = await fn();
    await premium.refresh();
    setBusy(false);
    setMessage(result.ok ? t('premiumActive') : result.message || '');
  };

  return (
    <div className="min-h-screen bg-[#F4F6F6] dark:bg-slate-900 px-4 pt-4 pb-28 page-fade-in">
      <div className="max-w-md mx-auto space-y-4">
        <button onClick={() => navigateBack(router, parentRoute('/premium/', ''))} className="min-h-[44px] text-red-600 font-semibold">
          {t('back')}
        </button>
        <section className="rounded-2xl bg-[#B3121C] text-white p-5 shadow-sm">
          <p className="text-[11px] font-semibold tracking-[0.14em] text-white/70">PREMIUM</p>
          <h1 className="text-[28px] font-bold mt-2">{t('premiumTitle')}</h1>
          <p className="text-[18px] font-semibold mt-3">{t('premiumPrice')}</p>
          <p className="text-[14px] text-white/80 mt-1">{t('premiumPeriod')}</p>
        </section>

        <section className="bg-white dark:bg-slate-800 rounded-2xl p-5 border border-black/[0.04] space-y-2">
          <p className="text-[15px] text-gray-700 dark:text-slate-200">{t('dailyLimit')}</p>
          <p className="text-[15px] text-gray-700 dark:text-slate-200">{t('dmPremiumOnly')}</p>
          <p className="text-[15px] text-gray-700 dark:text-slate-200">{t('giftExplain')}</p>
          {premium.isPremium && <p className="text-sm font-semibold text-red-600">{t('premiumActive')}</p>}
        </section>

        <section className="bg-white dark:bg-slate-800 rounded-2xl p-5 border border-black/[0.04] space-y-3">
          {!iapAvailable() && <p className="text-sm text-gray-500">{t('premiumIosOnly')}</p>}
          <button
            disabled={busy || premium.isPremium}
            onClick={() => run(purchasePremium)}
            className="w-full min-h-[48px] rounded-xl bg-red-600 text-white font-semibold disabled:opacity-50"
          >
            {t('subscribe')}
          </button>
          <button
            disabled={busy}
            onClick={() => run(restorePurchases)}
            className="w-full min-h-[48px] rounded-xl bg-gray-100 dark:bg-slate-700 font-semibold"
          >
            {t('restore')}
          </button>
          <button
            onClick={openManageSubscriptions}
            className="w-full min-h-[48px] rounded-xl border border-red-200 text-red-600 font-semibold"
          >
            {t('manageSubscription')}
          </button>
          {message && <p className="text-sm text-gray-600 dark:text-slate-300">{message}</p>}
        </section>

        <section className="bg-white dark:bg-slate-800 rounded-2xl p-5 border border-black/[0.04]">
          <p className="text-[13px] leading-relaxed text-gray-600 dark:text-slate-300">{t('premiumTerms')}</p>
          <p className="text-[13px] mt-3">
            <a href="/terms/" className="text-red-600 font-semibold">{t('terms')}</a>
            {' · '}
            <a href="/privacy/" className="text-red-600 font-semibold">{t('privacy')}</a>
          </p>
          <p className="text-[12px] text-gray-400 mt-3">{PREMIUM_PRICE_LABEL} · {t('premiumPeriod')}</p>
        </section>
      </div>
    </div>
  );
}
