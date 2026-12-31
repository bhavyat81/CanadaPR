'use client';

import { useEffect, useRef, useState } from 'react';
import { useRouter } from 'next/navigation';
import { Bell, Calculator, Heart, Megaphone, MessageCircle, Search, Settings, Sparkles, Users } from 'lucide-react';
import { useI18n } from '@/lib/i18n';
import { supabase } from '@/lib/supabase';
import { useAuth } from '@/components/AuthProvider';
import { initPushNotifications } from '@/lib/pushNotifications';
import { getCategoryLabel } from '@/lib/categories';
import { formatMonth } from '@/lib/months';
import GroupAvatar from '@/components/GroupAvatar';
import { chatHref } from '@/lib/navigation';
import { resolvePrimaryGroupKey } from '@/lib/primaryGroup';
import { loadHiddenGroups, saveHiddenGroups } from '@/lib/homeGroups';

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
  const { t } = useI18n();
  const [displayName, setDisplayName] = useState('');
  const [profileError, setProfileError] = useState<string | null>(null);
  const [groups, setGroups] = useState<JoinedGroup[]>([]);
  const [notifications, setNotifications] = useState<NotificationRow[]>([]);
  const [unread, setUnread] = useState<Record<string, number>>({});
  const [memberCount, setMemberCount] = useState<number | null>(null);
  const [primaryKey, setPrimaryKey] = useState<string | null>(null);
  const [hiddenKeys, setHiddenKeys] = useState<string[]>([]);
  const [confirmHideAll, setConfirmHideAll] = useState(false);
  const [undoHidden, setUndoHidden] = useState<string[] | null>(null);
  const [cardMenu, setCardMenu] = useState<string | null>(null);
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
          supabase.from('group_members').select('group_key, joined_at').eq('user_id', user.id),
          supabase
            .from('user_notifications')
            .select('id, group_key, title, body, created_at')
            .eq('user_id', user.id)
            .order('created_at', { ascending: false })
            .limit(8),
        ]);

        const joined = (memberships as Array<JoinedGroup & { joined_at?: string }>) ?? [];
        const profilePrimary = await supabase.from('profiles').select('primary_group_key').eq('id', user.id).maybeSingle();
        const primaryKey = resolvePrimaryGroupKey(profilePrimary.data?.primary_group_key, joined);
        const latestByGroup: Record<string, string> = {};
        ((notes as NotificationRow[]) ?? []).forEach((note) => {
          if (note.group_key && !latestByGroup[note.group_key]) {
            latestByGroup[note.group_key] = note.body || note.title;
          }
        });

        const ordered = [...joined].sort((a, b) => {
          if (a.group_key === primaryKey) return -1;
          if (b.group_key === primaryKey) return 1;
          return 0;
        });
        setGroups(ordered.map((group) => ({ ...group, latest: latestByGroup[group.group_key] })));
        setPrimaryKey(primaryKey);
        setHiddenKeys(await loadHiddenGroups(user.id));
        setNotifications((notes as NotificationRow[]) ?? []);

        if (primaryKey) {
          const { count } = await supabase
            .from('group_members')
            .select('user_id', { count: 'exact', head: true })
            .eq('group_key', primaryKey);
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
    router.push(chatHref(groupKey.slice(0, colon), groupKey.slice(colon + 1)));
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

  const primary = groups.find((group) => group.group_key === primaryKey) ?? groups[0];
  const latestNote = notifications[0];
  const visibleGroups = groups.filter((group) => !hiddenKeys.includes(group.group_key));

  const persistHidden = async (next: string[], previous: string[]) => {
    if (!user) return;
    setHiddenKeys(next);
    setUndoHidden(previous);
    await saveHiddenGroups(user.id, next);
  };

  return (
    <div className="min-h-screen bg-[#F4F6F6] dark:bg-slate-900 px-4 pt-4 pb-28 page-fade-in">
      <div className="w-full max-w-md mx-auto space-y-5">
        <p className="text-[22px] font-bold text-gray-900 dark:text-slate-100 px-1 truncate">{t('hello')}, {displayName}</p>

        <a
          href="mailto:bhavyat81@gmail.com?subject=Advertising%20on%20Canada%20Chat"
          className="block rounded-2xl overflow-hidden border border-red-100 dark:border-red-900 bg-white dark:bg-slate-800 shadow-sm"
        >
          <div className="bg-[#B3121C] text-white px-5 py-6 min-h-[148px] flex flex-col justify-end">
            <span className="inline-flex items-center gap-1.5 text-[11px] font-semibold tracking-[0.12em] text-white/70">
              <Megaphone className="w-3.5 h-3.5" strokeWidth={1.8} />
              {t('adSlot')}
            </span>
            <span className="mt-2 block text-[24px] font-bold leading-tight">{t('getAdHere')}</span>
            <span className="mt-1 block text-[14px] text-white/80 leading-relaxed">
              {t('adBody')}
            </span>
          </div>
        </a>

        <section className="rounded-2xl bg-[#B3121C] text-white p-5 shadow-sm">
          <p className="text-[11px] font-semibold tracking-[0.14em] text-white/70">
            {primary ? '★ PRIMARY GROUP' : 'LATEST IN YOUR GROUP'}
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
              {primary ? t('openChat') : t('findGroup')}
            </button>
          </div>
        </section>

        <section className="grid grid-cols-4 gap-2">
          {[
            { label: t('myGroups'), icon: Users, href: '/groups' },
            { label: t('directMessages'), icon: MessageCircle, href: '/messages' },
            { label: t('askPria'), icon: Sparkles, href: '/pria' },
            { label: t('howToUse'), icon: Search, href: '/help' },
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

        <button
          onClick={() => router.push('/journey')}
          className="w-full bg-white dark:bg-slate-800 rounded-2xl border border-black/[0.04] shadow-sm p-4 text-left"
        >
          <span className="text-[12px] font-semibold tracking-[0.12em] text-gray-400">GUIDE</span>
          <span className="block text-[18px] font-bold text-gray-900 dark:text-slate-100 mt-1">Your PR journey explained</span>
          <span className="block text-[14px] text-gray-500 mt-1">See each stage, what it means, and the milestone you can mark.</span>
        </button>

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
            <h2 className="text-[21px] font-bold text-gray-900 dark:text-slate-100">{t('yourGroups')}</h2>
            <div className="flex items-center gap-2">
              <button onClick={() => router.push('/groups')} className="min-h-[44px] text-[15px] text-red-600 font-semibold">
                See all
              </button>
              <button onClick={() => setConfirmHideAll(true)} className="min-h-[44px] text-[14px] font-semibold text-gray-600 dark:text-slate-300">
                Remove all from Home
              </button>
            </div>
          </div>
          <div className="bg-white dark:bg-slate-800 rounded-2xl overflow-hidden border border-black/[0.04] shadow-sm">
            {groups.length === 0 ? (
              <div className="px-4 py-5">
                <p className="text-[16px] font-semibold text-gray-900 dark:text-slate-100">No groups yet</p>
                <p className="text-[14px] text-gray-500 mt-1">Join your application month to start sharing updates.</p>
              </div>
            ) : visibleGroups.length === 0 ? (
              <div className="px-4 py-5">
                <p className="text-[16px] font-semibold text-gray-900 dark:text-slate-100">No groups on Home</p>
                <p className="text-[14px] text-gray-500 mt-1">Your memberships are unchanged. Open Groups to find them again.</p>
              </div>
            ) : (
              visibleGroups.map((group, index) => {
                const colon = group.group_key.indexOf(':');
                const category = colon === -1 ? group.group_key : group.group_key.slice(0, colon);
                const month = colon === -1 ? '' : group.group_key.slice(colon + 1);
                return (
                  <div key={group.group_key} className={index > 0 ? 'border-t border-gray-100 dark:border-slate-700' : ''}>
                  <button
                    onClick={() => openGroup(group.group_key)}
                    onTouchStart={(event) => {
                      (event.currentTarget as HTMLButtonElement).dataset.x = String(event.touches[0].clientX);
                    }}
                    onTouchEnd={(event) => {
                      const start = Number((event.currentTarget as HTMLButtonElement).dataset.x || '0');
                      if (start - event.changedTouches[0].clientX > 70) {
                        persistHidden([...hiddenKeys, group.group_key], hiddenKeys);
                      }
                    }}
                    className="w-full text-left px-4 py-3 min-h-[68px] flex items-center gap-3"
                  >
                    <span className="rounded-full border border-red-100 p-0.5">
                      <GroupAvatar category={category} size={40} />
                    </span>
                    <div className="min-w-0 flex-1">
                      <p className="text-[16px] font-semibold text-gray-900 dark:text-slate-100 truncate">
                        {group.group_key === primaryKey ? '★ ' : ''}{getCategoryLabel(category)}{month ? ` · ${formatMonth(month)}` : ''}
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
                    <span
                      role="button"
                      tabIndex={0}
                      onClick={(event) => {
                        event.stopPropagation();
                        setCardMenu(cardMenu === group.group_key ? null : group.group_key);
                      }}
                      className="min-h-[44px] min-w-[32px] text-gray-400"
                      aria-label="Group actions"
                    >
                      ⋮
                    </span>
                  </button>
                  {cardMenu === group.group_key && (
                    <div className="px-4 pb-3 flex gap-2">
                      <button
                        onClick={() => {
                          setCardMenu(null);
                          persistHidden([...hiddenKeys, group.group_key], hiddenKeys);
                        }}
                        className="min-h-[40px] px-3 rounded-full bg-gray-100 dark:bg-slate-700 text-[13px] font-semibold"
                      >
                        Remove from Home
                      </button>
                      <button
                        onClick={async () => {
                          if (!user) return;
                          setPrimaryKey(group.group_key);
                          setCardMenu(null);
                          await supabase.from('profiles').update({ primary_group_key: group.group_key }).eq('id', user.id);
                        }}
                        className="min-h-[40px] px-3 rounded-full bg-red-50 text-red-700 text-[13px] font-semibold"
                      >
                        Set as primary
                      </button>
                    </div>
                  )}
                  </div>
                );
              })
            )}
          </div>
        </section>

        <section>
          <div className="flex items-center justify-between mb-2 px-1">
            <h2 className="text-[21px] font-bold text-gray-900 dark:text-slate-100">{t('latestUpdates')}</h2>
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

        <button
          onClick={() => router.push('/support')}
          className="w-full bg-white dark:bg-slate-800 rounded-2xl border border-black/[0.04] shadow-sm p-4 text-left flex items-center gap-3"
        >
          <span className="w-10 h-10 rounded-full bg-red-50 text-red-600 inline-flex items-center justify-center">
            <Heart className="w-5 h-5" strokeWidth={1.8} />
          </span>
          <span>
            <span className="block text-[16px] font-semibold text-gray-900 dark:text-slate-100">{t('support')}</span>
            <span className="block text-[13px] text-gray-500">{t('supportTitle')}</span>
          </span>
        </button>

        <p className="text-[12px] leading-relaxed text-gray-400 text-center px-3 pb-2">{t('disclaimer')}</p>
      </div>

      {confirmHideAll && (
        <div className="fixed inset-0 z-[70] bg-black/40 flex items-center justify-center px-4 pb-[calc(76px+env(safe-area-inset-bottom))]">
          <div className="bg-white dark:bg-slate-800 rounded-2xl p-5 w-full max-w-sm">
            <h2 className="text-[18px] font-bold">Remove all from Home?</h2>
            <p className="text-[14px] text-gray-500 mt-2">This only hides the list on Home. You stay in every group, and chats remain available from Groups.</p>
            <div className="flex gap-3 mt-4">
              <button onClick={() => setConfirmHideAll(false)} className="flex-1 min-h-[44px] rounded-full bg-gray-100 dark:bg-slate-700 font-semibold">Cancel</button>
              <button
                onClick={() => {
                  setConfirmHideAll(false);
                  persistHidden(groups.map((group) => group.group_key), hiddenKeys);
                }}
                className="flex-1 min-h-[44px] rounded-full bg-red-600 text-white font-semibold"
              >
                Remove all from Home
              </button>
            </div>
          </div>
        </div>
      )}

      {undoHidden && (
        <div className="fixed left-4 right-4 bottom-[calc(76px+env(safe-area-inset-bottom))] z-50 bg-gray-900 text-white rounded-2xl px-4 py-3 flex items-center justify-between">
          <span className="text-[14px]">Removed from Home</span>
          <button
            onClick={async () => {
              if (!user) return;
              const restore = undoHidden;
              setUndoHidden(null);
              setHiddenKeys(restore);
              await saveHiddenGroups(user.id, restore);
            }}
            className="min-h-[40px] font-semibold text-red-300"
          >
            Undo
          </button>
        </div>
      )}
    </div>
  );
}
