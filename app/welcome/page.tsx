'use client';

import { useEffect, useRef, useState } from 'react';
import { useRouter } from 'next/navigation';
import { Bell, Calculator, ChevronRight, Search, Settings, Users } from 'lucide-react';
import { supabase } from '@/lib/supabase';
import { useAuth } from '@/components/AuthProvider';
import { initPushNotifications } from '@/lib/pushNotifications';
import { getCategoryLabel } from '@/lib/categories';
import { formatMonth } from '@/lib/months';
import { DISCLAIMER_TEXT } from '@/lib/disclaimer';
import GroupAvatar from '@/components/GroupAvatar';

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
    <div className="min-h-screen bg-[#F4F6F6] dark:bg-slate-900 px-4 pt-4 pb-28">
      <div className="max-w-md mx-auto space-y-4 animate-pulse">
        <div className="h-44 bg-[#B3121C]/20 rounded-2xl" />
        <div className="grid grid-cols-4 gap-2">
          <div className="h-24 bg-white rounded-2xl" />
          <div className="h-24 bg-white rounded-2xl" />
          <div className="h-24 bg-white rounded-2xl" />
          <div className="h-24 bg-white rounded-2xl" />
        </div>
        <div className="h-36 bg-white rounded-2xl" />
      </div>
    </div>
  );
}

function formatNoteDate(value: string) {
  const date = new Date(value);
  if (Number.isNaN(date.getTime())) return '';
  return date.toLocaleDateString('en-CA', { month: 'short', day: 'numeric', year: 'numeric' });
}

export default function WelcomePage() {
  const { user, loading: authLoading, error: authError } = useAuth();
  const router = useRouter();
  const [displayName, setDisplayName] = useState('');
  const [profileError, setProfileError] = useState<string | null>(null);
  const [groups, setGroups] = useState<JoinedGroup[]>([]);
  const [notifications, setNotifications] = useState<NotificationRow[]>([]);
  const [unread, setUnread] = useState<Record<string, number>>({});
  const [memberCount, setMemberCount] = useState<number | null>(null);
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
            router.push('/onboarding');
            return;
          }
          setProfileError('Failed to load profile. Please try again.');
          return;
        }

        if (!profile?.display_name) {
          router.push('/onboarding');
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

        if (joined[0]?.group_key) {
          const { count } = await supabase
            .from('group_members')
            .select('user_id', { count: 'exact', head: true })
            .eq('group_key', joined[0].group_key);
          setMemberCount(count ?? null);
        }

        const unreadResult = await supabase.rpc('get_unread_counts');
        if (!unreadResult.error && Array.isArray(unreadResult.data)) {
          const next: Record<string, number> = {};
          (unreadResult.data as Array<{ group_key: string; unread: number }>).forEach((row) => {
            next[row.group_key] = row.unread;
          });
          setUnread(next);
        }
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

  const groupLabel = (groupKey: string) => {
    const colon = groupKey.indexOf(':');
    const category = colon === -1 ? groupKey : groupKey.slice(0, colon);
    const month = colon === -1 ? '' : groupKey.slice(colon + 1);
    return `${getCategoryLabel(category)}${month ? ` · ${formatMonth(month)}` : ''}`;
  };

  if (authError || profileError) {
    return (
      <div className="min-h-screen bg-[#F4F6F6] dark:bg-slate-900 flex items-center justify-center px-4">
        <div className="text-center max-w-sm">
          <p className="text-red-600 font-semibold mb-2">{authError ? 'Connection Error' : 'Profile Error'}</p>
          <p className="text-gray-500 text-sm mb-4">{authError || profileError}</p>
          <button onClick={() => window.location.reload()} className="min-h-[44px] bg-red-600 text-white px-6 rounded-full font-semibold">
            Retry
          </button>
        </div>
      </div>
    );
  }

  if (authLoading || !ready || !displayName) {
    return <HomeSkeleton />;
  }

  const primary = groups[0];
  const latestNote = notifications[0];

  return (
    <div className="min-h-screen bg-[#F4F6F6] dark:bg-slate-900 px-4 pt-4 pb-28 page-fade-in">
      <div className="w-full max-w-md mx-auto space-y-5">
        <section className="rounded-2xl bg-[#B3121C] text-white p-5 shadow-sm">
          <p className="text-[11px] font-semibold tracking-[0.14em] text-white/70">
            {primary ? 'YOUR GROUP' : 'LATEST IN YOUR GROUP'}
          </p>
          {primary ? (
            <>
              <p className="text-[40px] leading-none font-bold mt-3">{memberCount ?? '—'}</p>
              <div className="w-10 h-0.5 bg-[#EB2D37] mt-3" />
              <p className="text-[16px] font-semibold mt-3">{groupLabel(primary.group_key)}</p>
              <p className="text-[14px] text-white/75 mt-1">
                {memberCount === 1 ? 'member in this group' : 'members in this group'}
              </p>
              {primary.latest && <p className="text-[14px] text-white/80 mt-2 line-clamp-2">{primary.latest}</p>}
            </>
          ) : (
            <>
              <p className="text-[28px] leading-tight font-bold mt-3">Hello, {displayName}</p>
              <div className="w-10 h-0.5 bg-[#EB2D37] mt-3" />
              <p className="text-[14px] text-white/80 mt-3">Join your application-month group to share updates with people on the same timeline.</p>
            </>
          )}
          {latestNote && !primary?.latest && (
            <p className="text-[14px] text-white/80 mt-2 line-clamp-2">{latestNote.title}</p>
          )}
          <div className="border-t border-white/15 mt-4 pt-4">
            <button
              onClick={() => (primary ? openGroup(primary.group_key) : router.push('/groups'))}
              className="w-full min-h-[48px] rounded-full bg-white text-[#B3121C] font-semibold"
            >
              {primary ? 'Open group chat' : 'Find my group'}
            </button>
          </div>
        </section>

        <section className="grid grid-cols-4 gap-2">
          {[
            { label: 'My groups', icon: Users, href: '/groups' },
            { label: 'Find my stream', icon: Search, href: '/profile' },
            { label: 'CRS calculator', icon: Calculator, href: '/calculator' },
            { label: 'Updates', icon: Bell, href: '/updates' },
          ].map((tile) => {
            const Icon = tile.icon;
            return (
              <button
                key={tile.label}
                onClick={() => router.push(tile.href)}
                className="bg-white dark:bg-slate-800 rounded-2xl border border-black/[0.04] shadow-sm px-1.5 py-3 min-h-[96px] flex flex-col items-center text-center"
              >
                <span className="w-10 h-10 rounded-full bg-red-50 text-red-600 inline-flex items-center justify-center">
                  <Icon className="w-5 h-5" strokeWidth={1.8} />
                </span>
                <span className="mt-2 text-[11px] leading-tight font-semibold text-gray-800 dark:text-slate-100">{tile.label}</span>
              </button>
            );
          })}
        </section>

        <section>
          <div className="flex items-center justify-between mb-2 px-1">
            <h2 className="text-[21px] font-bold text-gray-900 dark:text-slate-100">Tools</h2>
          </div>
          <div className="grid grid-cols-2 gap-3">
            {[
              { title: 'Draws', body: 'Latest Express Entry invitation rounds.', href: '/draws', icon: Bell },
              { title: 'CRS calculator', body: 'Estimate your score with the IRCC grid.', href: '/calculator', icon: Calculator },
              { title: 'Tracker', body: 'Follow the steps in your application.', href: '/tracker', icon: Search },
              { title: 'Vault', body: 'Keep your document checklist in one place.', href: '/vault', icon: Settings },
            ].map((card) => {
              const Icon = card.icon;
              return (
                <button
                  key={card.title}
                  onClick={() => router.push(card.href)}
                  className="bg-white dark:bg-slate-800 rounded-2xl border border-black/[0.04] shadow-sm p-4 text-left min-h-[132px]"
                >
                  <span className="w-10 h-10 rounded-xl bg-red-50 text-red-600 inline-flex items-center justify-center">
                    <Icon className="w-5 h-5" strokeWidth={1.8} />
                  </span>
                  <span className="block text-[16px] font-bold text-gray-900 dark:text-slate-100 mt-3">{card.title}</span>
                  <span className="block text-[13px] text-gray-500 mt-1 leading-snug">{card.body}</span>
                </button>
              );
            })}
          </div>
        </section>

        <section>
          <div className="flex items-center justify-between mb-2 px-1">
            <h2 className="text-[21px] font-bold text-gray-900 dark:text-slate-100">Your groups</h2>
            <button onClick={() => router.push('/groups')} className="min-h-[44px] text-[15px] text-red-600 font-semibold">
              See all
            </button>
          </div>
          <div className="bg-white dark:bg-slate-800 rounded-2xl overflow-hidden border border-black/[0.04] shadow-sm">
            {groups.length === 0 ? (
              <div className="px-4 py-5">
                <p className="text-[16px] font-semibold text-gray-900 dark:text-slate-100">No groups yet</p>
                <p className="text-[14px] text-gray-500 mt-1">Join your application month to start sharing updates.</p>
              </div>
            ) : (
              groups.map((group, index) => {
                const colon = group.group_key.indexOf(':');
                const category = colon === -1 ? group.group_key : group.group_key.slice(0, colon);
                const month = colon === -1 ? '' : group.group_key.slice(colon + 1);
                return (
                  <button
                    key={group.group_key}
                    onClick={() => openGroup(group.group_key)}
                    className={`w-full text-left px-4 py-3 min-h-[68px] flex items-center gap-3 ${index > 0 ? 'border-t border-gray-100 dark:border-slate-700' : ''}`}
                  >
                    <span className="rounded-full border border-red-100 p-0.5">
                      <GroupAvatar category={category} size={40} />
                    </span>
                    <div className="min-w-0 flex-1">
                      <p className="text-[16px] font-semibold text-gray-900 dark:text-slate-100 truncate">
                        {getCategoryLabel(category)}{month ? ` · ${formatMonth(month)}` : ''}
                      </p>
                      <p className="text-[14px] text-gray-500 truncate">
                        {group.latest || (month ? formatMonth(month) : group.group_key)}
                      </p>
                    </div>
                    {(unread[group.group_key] ?? 0) > 0 && (
                      <span className="min-w-[22px] h-[22px] px-1 rounded-full bg-red-600 text-white text-[11px] font-semibold flex items-center justify-center">
                        {unread[group.group_key]}
                      </span>
                    )}
                    <ChevronRight className="w-4 h-4 text-gray-300" strokeWidth={1.8} />
                  </button>
                );
              })
            )}
          </div>
        </section>

        <section>
          <div className="flex items-center justify-between mb-2 px-1">
            <h2 className="text-[21px] font-bold text-gray-900 dark:text-slate-100">Latest updates</h2>
            <button onClick={() => router.push('/updates')} className="min-h-[44px] text-[15px] text-red-600 font-semibold">
              See all
            </button>
          </div>
          <div className="bg-white dark:bg-slate-800 rounded-2xl overflow-hidden border border-black/[0.04] shadow-sm">
            {notifications.length === 0 ? (
              <div className="px-4 py-5">
                <p className="text-[16px] font-semibold text-gray-900 dark:text-slate-100">No updates yet</p>
                <p className="text-[14px] text-gray-500 mt-1">Turn on notifications in Settings to collect group activity.</p>
              </div>
            ) : (
              notifications.slice(0, 4).map((note, index) => {
                const category = note.group_key?.split(':')[0] ?? '';
                return (
                  <button
                    key={note.id}
                    onClick={() => note.group_key && openGroup(note.group_key)}
                    className={`w-full text-left px-4 py-3 min-h-[68px] flex items-center gap-3 ${index > 0 ? 'border-t border-gray-100' : ''}`}
                  >
                    {category ? <GroupAvatar category={category} size={44} /> : <span className="w-11 h-11 rounded-full bg-red-50" />}
                    <div className="min-w-0 flex-1">
                      <p className="text-[16px] font-semibold text-gray-900 dark:text-slate-100 line-clamp-2">{note.title}</p>
                      <p className="text-[13px] text-gray-500 mt-0.5">{formatNoteDate(note.created_at)}</p>
                    </div>
                  </button>
                );
              })
            )}
          </div>
        </section>

        <p className="text-[12px] leading-relaxed text-gray-400 text-center px-3 pb-2">{DISCLAIMER_TEXT}</p>
      </div>
    </div>
  );
}
