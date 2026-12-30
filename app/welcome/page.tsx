'use client';

import { useEffect, useRef, useState } from 'react';
import { useRouter } from 'next/navigation';
import { supabase } from '@/lib/supabase';
import { useAuth } from '@/components/AuthProvider';
import { initPushNotifications } from '@/lib/pushNotifications';
import { getCategoryLabel } from '@/lib/categories';
import { formatMonth } from '@/lib/months';
import { DISCLAIMER_TEXT } from '@/lib/disclaimer';

interface JoinedGroup {
  group_key: string;
  latest?: string;
}

interface NotificationRow {
  id: string;
  group_key: string | null;
  title: string;
  body: string | null;
  created_at: string;
}

function HomeSkeleton() {
  return (
    <div className="min-h-screen bg-[#F2F2F7] dark:bg-slate-900 px-4 pt-4 pb-28">
      <div className="max-w-md mx-auto space-y-4 animate-pulse">
        <div className="h-10 w-48 bg-gray-200 dark:bg-slate-700 rounded-lg" />
        <div className="h-28 bg-white dark:bg-slate-800 rounded-2xl" />
        <div className="h-36 bg-white dark:bg-slate-800 rounded-2xl" />
        <div className="h-28 bg-white dark:bg-slate-800 rounded-2xl" />
      </div>
    </div>
  );
}

export default function WelcomePage() {
  const { user, loading: authLoading, error: authError } = useAuth();
  const router = useRouter();
  const [displayName, setDisplayName] = useState('');
  const [profileError, setProfileError] = useState<string | null>(null);
  const [groups, setGroups] = useState<JoinedGroup[]>([]);
  const [notifications, setNotifications] = useState<NotificationRow[]>([]);
  const [ready, setReady] = useState(false);
  const pushInitRef = useRef(false);

  useEffect(() => {
    if (!authLoading && !authError && !user) {
      router.push('/login');
    }
  }, [user, authLoading, authError, router]);

  useEffect(() => {
    if (!user) return;

    const loadHome = async () => {
      try {
        const { data: profile, error } = await supabase
          .from('profiles')
          .select('display_name')
          .eq('id', user.id)
          .single();

        if (error) {
          if (error.code === 'PGRST116') {
            router.push('/profile');
            return;
          }
          setProfileError('Failed to load profile. Please try again.');
          return;
        }

        if (!profile?.display_name) {
          router.push('/profile');
          return;
        }

        setDisplayName(profile.display_name);

        const [{ data: memberships }, { data: notes }] = await Promise.all([
          supabase.from('group_members').select('group_key').eq('user_id', user.id),
          supabase
            .from('user_notifications')
            .select('id, group_key, title, body, created_at')
            .eq('user_id', user.id)
            .order('created_at', { ascending: false })
            .limit(8),
        ]);

        const joined = (memberships as JoinedGroup[]) ?? [];
        const latestByGroup: Record<string, string> = {};
        ((notes as NotificationRow[]) ?? []).forEach((note) => {
          if (note.group_key && !latestByGroup[note.group_key]) {
            latestByGroup[note.group_key] = note.body || note.title;
          }
        });

        setGroups(joined.map((group) => ({ ...group, latest: latestByGroup[group.group_key] })));
        setNotifications((notes as NotificationRow[]) ?? []);
        setReady(true);

        if (!pushInitRef.current) {
          pushInitRef.current = true;
          initPushNotifications(user.id);
        }
      } catch (err) {
        console.error('Home load failed:', err);
        setProfileError('Failed to load profile. Please try again.');
      }
    };

    loadHome();
  }, [user, router]);

  const openGroup = (groupKey: string) => {
    const colon = groupKey.indexOf(':');
    if (colon === -1) {
      router.push('/groups');
      return;
    }
    router.push(`/chat?category=${encodeURIComponent(groupKey.slice(0, colon))}&month=${encodeURIComponent(groupKey.slice(colon + 1))}`);
  };

  if (authError || profileError) {
    return (
      <div className="min-h-screen bg-[#F2F2F7] dark:bg-slate-900 flex items-center justify-center px-4">
        <div className="text-center max-w-sm">
          <p className="text-red-600 font-semibold mb-2">{authError ? 'Connection Error' : 'Profile Error'}</p>
          <p className="text-gray-500 text-sm mb-4">{authError || profileError}</p>
          <button onClick={() => window.location.reload()} className="min-h-[44px] bg-red-600 text-white px-6 rounded-xl font-semibold">
            Retry
          </button>
        </div>
      </div>
    );
  }

  if (authLoading || !ready || !displayName) {
    return <HomeSkeleton />;
  }

  return (
    <div className="min-h-screen bg-[#F2F2F7] dark:bg-slate-900 px-4 pt-3 pb-28 page-fade-in">
      <div className="w-full max-w-md mx-auto space-y-5">
        <header>
          <p className="text-[13px] font-medium text-gray-500 dark:text-slate-400">Canada Chat</p>
          <h1 className="text-[34px] leading-tight font-bold tracking-tight text-gray-900 dark:text-slate-100">
            Hello, {displayName}
          </h1>
        </header>

        <section className="grid grid-cols-2 gap-3">
          <button
            onClick={() => router.push('/groups')}
            className="min-h-[72px] bg-red-600 text-white rounded-2xl px-4 py-3 text-left shadow-sm"
          >
            <span className="block text-[15px] font-semibold">Join a group</span>
            <span className="block text-[12px] text-red-100 mt-0.5">Browse streams</span>
          </button>
          <button
            onClick={() => router.push('/profile')}
            className="min-h-[72px] bg-white dark:bg-slate-800 text-gray-900 dark:text-slate-100 rounded-2xl px-4 py-3 text-left shadow-sm"
          >
            <span className="block text-[15px] font-semibold">Find my stream</span>
            <span className="block text-[12px] text-gray-500 dark:text-slate-400 mt-0.5">Update profile</span>
          </button>
        </section>

        <section>
          <div className="flex items-center justify-between mb-2 px-1">
            <h2 className="text-[20px] font-semibold text-gray-900 dark:text-slate-100">Your groups</h2>
            <button onClick={() => router.push('/groups')} className="min-h-[44px] text-[15px] text-red-600 font-medium">
              See all
            </button>
          </div>
          <div className="bg-white dark:bg-slate-800 rounded-2xl overflow-hidden shadow-sm">
            {groups.length === 0 ? (
              <div className="px-4 py-5">
                <p className="text-[15px] font-medium text-gray-900 dark:text-slate-100">No groups yet</p>
                <p className="text-[13px] text-gray-500 dark:text-slate-400 mt-1">Join your application month to start sharing updates.</p>
              </div>
            ) : (
              <div className="divide-y divide-gray-100 dark:divide-slate-700">
                {groups.map((group) => {
                  const colon = group.group_key.indexOf(':');
                  const category = colon === -1 ? group.group_key : group.group_key.slice(0, colon);
                  const month = colon === -1 ? '' : group.group_key.slice(colon + 1);
                  return (
                    <button
                      key={group.group_key}
                      onClick={() => openGroup(group.group_key)}
                      className="w-full text-left px-4 py-3 min-h-[64px] flex items-center gap-3"
                    >
                      <div className="w-10 h-10 rounded-full bg-red-50 text-red-600 flex items-center justify-center font-semibold">
                        {getCategoryLabel(category).slice(0, 1)}
                      </div>
                      <div className="min-w-0 flex-1">
                        <p className="text-[15px] font-semibold text-gray-900 dark:text-slate-100 truncate">{getCategoryLabel(category)}</p>
                        <p className="text-[13px] text-gray-500 dark:text-slate-400 truncate">
                          {group.latest || (month ? formatMonth(month) : group.group_key)}
                        </p>
                      </div>
                      <span className="text-gray-300 text-lg">›</span>
                    </button>
                  );
                })}
              </div>
            )}
          </div>
        </section>

        <section>
          <div className="flex items-center justify-between mb-2 px-1">
            <h2 className="text-[20px] font-semibold text-gray-900 dark:text-slate-100">Latest updates</h2>
            <button onClick={() => router.push('/updates')} className="min-h-[44px] text-[15px] text-red-600 font-medium">
              See all
            </button>
          </div>
          <div className="bg-white dark:bg-slate-800 rounded-2xl overflow-hidden shadow-sm">
            {notifications.length === 0 ? (
              <div className="px-4 py-5">
                <p className="text-[15px] font-medium text-gray-900 dark:text-slate-100">No updates yet</p>
                <p className="text-[13px] text-gray-500 dark:text-slate-400 mt-1">Turn on notifications in Settings to collect group activity.</p>
              </div>
            ) : (
              <div className="divide-y divide-gray-100 dark:divide-slate-700">
                {notifications.slice(0, 4).map((note) => (
                  <button
                    key={note.id}
                    onClick={() => note.group_key && openGroup(note.group_key)}
                    className="w-full text-left px-4 py-3 min-h-[56px]"
                  >
                    <p className="text-[15px] font-semibold text-gray-900 dark:text-slate-100">{note.title}</p>
                    {note.body && <p className="text-[13px] text-gray-500 dark:text-slate-400 mt-0.5 truncate">{note.body}</p>}
                  </button>
                ))}
              </div>
            )}
          </div>
        </section>

        <p className="text-[12px] leading-relaxed text-gray-400 dark:text-slate-500 text-center px-3 pb-2">{DISCLAIMER_TEXT}</p>
      </div>
    </div>
  );
}
