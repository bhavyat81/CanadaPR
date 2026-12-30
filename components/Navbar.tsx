'use client';

import Image from 'next/image';
import Link from 'next/link';
import { usePathname, useRouter } from 'next/navigation';
import { useAuth } from './AuthProvider';
import { useTheme } from './ThemeProvider';
import { supabase } from '@/lib/supabase';

export default function Navbar() {
  const { user } = useAuth();
  const { theme, toggleTheme } = useTheme();
  const router = useRouter();
  const pathname = usePathname();

  const handleLogout = async () => {
    await supabase.auth.signOut();
    router.push('/');
  };

  const title =
    pathname.startsWith('/groups') ? 'Groups' :
    pathname.startsWith('/updates') ? 'Updates' :
    pathname.startsWith('/settings') ? 'Settings' :
    pathname.startsWith('/profile') ? 'Profile' :
    pathname.startsWith('/chat') ? 'Chat' :
    user ? 'Home' : 'Canada Chat';

  return (
    <nav
      className="bg-white/95 dark:bg-slate-900/95 backdrop-blur border-b border-gray-200 dark:border-slate-700"
      style={{ paddingTop: 'env(safe-area-inset-top)' }}
    >
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        <div className="flex items-center justify-between min-h-[52px]">
          <Link href={user ? '/welcome' : '/'} className="flex items-center gap-2 min-h-[44px]">
            <Image src="/logo.png" alt="Canada Chat" width={32} height={32} className="rounded-lg" />
            <span className="text-[17px] font-semibold text-gray-900 dark:text-slate-100 md:hidden">{title}</span>
            <span className="hidden md:inline text-[17px] font-semibold text-gray-900 dark:text-slate-100">Canada Chat</span>
          </Link>

          <div className="hidden md:flex items-center gap-4">
            {user ? (
              <>
                <Link href="/welcome" className="text-sm font-medium text-gray-700 dark:text-slate-200 hover:text-red-600">Home</Link>
                <Link href="/groups" className="text-sm font-medium text-gray-700 dark:text-slate-200 hover:text-red-600">Groups</Link>
                <Link href="/updates" className="text-sm font-medium text-gray-700 dark:text-slate-200 hover:text-red-600">Updates</Link>
                <Link href="/settings" className="text-sm font-medium text-gray-700 dark:text-slate-200 hover:text-red-600">Settings</Link>
                <button
                  onClick={handleLogout}
                  className="min-h-[44px] px-3 text-sm font-semibold text-red-600"
                >
                  Log out
                </button>
              </>
            ) : (
              <>
                <Link href="/login" className="text-sm font-medium text-gray-700 dark:text-slate-200 hover:text-red-600">Log In</Link>
                <Link href="/signup" className="min-h-[44px] inline-flex items-center px-3 rounded-xl bg-red-600 text-white text-sm font-semibold">
                  Sign Up
                </Link>
              </>
            )}
          </div>

          <button
            onClick={toggleTheme}
            className="min-h-[44px] min-w-[44px] inline-flex items-center justify-center rounded-xl text-gray-600 dark:text-slate-300"
            aria-label="Toggle dark mode"
          >
            {theme === 'dark' ? (
              <svg className="w-5 h-5" fill="currentColor" viewBox="0 0 24 24">
                <path d="M12 3v1m0 16v1m9-9h-1M4 12H3m15.364-6.364l-.707.707M6.343 17.657l-.707.707M17.657 17.657l-.707-.707M6.343 6.343l-.707-.707M12 7a5 5 0 100 10A5 5 0 0012 7z" stroke="currentColor" strokeWidth="2" strokeLinecap="round"/>
              </svg>
            ) : (
              <svg className="w-5 h-5" fill="currentColor" viewBox="0 0 24 24">
                <path d="M21 12.79A9 9 0 1111.21 3 7 7 0 0021 12.79z"/>
              </svg>
            )}
          </button>
        </div>
      </div>
    </nav>
  );
}
