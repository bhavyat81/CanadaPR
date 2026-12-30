'use client';

import { useEffect, useRef, useState } from 'react';
import { useRouter, useSearchParams } from 'next/navigation';
import { supabase } from '@/lib/supabase';
import { useAuth } from '@/components/AuthProvider';
import { useLanguage } from '@/components/LanguageProvider';
import { usePremium } from '@/components/PremiumProvider';
import PageLoader from '@/components/PageLoader';
import PremiumBadge from '@/components/PremiumBadge';
import ReportModal from '@/components/ReportModal';
import { assignGiftOnServer, purchaseGift } from '@/lib/iap';
import { otherUserId, requestPremium, sendDmMessage, type DmMessage, type DmThread } from '@/lib/dms';
import { fetchPremiumUserIds, isDailyLimitError } from '@/lib/premium';

export default function ThreadClient() {
  const params = useSearchParams();
  const threadId = params.get('id') || '';
  const { user, loading } = useAuth();
  const { t } = useLanguage();
  const premium = usePremium();
  const router = useRouter();
  const [thread, setThread] = useState<DmThread | null>(null);
  const [messages, setMessages] = useState<DmMessage[]>([]);
  const [otherName, setOtherName] = useState('Member');
  const [otherPremium, setOtherPremium] = useState(false);
  const [draft, setDraft] = useState('');
  const [error, setError] = useState('');
  const [reportOpen, setReportOpen] = useState(false);
  const [giftBusy, setGiftBusy] = useState(false);
  const endRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (!loading && !user) router.push('/login');
  }, [user, loading, router]);

  useEffect(() => {
    if (!user || !threadId) return;
    let cancelled = false;
    const load = async () => {
      const { data } = await supabase.from('dm_threads').select('*').eq('id', threadId).maybeSingle();
      if (!data || cancelled) return;
      const row = data as DmThread;
      setThread(row);
      const other = otherUserId(row, user.id);
      const [{ data: profile }, premiumIds, { data: msgs }] = await Promise.all([
        supabase.from('profiles').select('display_name').eq('id', other).maybeSingle(),
        fetchPremiumUserIds([other]),
        supabase.from('dm_messages').select('*').eq('thread_id', threadId).order('created_at', { ascending: true }),
      ]);
      if (cancelled) return;
      setOtherName(profile?.display_name ?? 'Member');
      setOtherPremium(premiumIds.has(other));
      setMessages((msgs ?? []) as DmMessage[]);
    };
    load();

    const channel = supabase
      .channel(`dm:${threadId}`)
      .on('postgres_changes', { event: 'INSERT', schema: 'public', table: 'dm_messages', filter: `thread_id=eq.${threadId}` }, (payload) => {
        const next = payload.new as DmMessage;
        setMessages((prev) => (prev.some((m) => m.id === next.id) ? prev : [...prev, next]));
      })
      .subscribe();

    return () => {
      cancelled = true;
      supabase.removeChannel(channel);
    };
  }, [user, threadId]);

  useEffect(() => {
    endRef.current?.scrollIntoView({ behavior: 'smooth' });
  }, [messages.length]);

  if (loading || !user || !thread) return <PageLoader label={t('loading')} />;

  const other = otherUserId(thread, user.id);

  const send = async () => {
    const content = draft.trim();
    if (!content) return;
    setError('');
    const { error: sendError } = await sendDmMessage(thread.id, user.id, content);
    if (sendError) {
      setError(isDailyLimitError(sendError) ? t('dailyHit') : sendError.message);
      return;
    }
    setDraft('');
    premium.refresh();
  };

  const handleRequest = async () => {
    await requestPremium(user.id, other, thread.id);
    await sendDmMessage(thread.id, user.id, t('requestPremium'));
  };

  const handleGift = async () => {
    setGiftBusy(true);
    setError('');
    const purchase = await purchaseGift();
    if (!purchase.ok || !purchase.transactionId) {
      setError(purchase.message || 'Could not buy gift.');
      setGiftBusy(false);
      return;
    }
    const assigned = await assignGiftOnServer(other, purchase.transactionId);
    setGiftBusy(false);
    if (!assigned.ok) setError(assigned.message || 'Could not assign gift.');
    else setError(t('giftPremium'));
  };

  const handleBlock = async () => {
    await supabase.from('blocks').insert({ blocker_id: user.id, blocked_id: other });
    await supabase.from('reports').insert({
      reporter_id: user.id,
      reported_user_id: other,
      reason: 'User blocked',
      status: 'pending',
    });
    router.push('/messages/');
  };

  return (
    <div className="min-h-screen bg-[#F4F6F6] dark:bg-slate-900 flex flex-col">
      <div className="px-4 pt-3 pb-2 flex items-center gap-2">
        <button onClick={() => router.push('/messages/')} className="min-h-[44px] text-red-600 font-semibold">{t('back')}</button>
        <h1 className="text-lg font-bold truncate flex items-center">
          {otherName}
          {otherPremium && <PremiumBadge compact />}
        </h1>
      </div>
      <div className="px-4 flex gap-2 pb-2">
        {!premium.isPremium && otherPremium && (
          <button onClick={handleRequest} className="text-sm font-semibold text-red-600">{t('requestPremium')}</button>
        )}
        {premium.isPremium && !otherPremium && (
          <button onClick={handleGift} disabled={giftBusy} className="text-sm font-semibold text-red-600">{t('giftPremium')}</button>
        )}
        <button onClick={() => setReportOpen(true)} className="text-sm font-semibold text-gray-600">{t('reportUser')}</button>
        <button onClick={handleBlock} className="text-sm font-semibold text-gray-600">{t('blockUser')}</button>
      </div>
      <div className="flex-1 overflow-y-auto px-4 space-y-2 pb-4">
        {messages.map((msg) => (
          <div key={msg.id} className={`max-w-[80%] rounded-2xl px-3 py-2 ${msg.sender_id === user.id ? 'ml-auto bg-red-600 text-white' : 'bg-white dark:bg-slate-800'}`}>
            <p className="text-[15px] whitespace-pre-wrap">{msg.content}</p>
          </div>
        ))}
        <div ref={endRef} />
      </div>
      {error && <p className="px-4 text-sm text-red-600">{error}</p>}
      {!premium.isPremium && premium.dailyUsed >= 80 && (
        <p className="px-4 text-xs text-gray-500">{t('dailyRemaining', { count: Math.max(0, premium.dailyLimit - premium.dailyUsed) })}</p>
      )}
      <form
        className="p-3 flex gap-2"
        onSubmit={(e) => {
          e.preventDefault();
          send();
        }}
      >
        <input
          value={draft}
          onChange={(e) => setDraft(e.target.value)}
          className="flex-1 min-h-[44px] rounded-xl border border-gray-200 dark:border-slate-700 px-3 bg-white dark:bg-slate-800"
        />
        <button className="min-h-[44px] px-4 rounded-xl bg-red-600 text-white font-semibold">{t('send')}</button>
      </form>
      {reportOpen && (
        <ReportModal
          reporterId={user.id}
          reportedUserId={other}
          messageId={thread.id}
          messageContent={messages.at(-1)?.content ?? ''}
          groupMonth={`dm:${thread.id}`}
          onClose={() => setReportOpen(false)}
        />
      )}
    </div>
  );
}
