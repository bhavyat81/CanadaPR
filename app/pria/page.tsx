'use client';

import { useEffect, useState } from 'react';
import { useRouter } from 'next/navigation';
import { useAuth } from '@/components/AuthProvider';
import { useLanguage } from '@/components/LanguageProvider';
import { usePremium } from '@/components/PremiumProvider';
import PageLoader from '@/components/PageLoader';
import { answerFromKnowledge, faqContextForAi, type PriaReply } from '@/lib/pria/answer';
import { supabase } from '@/lib/supabase';
import { PRIA_DISCLAIMER } from '@/lib/disclaimer';

interface ChatTurn {
  role: 'user' | 'pria';
  text: string;
  reply?: PriaReply;
}

export default function PriaPage() {
  const { user, loading } = useAuth();
  const { t, lang } = useLanguage();
  const premium = usePremium();
  const router = useRouter();
  const [draft, setDraft] = useState('');
  const [turns, setTurns] = useState<ChatTurn[]>([]);
  const [busy, setBusy] = useState(false);

  useEffect(() => {
    if (!loading && !user) router.push('/login');
  }, [user, loading, router]);

  if (loading || !user) return <PageLoader label={t('loading')} />;

  const ask = async () => {
    const question = draft.trim();
    if (!question) return;
    setDraft('');
    setTurns((prev) => [...prev, { role: 'user', text: question }]);
    const offline = answerFromKnowledge(question, lang);
    setBusy(true);

    if (premium.isPremium) {
      const { data } = await supabase.auth.getSession();
      const token = data.session?.access_token;
      const url = process.env.NEXT_PUBLIC_SUPABASE_URL;
      if (token && url) {
        const response = await fetch(`${url}/functions/v1/pria-chat`, {
          method: 'POST',
          headers: { Authorization: `Bearer ${token}`, 'Content-Type': 'application/json' },
          body: JSON.stringify({ question, language: lang, faq_context: faqContextForAi(lang) }),
        }).catch(() => null);
        const payload = response ? await response.json().catch(() => null) : null;
        if (payload && !payload.fallback && payload.answer) {
          setTurns((prev) => [...prev, { role: 'pria', text: payload.answer, reply: { ...offline, text: payload.answer } }]);
          setBusy(false);
          return;
        }
      }
    }

    setTurns((prev) => [...prev, { role: 'pria', text: offline.text, reply: offline }]);
    setBusy(false);
  };

  return (
    <div className="min-h-screen bg-[#F4F6F6] dark:bg-slate-900 px-4 pt-4 pb-28 page-fade-in flex flex-col">
      <div className="max-w-md mx-auto w-full flex-1 flex flex-col">
        <button onClick={() => router.push('/welcome/')} className="min-h-[44px] text-red-600 font-semibold self-start">{t('back')}</button>
        <div className="flex items-center gap-3 mb-3">
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img src="/pria-avatar.jpg" alt="PRia" className="w-14 h-14 rounded-full" />
          <div>
            <h1 className="text-[24px] font-bold">PRia</h1>
            <p className="text-sm text-gray-500">{premium.isPremium ? t('priaAi') : t('priaOffline')}</p>
          </div>
        </div>
        <p className="text-[13px] text-gray-600 dark:text-slate-300 bg-white dark:bg-slate-800 rounded-2xl p-3 border border-black/[0.04] mb-3">
          {PRIA_DISCLAIMER}
        </p>
        <div className="flex-1 space-y-3 overflow-y-auto">
          {turns.length === 0 && <p className="text-sm text-gray-600">{t('priaIntro')}</p>}
          {turns.map((turn, index) => (
            <div key={index} className={`rounded-2xl px-3 py-2 ${turn.role === 'user' ? 'ml-8 bg-red-600 text-white' : 'mr-8 bg-white dark:bg-slate-800'}`}>
              <p className="text-[15px] whitespace-pre-wrap">{turn.text}</p>
              {turn.reply?.links?.map((link) => (
                <a key={link.href} href={link.href} target="_blank" rel="noreferrer" className="block text-sm text-red-600 mt-1">
                  {t('officialInfo')}: {link.label}
                </a>
              ))}
              {turn.reply?.route && (
                <button onClick={() => router.push(turn.reply!.route!)} className="mt-2 text-sm font-semibold text-red-600">
                  {t('openScreen')}
                </button>
              )}
              {turn.role === 'pria' && <p className="text-[11px] text-gray-400 mt-2">{PRIA_DISCLAIMER}</p>}
            </div>
          ))}
          {busy && <p className="text-sm text-gray-400">{t('loading')}</p>}
        </div>
        <form
          className="mt-3 flex gap-2"
          onSubmit={(e) => {
            e.preventDefault();
            ask();
          }}
        >
          <input
            value={draft}
            onChange={(e) => setDraft(e.target.value)}
            placeholder={t('priaPlaceholder')}
            className="flex-1 min-h-[44px] rounded-xl border border-gray-200 dark:border-slate-700 px-3 bg-white dark:bg-slate-800"
          />
          <button className="min-h-[44px] px-4 rounded-xl bg-red-600 text-white font-semibold">{t('send')}</button>
        </form>
      </div>
    </div>
  );
}
