'use client';

import { useEffect, useState } from 'react';
import { useRouter } from 'next/navigation';
import { supabase } from '@/lib/supabase';
import { useAuth } from '@/components/AuthProvider';
import PageLoader from '@/components/PageLoader';
import UserAvatar from '@/components/UserAvatar';
import PremiumBadge from '@/components/PremiumBadge';
import { useI18n } from '@/lib/i18n';
import { loadPublicBadges } from '@/lib/premium';
import PageBack from '@/components/PageBack';

interface ThreadRow {
  id: string;
  user_low: string;
  user_high: string;
  started_by: string;
  last_message_at: string;
}

export default function MessagesPage() {
  const { user, loading } = useAuth();
  const router = useRouter();
  const { t } = useI18n();
  const [threads, setThreads] = useState<Array<ThreadRow & { otherId: string; name: string; avatar?: string | null; premium?: boolean }>>([]);
  const [ready, setReady] = useState(false);

  useEffect(() => {
    if (!loading && !user) router.push('/login');
  }, [user, loading, router]);

  useEffect(() => {
    if (!user) return;
    const load = async () => {
      const { data } = await supabase
        .from('dm_threads')
        .select('id, user_low, user_high, started_by, last_message_at')
        .or(`user_low.eq.${user.id},user_high.eq.${user.id}`)
        .order('last_message_at', { ascending: false });
      const rows = (data as ThreadRow[]) ?? [];
      const otherIds = rows.map((row) => (row.user_low === user.id ? row.user_high : row.user_low));
      const [{ data: profiles }, badges] = await Promise.all([
        otherIds.length
          ? supabase.from('profiles').select('id, display_name, avatar').in('id', otherIds)
          : Promise.resolve({ data: [] as Array<{ id: string; display_name: string; avatar?: string | null }> }),
        loadPublicBadges(otherIds),
      ]);
      const profileMap = new Map((profiles ?? []).map((profile) => [profile.id, profile]));
      setThreads(rows.map((row) => {
        const otherId = row.user_low === user.id ? row.user_high : row.user_low;
        const profile = profileMap.get(otherId);
        return {
          ...row,
          otherId,
          name: profile?.display_name ?? 'Member',
          avatar: profile?.avatar,
          premium: badges[otherId]?.is_premium,
        };
      }));
      setReady(true);
    };
    load();
  }, [user]);

  if (loading || !user || !ready) return <PageLoader label={t('loading')} />;

  return (
    <div className="min-h-screen bg-[#F4F6F6] dark:bg-slate-900 px-4 pt-4 pb-28 page-fade-in">
      <div className="max-w-md mx-auto space-y-4">
        <PageBack href="/welcome/" />
        <h1 className="text-[28px] font-bold">{t('directMessages')}</h1>
        <p className="text-[14px] text-gray-500">Premium members can start a conversation. Anyone can reply, block, or report.</p>
        <div className="bg-white dark:bg-slate-800 rounded-2xl overflow-hidden border border-black/[0.04]">
          {threads.length === 0 ? (
            <p className="px-4 py-5 text-[14px] text-gray-500">No messages yet. Premium members can start a chat from a profile.</p>
          ) : (
            threads.map((thread, index) => (
              <button
                key={thread.id}
                onClick={() => router.push(`/dm/?thread=${thread.id}`)}
                className={`w-full text-left px-4 py-3 min-h-[68px] flex items-center gap-3 ${index > 0 ? 'border-t border-gray-100 dark:border-slate-700' : ''}`}
              >
                <UserAvatar avatar={thread.avatar} userId={thread.otherId} size={40} />
                <span className="min-w-0 flex-1 font-semibold text-gray-900 dark:text-slate-100 truncate">{thread.name}</span>
                {thread.premium && <PremiumBadge compact />}
              </button>
            ))
          )}
        </div>
      </div>
    </div>
  );
}
