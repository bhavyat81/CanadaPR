'use client';

import { useRouter } from 'next/navigation';
import { Heart } from 'lucide-react';
import { useI18n } from '@/lib/i18n';

export default function SupportThanksPage() {
  const router = useRouter();
  const { t } = useI18n();

  return (
    <div className="min-h-screen bg-[#F4F6F6] dark:bg-slate-900 px-4 pt-10 pb-28 page-fade-in">
      <div className="max-w-md mx-auto text-center space-y-4">
        <button type="button" onClick={() => router.push('/support/')} className="min-h-[44px] text-red-600 font-semibold">← Back</button>
        <div className="mx-auto w-16 h-16 rounded-full bg-red-50 text-red-600 flex items-center justify-center">
          <Heart className="w-8 h-8" />
        </div>
        <h1 className="text-[28px] font-bold text-gray-900 dark:text-slate-100">{t('thankYou')}</h1>
        <p className="text-[15px] text-gray-600 dark:text-slate-300 leading-relaxed">{t('thankYouBody')}</p>
        <button
          onClick={() => router.push('/welcome')}
          className="w-full min-h-[52px] rounded-full bg-red-600 text-white font-semibold"
        >
          {t('home')}
        </button>
      </div>
    </div>
  );
}
