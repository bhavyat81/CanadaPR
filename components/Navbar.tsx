'use client';

import { useEffect, useState } from 'react';
import Image from 'next/image';
import Link from 'next/link';
import { usePathname, useRouter } from 'next/navigation';
import { Bell, ChevronLeft, Search } from 'lucide-react';
import { navigateBack, parentRoute } from '@/lib/navigation';
import { useAuth } from './AuthProvider';
import AccountSheet from './AccountSheet';
import UserAvatar from './UserAvatar';
import { supabase } from '@/lib/supabase';
import { isAllowlistedAdminEmail } from '@/lib/admin';

export default function Navbar() {
  const { user } = useAuth();
  const router = useRouter();
  const pathname = usePathname();
  const [groupsNested, setGroupsNested] = useState(false);
  const [sheetOpen, setSheetOpen] = useState(false);
  const [displayName, setDisplayName] = useState('');
  const [avatar, setAvatar] = useState<string | null>(null);
  const [role, setRole] = useState<string | null>(null);
  const [isAdmin, setIsAdmin] = useState(false);
  const [unread, setUnread] = useState(0);

  useEffect(() => {
    setGroupsNested(pathname.startsWith('/groups') && window.location.search.length > 1);
  }, [pathname]);

  const tabRoot = ['/welcome', '/groups', '/updates', '/settings', '/admin', '/', '/login', '/signup'].some(
    (path) => pathname === path || pathname === `${path}/`
  ) && !groupsNested;

  useEffect(() => {
    if (!user) {
      setDisplayName('');
      setAvatar(null);
      setRole(null);
      setIsAdmin(false);
      setUnread(0);
      return;
    }

    let cancelled = false;
    const load = async () => {
      try {
      const [{ data: profile }, adminResult, unreadResult, notesResult] = await Promise.all([
        supabase.from('profiles').select('display_name, avatar, role').eq('id', user.id).maybeSingle(),
        supabase.rpc('is_app_admin'),
        supabase.rpc('get_unread_counts'),
        supabase.from('user_notifications').select('id', { count: 'exact', head: true }).eq('user_id', user.id),
      ]);
      if (cancelled) return;
      setDisplayName(profile?.display_name || user.email?.split('@')[0] || 'You');
      setAvatar(profile?.avatar ?? null);
      setRole(profile?.role ?? null);
      setIsAdmin(!adminResult.error ? !!adminResult.data : isAllowlistedAdminEmail(user.email));
      if (!unreadResult.error && Array.isArray(unreadResult.data)) {
        const total = (unreadResult.data as Array<{ unread: number }>).reduce((sum, row) => sum + (row.unread || 0), 0);
        setUnread(total);
      } else {
        setUnread(notesResult.count ?? 0);
      }
      } catch {
        if (cancelled) return;
        setDisplayName(user.email?.split('@')[0] || 'You');
        setIsAdmin(isAllowlistedAdminEmail(user.email));
      }
    };
    load();
    return () => {
      cancelled = true;
    };
  }, [user, pathname]);

  return (
    <>
      <nav
        className="bg-[#D42630] text-white"
        style={{ paddingTop: 'env(safe-area-inset-top)' }}
      >
        <div className="max-w-3xl mx-auto px-4">
          <div className="flex items-center justify-between min-h-[56px] gap-3">
            <div className="flex items-center gap-1 min-w-0">
              {!tabRoot && (
                <button
                  type="button"
                  onClick={() => navigateBack(router, parentRoute(pathname, typeof window !== 'undefined' ? window.location.search : ''))}
                  className="min-h-[44px] min-w-[44px] inline-flex items-center justify-center rounded-full"
                  aria-label="Back"
                >
                  <ChevronLeft className="w-6 h-6" strokeWidth={2} />
                </button>
              )}
              <Link href={user ? '/welcome' : '/'} className="flex items-center gap-2 min-h-[44px] min-w-0">
                <Image src="/logo.png" alt="" width={32} height={32} className="rounded-lg bg-white/10" />
                <span className="text-[17px] font-semibold tracking-tight truncate">Canada Chat</span>
              </Link>
            </div>

            <div className="flex items-center gap-1">
              <button
                onClick={() => router.push(user ? '/groups' : '/login')}
                className="min-h-[44px] min-w-[44px] inline-flex items-center justify-center rounded-full"
                aria-label="Search groups"
              >
                <Search className="w-5 h-5" strokeWidth={1.8} />
              </button>
              <button
                onClick={() => router.push(user ? '/updates' : '/login')}
                className="relative min-h-[44px] min-w-[44px] inline-flex items-center justify-center rounded-full"
                aria-label="Notifications"
              >
                <Bell className="w-5 h-5" strokeWidth={1.8} />
                {unread > 0 && (
                  <span className="absolute top-2 right-2 w-2.5 h-2.5 rounded-full bg-white border-2 border-[#D42630]" />
                )}
              </button>
              <button
                onClick={() => setSheetOpen(true)}
                className="min-h-[44px] min-w-[44px] inline-flex items-center justify-center"
                aria-label="Account"
              >
                {user ? (
                  <span className="rounded-full ring-2 ring-white/80">
                    <UserAvatar avatar={avatar} userId={user.id} role={role} size={32} />
                  </span>
                ) : (
                  <span className="w-8 h-8 rounded-full bg-white/20 inline-flex items-center justify-center text-sm font-semibold">
                    ?
                  </span>
                )}
              </button>
            </div>
          </div>
        </div>
      </nav>

      <AccountSheet
        open={sheetOpen}
        onClose={() => setSheetOpen(false)}
        userId={user?.id ?? null}
        displayName={displayName}
        email={user?.email ?? null}
        avatar={avatar}
        role={role}
        isAdmin={isAdmin}
      />
    </>
  );
}
