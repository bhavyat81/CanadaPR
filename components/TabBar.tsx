'use client';

import { useEffect, useState } from 'react';
import Link from 'next/link';
import { usePathname } from 'next/navigation';
import { Bell, Home, MessageCircle, Settings, Shield, Users } from 'lucide-react';
import { useAuth } from './AuthProvider';
import { useLanguage } from './LanguageProvider';
import { supabase } from '@/lib/supabase';
import { isAllowlistedAdminEmail } from '@/lib/admin';

const BASE_TABS = [
  { href: '/welcome', labelKey: 'home', icon: Home },
  { href: '/groups', labelKey: 'groups', icon: Users },
  { href: '/messages', labelKey: 'messages', icon: MessageCircle },
  { href: '/updates', labelKey: 'updates', icon: Bell },
  { href: '/settings', labelKey: 'settings', icon: Settings },
] as const;

export default function TabBar() {
  const { user } = useAuth();
  const { t } = useLanguage();
  const pathname = usePathname();
  const [isAdmin, setIsAdmin] = useState(false);

  useEffect(() => {
    if (!user) {
      setIsAdmin(false);
      return;
    }
    supabase.rpc('is_app_admin').then(({ data, error }) => {
      setIsAdmin(!error ? !!data : isAllowlistedAdminEmail(user.email));
    });
  }, [user]);

  if (!user || pathname.startsWith('/chat') || pathname.startsWith('/messages/thread')) return null;

  const tabs = isAdmin
    ? [...BASE_TABS, { href: '/admin', labelKey: 'admin' as const, icon: Shield }]
    : [...BASE_TABS];

  return (
    <nav
      className="md:hidden fixed bottom-0 inset-x-0 z-40 bg-white/95 dark:bg-slate-900/95 backdrop-blur border-t border-black/[0.04]"
      style={{ paddingBottom: 'env(safe-area-inset-bottom)' }}
      aria-label="Primary"
    >
      <div className={`grid ${tabs.length === 6 ? 'grid-cols-6' : 'grid-cols-5'}`}>
        {tabs.map((tab) => {
          const active = pathname === tab.href || pathname.startsWith(`${tab.href}/`);
          const Icon = tab.icon;
          return (
            <Link
              key={tab.href}
              href={tab.href}
              className={`min-h-[58px] flex flex-col items-center justify-center gap-0.5 text-[10px] ${
                active ? 'text-red-600 font-semibold' : 'text-gray-500 dark:text-slate-400 font-medium'
              }`}
            >
              <span className={`inline-flex items-center justify-center w-10 h-7 rounded-full ${active ? 'bg-red-50 dark:bg-red-950' : ''}`}>
                <Icon className="w-5 h-5" strokeWidth={1.8} />
              </span>
              {t(tab.labelKey)}
            </Link>
          );
        })}
      </div>
    </nav>
  );
}
