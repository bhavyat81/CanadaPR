'use client';

import { useEffect, useMemo, useRef, useState } from 'react';
import Image from 'next/image';
import { useRouter } from 'next/navigation';
import { useAuth } from '@/components/AuthProvider';
import PageLoader from '@/components/PageLoader';
import { useI18n } from '@/lib/i18n';
import { matchPriaFaq, mergeFaqOverrides, PRIA_FAQ, type PriaFaqItem } from '@/lib/pria/faq';
import { loadPremiumStatus } from '@/lib/premium';
import { supabase } from '@/lib/supabase';
import { navigateBack, parentRoute } from '@/lib/navigation';
import { useKeyboardHeight } from '@/hooks/useKeyboardHeight';

interface ChatTurn {
  role: 'user' | 'pria';
  text: string;
  href?: string;
  officialUrl?: string;
}

export default function PriaPage() {
  const { user, loading } = useAuth();
  const router = useRouter();
  const { t, language } = useI18n();
  const keyboardHeight = useKeyboardHeight();
  const [query, setQuery] = useState('');
  const [turns, setTurns] = useState<ChatTurn[]>([]);
  const [premium, setPremium] = useState(false);
  const [busy, setBusy] = useState(false);
  const [catalog, setCatalog] = useState<PriaFaqItem[]>(PRIA_FAQ);
  const endRef = useRef<HTMLDivElement>(null);
  const inputRef = useRef<HTMLInputElement>(null);

  const scrollToBottom = () => {
    endRef.current?.scrollIntoView({ block: 'end', behavior: 'smooth' });
  };

  useEffect(() => {
    if (!loading && !user) router.push('/login');
  }, [user, loading, router]);

  useEffect(() => {
    loadPremiumStatus().then((status) => setPremium(status.is_premium));
    supabase.from('pria_faq').select('*').then(({ data }) => {
      if (data?.length) setCatalog(mergeFaqOverrides(data));
    });
  }, []);

  useEffect(() => {
    scrollToBottom();
  }, [turns, busy, keyboardHeight]);

  const suggestions = useMemo(() => matchPriaFaq('', language, catalog), [language, catalog]);

  const ask = async (text: string) => {
    const question = text.trim();
    if (!question) return;
    setQuery('');
    setTurns((prev) => [...prev, { role: 'user', text: question }]);
    const faqHits = matchPriaFaq(question, language, catalog);
    const faq = faqHits[0];

    if (premium) {
      setBusy(true);
      try {
        const { data } = await supabase.auth.getSession();
        const token = data.session?.access_token;
        const url = process.env.NEXT_PUBLIC_SUPABASE_URL;
        if (token && url) {
          const response = await fetch(`${url}/functions/v1/pria-chat`, {
            method: 'POST',
            headers: { Authorization: `Bearer ${token}`, 'Content-Type': 'application/json' },
            body: JSON.stringify({ question, language }),
          });
          const payload = await response.json().catch(() => ({}));
          if (payload.answer && !payload.fallback) {
            setTurns((prev) => [...prev, { role: 'pria', text: payload.answer }]);
            return;
          }
        }
      } catch {
        // Fall back to the curated FAQ.
      } finally {
        setBusy(false);
      }
    }

    setTurns((prev) => [...prev, {
      role: 'pria',
      text: faq?.answer[language] ?? t('priaIntro'),
      href: faq?.href,
      officialUrl: faq?.officialUrl,
    }]);
  };

  if (loading || !user) return <PageLoader label={t('loading')} />;

  return (
    <div
      className="flex flex-col bg-[#F4F6F6] dark:bg-slate-900 page-fade-in"
      style={{
        flex: 1,
        minHeight: 0,
        paddingBottom: keyboardHeight,
      }}
    >
      <div className="flex-1 min-h-0 overflow-y-auto px-4 pt-4">
        <div className="max-w-md mx-auto space-y-4 pb-4">
          <button onClick={() => navigateBack(router, parentRoute('/pria/', ''))} className="min-h-[44px] text-red-600 font-semibold">
            {t('back')}
          </button>
          <div className="flex items-center gap-3">
            <Image src="/pria-avatar.svg" alt="PRia" width={56} height={56} className="rounded-full" />
            <div>
              <h1 className="text-[24px] font-bold">PRia</h1>
              <p className="text-[13px] text-gray-500">{premium ? t('priaAi') : t('priaFaqMode')}</p>
            </div>
          </div>
          <p className="text-[13px] text-gray-600 dark:text-slate-300 bg-white dark:bg-slate-800 rounded-2xl p-3">{t('priaDisclaimer')}</p>
          <p className="text-[14px] text-gray-600 dark:text-slate-300">{t('priaIntro')}</p>

          <div className="flex flex-wrap gap-2">
            {suggestions.map((item) => (
              <button
                key={item.id}
                onClick={() => ask(item.question[language])}
                className="min-h-[36px] px-3 rounded-full bg-white dark:bg-slate-800 text-[13px] font-semibold border border-black/[0.04]"
              >
                {item.question[language]}
              </button>
            ))}
          </div>

          <div className="space-y-3">
            {turns.map((turn, index) => (
              <div key={`${turn.role}-${index}`} className={`rounded-2xl p-3 ${turn.role === 'user' ? 'bg-red-600 text-white ml-8' : 'bg-white dark:bg-slate-800 mr-8'}`}>
                <p className="text-[14px] leading-relaxed">{turn.text}</p>
                {turn.href && (
                  <button onClick={() => router.push(turn.href!)} className="mt-2 text-[13px] font-semibold text-red-600">
                    {t('howToUse')}
                  </button>
                )}
                {turn.officialUrl && (
                  <a href={turn.officialUrl} className="mt-2 block text-[13px] font-semibold text-red-600" target="_blank" rel="noreferrer">
                    {t('officialInfo')} · canada.ca
                  </a>
                )}
              </div>
            ))}
            {busy && <p className="text-sm text-gray-500">{t('loading')}</p>}
            <div ref={endRef} />
          </div>
          <p className="text-[12px] text-gray-400">{t('priaDisclaimer')}</p>
        </div>
      </div>

      <form
        onSubmit={(event) => {
          event.preventDefault();
          ask(query);
        }}
        className="flex gap-2 px-4 py-3 bg-white dark:bg-slate-800 border-t border-gray-200 dark:border-slate-700"
      >
        <input
          ref={inputRef}
          value={query}
          onChange={(event) => setQuery(event.target.value)}
          onFocus={() => {
            scrollToBottom();
            inputRef.current?.scrollIntoView({ block: 'nearest' });
          }}
          placeholder={t('priaPlaceholder')}
          className="flex-1 min-h-[48px] rounded-full border border-gray-300 dark:border-slate-600 px-4 bg-white dark:bg-slate-800"
        />
        <button type="submit" className="min-h-[48px] px-4 rounded-full bg-red-600 text-white font-semibold">
          {t('send')}
        </button>
      </form>
    </div>
  );
}
