'use client';

import { useEffect, useState } from 'react';
import { useRouter } from 'next/navigation';
import { supabase } from '@/lib/supabase';
import { useAuth } from '@/components/AuthProvider';
import { useLanguage } from '@/components/LanguageProvider';
import { usePremium } from '@/components/PremiumProvider';
import PageLoader from '@/components/PageLoader';
import PremiumBadge from '@/components/PremiumBadge';
import UserAvatar from '@/components/UserAvatar';
import { otherUserId, type DmThread } from '@/lib/dms';
import { fetchPremiumUserIds } from '@/lib/premium';

interface ThreadRow extends DmThread {
  otherName: string;
  otherAvatar: string | null;
  otherPremium: boolean;
  preview: string;
}

export default function MessagesPage() {
  const { user, loading } = useAuth();
  const { t } = useLanguage();
  const premium = usePremium();
  const router = useRouter();
  const [rows, setRows] = useState<ThreadRow[]>([]);
  const [ready, setReady] = useState(false);

  useEffect(() => {
    if (!loading && !user) router.push('/login');
  }, [user, loading, router]);

  useEffect(() => {
    if (!user) return;
    const load = async () => {
      const { data } = await supabase
        .from('dm_threads')
        .select('*')
        .or(`user_a.eq.${user.id},user_b.eq.${user.id}`)
        .order('last_message_at', { ascending: false });
      const threads = (data ?? []) as DmThread[];
      const otherIds = threads.map((thread) => otherUserId(thread, user.id));
      const [{ data: profiles }, premiumIds] = await Promise.all([
        otherIds.length
          ? supabase.from('profiles').select('id, display_name, avatar').in('id', otherIds)
          : Promise.resolve({ data: [] as Array<{ id: string; display_name: string; avatar: string | null }> }),
        fetchPremiumUserIds(otherIds),
      ]);
      const profileMap = new Map((profiles ?? []).map((p) => [p.id, p]));
      const previews: Record<string, string> = {};
      if (threads.length) {
        const { data: msgs } = await supabase
          .from('dm_messages')
          .select('thread_id, content, created_at')
          .in('thread_id', threads.map((thread) => thread.id))
          .order('created_at', { ascending: false });
        for (const msg of msgs ?? []) {
          if (!previews[msg.thread_id]) previews[msg.thread_id] = msg.content;
        }
      }
      setRows(
        threads.map((thread) => {
          const other = otherUserId(thread, user.id);
          const profile = profileMap.get(other);
          return {
            ...thread,
            otherName: profile?.display_name ?? 'Member',
            otherAvatar: profile?.avatar ?? null,
            otherPremium: premiumIds.has(other),
            preview: previews[thread.id] ?? '',
          };
        })
      );
      setReady(true);
    };
    load();
  }, [user]);

  if (loading || !user || !ready) return <PageLoader label={t('loading')} />;

  return (
    <div className="min-h-screen bg-[#F4F6F6] dark:bg-slate-900 px-4 pt-4 pb-28 page-fade-in">
      <div className="max-w-md mx-auto space-y-4">
        <h1 className="text-[28px] font-bold tracking-tight">{t('messages')}</h1>
        {!premium.isPremium && (
          <p className="text-sm text-gray-600 dark:text-slate-300 bg-white dark:bg-slate-800 rounded-2xl p-4 border border-black/[0.04]">
            {t('dmPremiumOnly')}
          </p>
        )}
        <div className="bg-white dark:bg-slate-800 rounded-2xl overflow-hidden border border-black/[0.04]">
          {rows.length === 0 ? (
            <p className="px-4 py-6 text-sm text-gray-500">{t('dmPremiumOnly')}</p>
          ) : (
            rows.map((row, index) => (
              <button
                key={row.id}
                onClick={() => router.push(`/messages/thread/?id=${row.id}`)}
                className={`w-full text-left px-4 py-3 min-h-[68px] flex items-center gap-3 ${index ? 'border-t border-gray-100 dark:border-slate-700' : ''}`}
              >
                <UserAvatar avatar={row.otherAvatar} userId={otherUserId(row, user.id)} size={40} />
                <span className="min-w-0 flex-1">
                  <span className="flex items-center">
                    <span className="font-semibold truncate">{row.otherName}</span>
                    {row.otherPremium && <PremiumBadge compact />}
                  </span>
                  <span className="block text-sm text-gray-500 truncate">{row.preview}</span>
                </span>
              </button>
            ))
          )}
        </div>
      </div>
    </div>
  );
}
