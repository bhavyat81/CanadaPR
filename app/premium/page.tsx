'use client';

import { useEffect, useState } from 'react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { useAuth } from '@/components/AuthProvider';
import PageLoader from '@/components/PageLoader';
import { useI18n } from '@/lib/i18n';
import { loadPremiumStatus, type PremiumStatus } from '@/lib/premium';
import { configurePurchases, friendlyPurchaseError, openSubscriptionManagement, purchaseProduct, restorePurchases } from '@/lib/purchases';
import {
  PREMIUM_PERIOD_LABEL,
  PREMIUM_PRICE_LABEL,
  PREMIUM_PRODUCT_ID,
} from '@/lib/appVersion';
import { navigateBack, parentRoute } from '@/lib/navigation';

export default function PremiumPage() {
  const { user, loading } = useAuth();
  const router = useRouter();
  const { t } = useI18n();
  const [status, setStatus] = useState<PremiumStatus | null>(null);
  const [busy, setBusy] = useState(false);
  const [message, setMessage] = useState('');

  useEffect(() => {
    if (!loading && !user) router.push('/login');
  }, [user, loading, router]);

  useEffect(() => {
    if (!user) return;
    configurePurchases(user.id).catch(() => undefined);
    loadPremiumStatus().then(setStatus);
  }, [user]);

  const run = async (action: () => Promise<void>) => {
    setBusy(true);
    setMessage('');
    try {
      await action();
      setStatus(await loadPremiumStatus());
    } catch (err) {
      const friendly = friendlyPurchaseError(err);
      if (friendly) setMessage(friendly);
    } finally {
      setBusy(false);
    }
  };

  if (loading || !user) return <PageLoader label={t('loading')} />;

  return (
    <div className="min-h-screen bg-[#F4F6F6] dark:bg-slate-900 px-4 pt-4 pb-28 page-fade-in">
      <div className="max-w-md mx-auto space-y-4">
        <button onClick={() => navigateBack(router, parentRoute('/premium/', ''))} className="min-h-[44px] text-red-600 font-semibold">
          {t('back')}
        </button>
        <section className="rounded-2xl bg-[#B3121C] text-white p-5 shadow-sm">
          <p className="text-[11px] font-semibold tracking-[0.14em] text-white/70">CANADA CHAT</p>
          <h1 className="text-[28px] font-bold mt-2">{t('premiumTitle')}</h1>
          <p className="text-[18px] font-semibold mt-2">{PREMIUM_PRICE_LABEL} / {PREMIUM_PERIOD_LABEL}</p>
          <p className="text-[14px] text-white/80 mt-2">{t('premiumBody')}</p>
        </section>

        {status?.is_premium && (
          <p className="text-sm text-green-700 bg-green-50 rounded-xl px-4 py-3">
            Premium is active on this account
            {status.source === 'gift' ? ' as a gift month' : ' on the monthly plan'}
            {status.expires_at ? ` until ${new Date(status.expires_at).toLocaleDateString()}` : ''}.
          </p>
        )}

        <button
          disabled={busy}
          onClick={() => run(async () => { await purchaseProduct(PREMIUM_PRODUCT_ID); })}
          className="w-full min-h-[52px] rounded-full bg-red-600 text-white font-semibold disabled:opacity-50"
        >
          {t('subscribe')} · {t('premiumPrice')}
        </button>
        <button
          disabled={busy}
          onClick={() => run(restorePurchases)}
          className="w-full min-h-[52px] rounded-full bg-white dark:bg-slate-800 font-semibold border border-black/[0.04]"
        >
          {t('restore')}
        </button>
        <button
          onClick={() => openSubscriptionManagement()}
          className="w-full min-h-[52px] rounded-full bg-white dark:bg-slate-800 font-semibold border border-black/[0.04]"
        >
          Manage or cancel subscription
        </button>

        <section className="bg-white dark:bg-slate-800 rounded-2xl p-4 text-[13px] text-gray-600 dark:text-slate-300 leading-relaxed space-y-2">
          <p>{t('autoRenew')}</p>
          <p>
            <Link href="/terms" className="text-red-600 font-semibold">{t('terms')}</Link>
            {' · '}
            <Link href="/privacy" className="text-red-600 font-semibold">{t('privacy')}</Link>
          </p>
        </section>
        {message && <p className="text-sm text-red-600">{message}</p>}
      </div>
    </div>
  );
}
