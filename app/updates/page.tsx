'use client';

import { useEffect, useState } from 'react';
import { useRouter } from 'next/navigation';
import { supabase } from '@/lib/supabase';
import { useAuth } from '@/components/AuthProvider';
import PageLoader from '@/components/PageLoader';

interface NotificationRow {
  id: string;
  group_key: string | null;
  title: string;
  body: string | null;
  created_at: string;
}

export default function UpdatesPage() {
  const { user, loading: authLoading } = useAuth();
  const router = useRouter();
  const [notes, setNotes] = useState<NotificationRow[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    if (!authLoading && !user) router.push('/login');
  }, [user, authLoading, router]);

  useEffect(() => {
    if (!user) return;
    supabase
      .from('user_notifications')
      .select('id, group_key, title, body, created_at')
      .eq('user_id', user.id)
      .order('created_at', { ascending: false })
      .limit(40)
      .then(({ data }) => {
        setNotes((data as NotificationRow[]) ?? []);
        setLoading(false);
      });
  }, [user]);

  const openGroup = (groupKey: string | null) => {
    if (!groupKey) return;
    const colon = groupKey.indexOf(':');
    if (colon === -1) {
      router.push('/groups');
      return;
    }
    router.push(`/chat?category=${encodeURIComponent(groupKey.slice(0, colon))}&month=${encodeURIComponent(groupKey.slice(colon + 1))}`);
  };

  if (authLoading || loading) return <PageLoader label="Loading updates…" />;

  return (
    <div className="min-h-screen bg-[#F4F6F6] dark:bg-slate-900 px-4 pt-4 pb-28 page-fade-in">
      <div className="max-w-md mx-auto">
        <h1 className="text-[28px] leading-tight font-bold tracking-tight text-gray-900 dark:text-slate-100 mb-4">Updates</h1>
        {notes.length === 0 ? (
          <div className="bg-white dark:bg-slate-800 rounded-2xl p-5 shadow-sm">
            <p className="text-[15px] text-gray-500 dark:text-slate-400">No updates yet. Turn on notifications in Settings to collect group activity here.</p>
          </div>
        ) : (
          <div className="bg-white dark:bg-slate-800 rounded-2xl overflow-hidden shadow-sm divide-y divide-gray-100 dark:divide-slate-700">
            {notes.map((note) => (
              <button
                key={note.id}
                onClick={() => openGroup(note.group_key)}
                className="w-full text-left px-4 py-3 min-h-[56px]"
              >
                <p className="text-[15px] font-semibold text-gray-900 dark:text-slate-100">{note.title}</p>
                {note.body && <p className="text-[13px] text-gray-500 dark:text-slate-400 mt-0.5">{note.body}</p>}
              </button>
            ))}
          </div>
        )}
      </div>
    </div>
  );
}
