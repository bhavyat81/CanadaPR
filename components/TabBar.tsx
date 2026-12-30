'use client';

import { useEffect, useState } from 'react';
import Link from 'next/link';
import { usePathname } from 'next/navigation';
import { Bell, Home, Settings, Shield, Users } from 'lucide-react';
import { useAuth } from './AuthProvider';
import { supabase } from '@/lib/supabase';
import { isAllowlistedAdminEmail } from '@/lib/admin';
import { useI18n } from '@/lib/i18n';

const BASE_TABS = [
  { href: '/welcome', label: 'Home', icon: Home },
  { href: '/groups', label: 'Groups', icon: Users },
  { href: '/updates', label: 'Updates', icon: Bell },
  { href: '/settings', label: 'Settings', icon: Settings },
] as const;

export default function TabBar() {
  const { user } = useAuth();
  const pathname = usePathname();
  const { t } = useI18n();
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

  if (!user || pathname.startsWith('/chat') || pathname.startsWith('/dm')) return null;

  const labels: Record<string, string> = {
    '/welcome': t('home'),
    '/groups': t('groups'),
    '/updates': t('updates'),
    '/settings': t('settings'),
    '/admin': t('admin'),
  };

  const tabs = isAdmin
    ? [...BASE_TABS, { href: '/admin', label: 'Admin', icon: Shield }]
    : [...BASE_TABS];

  return (
    <nav
      className="md:hidden fixed bottom-0 inset-x-0 z-40 bg-white/95 dark:bg-slate-900/95 backdrop-blur border-t border-black/[0.04]"
      style={{ paddingBottom: 'env(safe-area-inset-bottom)' }}
      aria-label="Primary"
    >
      <div className={`grid ${tabs.length === 5 ? 'grid-cols-5' : 'grid-cols-4'}`}>
        {tabs.map((tab) => {
          const active = pathname === tab.href || pathname.startsWith(`${tab.href}/`);
          const Icon = tab.icon;
          return (
            <Link
              key={tab.href}
              href={tab.href}
              className={`min-h-[58px] flex flex-col items-center justify-center gap-0.5 text-[11px] ${
                active ? 'text-red-600 font-semibold' : 'text-gray-500 dark:text-slate-400 font-medium'
              }`}
            >
              <span className={`inline-flex items-center justify-center w-12 h-7 rounded-full ${active ? 'bg-red-50 dark:bg-red-950' : ''}`}>
                <Icon className="w-5 h-5" strokeWidth={1.8} />
              </span>
              {labels[tab.href] ?? tab.label}
            </Link>
          );
        })}
      </div>
    </nav>
  );
}
