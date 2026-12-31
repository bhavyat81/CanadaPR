'use client';

import { useEffect, useState } from 'react';
import { useRouter } from 'next/navigation';
import { Heart } from 'lucide-react';
import { useAuth } from '@/components/AuthProvider';
import PageLoader from '@/components/PageLoader';
import { useI18n } from '@/lib/i18n';
import { configurePurchases, friendlyPurchaseError, purchaseProduct } from '@/lib/purchases';
import { SUPPORTER_PRODUCT_ID, TIP_PRODUCTS } from '@/lib/appVersion';
import { navigateBack, parentRoute } from '@/lib/navigation';

export default function SupportPage() {
  const { user, loading } = useAuth();
  const router = useRouter();
  const { t } = useI18n();
  const [busy, setBusy] = useState<string | null>(null);
  const [error, setError] = useState('');

  useEffect(() => {
    if (!loading && !user) router.push('/login');
  }, [user, loading, router]);

  useEffect(() => {
    if (user) configurePurchases(user.id).catch(() => undefined);
  }, [user]);

  const buy = async (productId: string) => {
    setBusy(productId);
    setError('');
    try {
      await purchaseProduct(productId);
      router.push('/support/thanks');
    } catch (err) {
      const friendly = friendlyPurchaseError(err);
      if (friendly) setError(friendly);
    } finally {
      setBusy(null);
    }
  };

  if (loading || !user) return <PageLoader label={t('loading')} />;

  return (
    <div className="min-h-screen bg-[#F4F6F6] dark:bg-slate-900 px-4 pt-4 pb-28 page-fade-in">
      <div className="max-w-md mx-auto space-y-4">
        <button onClick={() => navigateBack(router, parentRoute('/support/', ''))} className="min-h-[44px] text-red-600 font-semibold">
          {t('back')}
        </button>
        <section className="rounded-2xl bg-[#B3121C] text-white p-5">
          <Heart className="w-8 h-8" />
          <h1 className="text-[28px] font-bold mt-3">{t('support')}</h1>
          <p className="text-[16px] font-semibold mt-2">{t('supportTitle')}</p>
          <p className="text-[14px] text-white/80 mt-2 leading-relaxed">{t('supportBody')}</p>
        </section>

        <section className="bg-white dark:bg-slate-800 rounded-2xl p-4 space-y-2">
          <h2 className="font-semibold">{t('oneTimeTip')}</h2>
          <div className="grid grid-cols-2 gap-2">
            {TIP_PRODUCTS.map((tip) => (
              <button
                key={tip.id}
                disabled={!!busy}
                onClick={() => buy(tip.id)}
                className="min-h-[52px] rounded-xl bg-red-50 text-red-700 font-semibold disabled:opacity-50"
              >
                {busy === tip.id ? '…' : tip.label}
              </button>
            ))}
          </div>
        </section>

        <button
          disabled={!!busy}
          onClick={() => buy(SUPPORTER_PRODUCT_ID)}
          className="w-full min-h-[52px] rounded-full bg-red-600 text-white font-semibold disabled:opacity-50"
        >
          {t('monthlySupporter')}
        </button>
        <p className="text-[12px] text-gray-500 leading-relaxed">
          Tips and monthly supporter purchases are voluntary. They do not unlock Premium, extra messages, or any other feature.
        </p>
        {error && <p className="text-sm text-red-600">{error}</p>}
      </div>
    </div>
  );
}
