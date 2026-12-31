'use client';

import { useEffect, useRef, useState } from 'react';
import { useRouter, useSearchParams } from 'next/navigation';
import { supabase } from '@/lib/supabase';
import { useAuth } from '@/components/AuthProvider';
import PageLoader from '@/components/PageLoader';
import UserProfileModal from '@/components/UserProfileModal';
import ReportModal from '@/components/ReportModal';
import MessageLimitBanner from '@/components/MessageLimitBanner';
import PremiumBadge from '@/components/PremiumBadge';
import { useI18n } from '@/lib/i18n';
import { isDailyLimitError, loadPremiumStatus, loadPublicBadges, type PremiumStatus } from '@/lib/premium';
import { assignGift, configurePurchases, friendlyPurchaseError, purchaseProduct } from '@/lib/purchases';
import { GIFT_PRODUCT_ID } from '@/lib/appVersion';
import { useKeyboardHeight } from '@/hooks/useKeyboardHeight';

interface DmMessage {
  id: string;
  sender_id: string;
  content: string;
  created_at: string;
}

export default function DmClient() {
  const { user, loading } = useAuth();
  const router = useRouter();
  const params = useSearchParams();
  const threadId = params.get('thread');
  const { t } = useI18n();
  const [otherId, setOtherId] = useState<string | null>(null);
  const [otherName, setOtherName] = useState('Member');
  const [otherPremium, setOtherPremium] = useState(false);
  const [messages, setMessages] = useState<DmMessage[]>([]);
  const [text, setText] = useState('');
  const [status, setStatus] = useState<PremiumStatus | null>(null);
  const [error, setError] = useState('');
  const [profileOpen, setProfileOpen] = useState(false);
  const [reportOpen, setReportOpen] = useState(false);
  const [reportMessage, setReportMessage] = useState<DmMessage | null>(null);
  const [ready, setReady] = useState(false);
  const [giftBusy, setGiftBusy] = useState(false);
  const keyboardHeight = useKeyboardHeight();
  const endRef = useRef<HTMLDivElement>(null);
  const inputRef = useRef<HTMLInputElement>(null);

  const scrollToBottom = () => {
    endRef.current?.scrollIntoView({ block: 'end' });
  };

  useEffect(() => {
    if (!loading && !user) router.push('/login');
  }, [user, loading, router]);

  useEffect(() => {
    if (!user || !threadId) return;
    configurePurchases(user.id).catch(() => undefined);
    const load = async () => {
      const { data: thread } = await supabase
        .from('dm_threads')
        .select('id, user_low, user_high')
        .eq('id', threadId)
        .maybeSingle();
      if (!thread) {
        setError('This conversation is not available.');
        setReady(true);
        return;
      }
      const nextOther = thread.user_low === user.id ? thread.user_high : thread.user_low;
      setOtherId(nextOther);
      const [{ data: profile }, badges, premium, { data: rows }] = await Promise.all([
        supabase.from('profiles').select('display_name').eq('id', nextOther).maybeSingle(),
        loadPublicBadges([nextOther]),
        loadPremiumStatus(),
        supabase.from('dm_messages').select('id, sender_id, content, created_at').eq('thread_id', threadId).order('created_at'),
      ]);
      setOtherName(profile?.display_name ?? 'Member');
      setOtherPremium(!!badges[nextOther]?.is_premium);
      setStatus(premium);
      setMessages((rows as DmMessage[]) ?? []);
      setReady(true);
    };
    load();

    const channel = supabase
      .channel(`dm-${threadId}`)
      .on('postgres_changes', { event: 'INSERT', schema: 'public', table: 'dm_messages', filter: `thread_id=eq.${threadId}` }, (payload) => {
        const row = payload.new as DmMessage;
        setMessages((prev) => (prev.some((item) => item.id === row.id) ? prev : [...prev, row]));
      })
      .subscribe();

    return () => {
      supabase.removeChannel(channel);
    };
  }, [user, threadId]);

  useEffect(() => {
    if (ready) scrollToBottom();
  }, [messages, ready, keyboardHeight]);

  const send = async () => {
    if (!threadId || !text.trim()) return;
    setError('');
    const { error: sendError } = await supabase.rpc('send_dm_message', {
      p_thread_id: threadId,
      p_content: text.trim(),
    });
    if (sendError) {
      setError(isDailyLimitError(sendError) ? t('dailyLimit') : sendError.message);
      return;
    }
    setText('');
    setStatus(await loadPremiumStatus());
    scrollToBottom();
  };

  const requestPremium = async () => {
    if (!threadId) return;
    const { error: requestError } = await supabase.rpc('request_premium_gift', { p_thread_id: threadId });
    if (requestError) setError(requestError.message);
  };

  const giftPremium = async () => {
    if (!otherId || giftBusy) return;
    setError('');
    setGiftBusy(true);
    try {
      const { transactionId } = await purchaseProduct(GIFT_PRODUCT_ID);
      if (!transactionId) throw new Error('The gift purchase did not return a transaction.');
      await assignGift(otherId, transactionId);
      setError('Gift sent. Any refund goes to you, the buyer.');
    } catch (err) {
      const message = friendlyPurchaseError(err);
      if (message) setError(message);
    } finally {
      setGiftBusy(false);
    }
  };

  if (loading || !user || !ready) return <PageLoader label={t('loading')} />;
  if (!threadId) {
    router.push('/messages');
    return null;
  }

  return (
    <div
      className="bg-[#F4F6F6] dark:bg-slate-900 flex flex-col"
      style={{ flex: 1, minHeight: 0, paddingBottom: keyboardHeight }}
    >
      <div className="px-4 py-3 bg-white dark:bg-slate-800 border-b border-black/[0.04] flex items-center gap-3">
        <button onClick={() => router.push('/messages')} className="text-red-600 font-semibold min-h-[44px]">{t('back')}</button>
        <button onClick={() => setProfileOpen(true)} className="min-w-0 flex-1 font-semibold flex items-center gap-2">
          <span className="truncate">{otherName}</span>
          {otherPremium && <PremiumBadge compact />}
        </button>
      </div>
      <div className="flex-1 overflow-y-auto px-4 py-4 space-y-2">
        {messages.map((message) => (
          <button
            key={message.id}
            onContextMenu={(event) => {
              event.preventDefault();
              if (message.sender_id !== user.id) setReportMessage(message);
            }}
            onDoubleClick={() => {
              if (message.sender_id !== user.id) setReportMessage(message);
            }}
            className={`max-w-[80%] rounded-2xl px-3 py-2 text-[14px] text-left ${
              message.sender_id === user.id ? 'ml-auto bg-red-600 text-white' : 'bg-white dark:bg-slate-800'
            }`}
          >
            {message.content}
            {message.sender_id !== user.id && (
              <span
                className="block mt-1 text-[11px] font-semibold text-red-600"
                onClick={(event) => {
                  event.stopPropagation();
                  setReportMessage(message);
                }}
              >
                Report message
              </span>
            )}
          </button>
        ))}
        <div ref={endRef} />
      </div>
      <MessageLimitBanner status={status} />
      {error && <p className="px-4 py-2 text-sm text-red-600">{error}</p>}
      <div className="px-4 py-2 flex gap-2">
        {status && !status.is_premium && otherPremium && (
          <button onClick={requestPremium} className="min-h-[40px] px-3 rounded-full bg-red-50 text-red-700 text-[13px] font-semibold">
            {t('requestPremium')}
          </button>
        )}
        {status?.is_premium && otherId && (
          <button
            onClick={giftPremium}
            disabled={giftBusy}
            className="min-h-[40px] px-3 rounded-full bg-red-50 text-red-700 text-[13px] font-semibold disabled:opacity-50"
          >
            {giftBusy ? '…' : t('giftPremium')}
          </button>
        )}
        {otherId && (
          <button onClick={() => setReportOpen(true)} className="min-h-[40px] px-3 rounded-full bg-gray-100 text-[13px] font-semibold">
            {t('reportUser')}
          </button>
        )}
      </div>
      <form
        onSubmit={(event) => {
          event.preventDefault();
          send();
        }}
        className="flex gap-2 p-3 bg-white dark:bg-slate-800 border-t border-gray-200 dark:border-slate-700"
      >
        <input
          ref={inputRef}
          value={text}
          onChange={(event) => setText(event.target.value)}
          onFocus={() => {
            scrollToBottom();
            inputRef.current?.scrollIntoView({ block: 'nearest' });
          }}
          placeholder={t('typeMessage')}
          className="flex-1 min-h-[44px] rounded-full border border-gray-300 dark:border-slate-600 px-4 bg-white dark:bg-slate-700"
        />
        <button type="submit" className="min-h-[44px] px-4 rounded-full bg-red-600 text-white font-semibold">{t('send')}</button>
      </form>

      {otherId && (
        <UserProfileModal
          userId={otherId}
          isOpen={profileOpen}
          onClose={() => setProfileOpen(false)}
          currentUserId={user.id}
        />
      )}
      {reportOpen && otherId && (
        <ReportModal
          reporterId={user.id}
          reportedUserId={otherId}
          messageId=""
          messageContent="Direct message report"
          groupMonth="dm"
          reportType="user"
          onClose={() => setReportOpen(false)}
        />
      )}
      {reportMessage && otherId && (
        <ReportModal
          reporterId={user.id}
          reportedUserId={reportMessage.sender_id}
          messageId={reportMessage.id}
          messageContent={reportMessage.content}
          groupMonth="dm"
          reportType="message"
          onClose={() => setReportMessage(null)}
        />
      )}
    </div>
  );
}
