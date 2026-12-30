'use client';

import { useEffect, useRef, useState } from 'react';
import { useRouter } from 'next/navigation';
import { supabase } from '@/lib/supabase';
import { useAuth } from '@/components/AuthProvider';
import { initPushNotifications } from '@/lib/pushNotifications';
import { hapticLight } from '@/lib/haptics';
import { getCategoryLabel } from '@/lib/categories';
import { formatMonth } from '@/lib/months';
import LatestDrawCard from '@/components/LatestDrawCard';
import PageLoader from '@/components/PageLoader';
import { DISCLAIMER_TEXT } from '@/lib/disclaimer';

interface JoinedGroup {
  group_key: string;
}

interface NotificationRow {
  id: string;
  group_key: string | null;
  title: string;
  body: string | null;
  created_at: string;
  read_at: string | null;
}

export default function WelcomePage() {
  const { user, loading: authLoading, error: authError } = useAuth();
  const router = useRouter();
  const [displayName, setDisplayName] = useState('');
  const [profileError, setProfileError] = useState<string | null>(null);
  const [groups, setGroups] = useState<JoinedGroup[]>([]);
  const [notifications, setNotifications] = useState<NotificationRow[]>([]);
  const [shareToast, setShareToast] = useState(false);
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
            .select('id, group_key, title, body, created_at, read_at')
            .eq('user_id', user.id)
            .order('created_at', { ascending: false })
            .limit(8),
        ]);

        setGroups((memberships as JoinedGroup[]) ?? []);
        setNotifications((notes as NotificationRow[]) ?? []);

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
    const category = groupKey.slice(0, colon);
    const month = groupKey.slice(colon + 1);
    router.push(`/chat?category=${encodeURIComponent(category)}&month=${encodeURIComponent(month)}`);
  };

  const handleShare = async () => {
    hapticLight();
    const shareUrl = 'https://apps.apple.com/ca/app/canadapr/id6760606035';
    if (typeof navigator !== 'undefined' && navigator.share) {
      try {
        await navigator.share({
          title: 'Canada Chat',
          text: 'Connect with fellow Canada PR applicants!',
          url: shareUrl,
        });
        return;
      } catch {
        // fall through
      }
    }
    try {
      await navigator.clipboard.writeText(shareUrl);
    } catch {
      // ignore
    }
    setShareToast(true);
    setTimeout(() => setShareToast(false), 2500);
  };

  if (authError) {
    return (
      <div className="min-h-screen bg-gray-50 dark:bg-slate-900 flex items-center justify-center px-4">
        <div className="text-center max-w-sm">
          <p className="text-red-600 dark:text-red-400 font-semibold mb-2">Connection Error</p>
          <p className="text-gray-500 dark:text-slate-400 text-sm mb-4">{authError}</p>
          <button onClick={() => window.location.reload()} className="bg-red-600 text-white px-6 py-2 rounded-lg font-semibold">
            Retry
          </button>
        </div>
      </div>
    );
  }

  if (profileError) {
    return (
      <div className="min-h-screen bg-gray-50 dark:bg-slate-900 flex items-center justify-center px-4">
        <div className="text-center max-w-sm">
          <p className="text-red-600 dark:text-red-400 font-semibold mb-2">Profile Error</p>
          <p className="text-gray-500 dark:text-slate-400 text-sm mb-4">{profileError}</p>
          <button onClick={() => window.location.reload()} className="bg-red-600 text-white px-6 py-2 rounded-lg font-semibold">
            Retry
          </button>
        </div>
      </div>
    );
  }

  if (authLoading || !displayName) {
    return <PageLoader label="Loading home…" />;
  }

  const tools = [
    { emoji: '💬', label: 'Chat Groups', href: '/groups' },
    { emoji: '👤', label: 'Update My Profile', href: '/profile' },
    { emoji: '📊', label: 'Express Entry Draws', href: '/draws' },
    { emoji: '📈', label: 'CRS Score Calculator', href: '/calculator' },
    { emoji: '🔒', label: 'My Vault', href: '/vault' },
    { emoji: '📋', label: 'Group Journey Tracker', href: '/tracker' },
    { emoji: '⚙️', label: 'Settings', href: '/settings' },
  ];

  return (
    <div className="min-h-screen bg-gray-50 dark:bg-slate-900 px-4 py-8 page-fade-in">
      <div className="w-full max-w-md mx-auto space-y-4">
        <div className="text-center mb-2">
          <h1 className="text-2xl font-bold text-gray-800 dark:text-slate-100">Welcome back, {displayName}!</h1>
          <p className="text-sm text-gray-500 dark:text-slate-400 mt-1">Your groups and latest updates</p>
        </div>

        <LatestDrawCard />

        <section className="bg-white dark:bg-slate-800 rounded-2xl p-4 shadow-sm border border-gray-100 dark:border-slate-700">
          <div className="flex items-center justify-between mb-3">
            <h2 className="font-semibold text-gray-800 dark:text-slate-100">Your groups</h2>
            <button onClick={() => router.push('/groups')} className="text-xs text-red-600 font-medium">
              Browse
            </button>
          </div>
          {groups.length === 0 ? (
            <p className="text-sm text-gray-500 dark:text-slate-400">You have not joined a group yet.</p>
          ) : (
            <div className="space-y-2">
              {groups.map((group) => {
                const colon = group.group_key.indexOf(':');
                const category = colon === -1 ? group.group_key : group.group_key.slice(0, colon);
                const month = colon === -1 ? '' : group.group_key.slice(colon + 1);
                return (
                  <button
                    key={group.group_key}
                    onClick={() => openGroup(group.group_key)}
                    className="w-full text-left rounded-xl px-3 py-3 bg-gray-50 dark:bg-slate-700/60"
                  >
                    <p className="text-sm font-semibold text-gray-800 dark:text-slate-100">{getCategoryLabel(category)}</p>
                    <p className="text-xs text-gray-500 dark:text-slate-400">{month ? formatMonth(month) : group.group_key}</p>
                  </button>
                );
              })}
            </div>
          )}
        </section>

        <section className="bg-white dark:bg-slate-800 rounded-2xl p-4 shadow-sm border border-gray-100 dark:border-slate-700">
          <h2 className="font-semibold text-gray-800 dark:text-slate-100 mb-3">Recent updates</h2>
          {notifications.length === 0 ? (
            <p className="text-sm text-gray-500 dark:text-slate-400">
              No updates yet. Turn on notifications in Settings to collect group activity here.
            </p>
          ) : (
            <div className="space-y-2">
              {notifications.map((note) => (
                <button
                  key={note.id}
                  onClick={() => note.group_key && openGroup(note.group_key)}
                  className="w-full text-left rounded-xl px-3 py-3 bg-gray-50 dark:bg-slate-700/60"
                >
                  <p className="text-sm font-semibold text-gray-800 dark:text-slate-100">{note.title}</p>
                  {note.body && <p className="text-xs text-gray-500 dark:text-slate-400 mt-1">{note.body}</p>}
                </button>
              ))}
            </div>
          )}
        </section>

        <div className="space-y-3">
          {tools.map((card) => (
            <button
              key={card.href}
              onClick={() => router.push(card.href)}
              className="w-full flex items-center gap-4 bg-white dark:bg-slate-800 rounded-xl px-4 py-4 border-l-4 border-red-500 shadow-sm text-left"
            >
              <span className="text-2xl">{card.emoji}</span>
              <span className="flex-1 font-semibold text-gray-800 dark:text-slate-100">{card.label}</span>
              <span className="text-gray-400 dark:text-slate-500 text-lg">→</span>
            </button>
          ))}
          <button
            onClick={handleShare}
            className="w-full flex items-center gap-4 bg-white dark:bg-slate-800 rounded-xl px-4 py-4 border-l-4 border-green-500 shadow-sm text-left"
          >
            <span className="text-2xl">📲</span>
            <span className="flex-1 font-semibold text-gray-800 dark:text-slate-100">Share App</span>
          </button>
        </div>

        <p className="text-xs text-gray-400 dark:text-slate-500 text-center px-2">{DISCLAIMER_TEXT}</p>
      </div>

      {shareToast && (
        <div className="fixed bottom-8 left-1/2 -translate-x-1/2 bg-gray-800 text-white text-sm px-5 py-2.5 rounded-full shadow-lg z-50">
          Link copied!
        </div>
      )}
    </div>
  );
}
