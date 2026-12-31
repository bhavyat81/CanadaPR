'use client';

import { useRouter } from 'next/navigation';
import {
  Bell,
  Calculator,
  ChevronRight,
  Info,
  LogOut,
  Settings,
  Shield,
  User,
  X,
} from 'lucide-react';
import { signOutApp } from '@/lib/session';
import UserAvatar from './UserAvatar';
import { useTheme } from './ThemeProvider';
import { Moon, Sun } from 'lucide-react';

interface AccountSheetProps {
  open: boolean;
  onClose: () => void;
  userId: string | null;
  displayName: string;
  email: string | null;
  avatar: string | null;
  role: string | null;
  isAdmin: boolean;
}

export default function AccountSheet({
  open,
  onClose,
  userId,
  displayName,
  email,
  avatar,
  role,
  isAdmin,
}: AccountSheetProps) {
  const router = useRouter();
  const { theme, toggleTheme } = useTheme();
  if (!open) return null;

  const go = (href: string) => {
    onClose();
    router.push(href);
  };

  const rows = [
    { label: 'Profile', subtitle: 'Name, stream, and month', icon: User, href: '/profile', show: !!userId },
    { label: 'Settings', subtitle: 'Password, avatar, and account', icon: Settings, href: '/settings', show: !!userId },
    { label: 'Notifications', subtitle: 'Group activity and alerts', icon: Bell, href: '/updates', show: !!userId },
    { label: 'CRS calculator', subtitle: 'Estimate your Express Entry score', icon: Calculator, href: '/calculator', show: true },
    { label: 'Admin', subtitle: 'Monitoring and reports', icon: Shield, href: '/admin', show: isAdmin },
    { label: 'Premium', subtitle: 'Subscription, restore, and manage', icon: Info, href: '/premium', show: !!userId },
    { label: 'Direct messages', subtitle: '1:1 chats', icon: Bell, href: '/messages', show: !!userId },
    { label: 'Ask PRia', subtitle: 'PR helper and app guide', icon: Info, href: '/pria', show: !!userId },
    { label: 'Support Canada Chat', subtitle: 'Voluntary tip, unlocks nothing', icon: Info, href: '/support', show: !!userId },
    { label: 'How to use the app', subtitle: 'Welcome to your PR journey', icon: Info, href: '/help', show: true },
    { label: 'Disclaimer / About', subtitle: 'What Canada Chat is and is not', icon: Info, href: '/settings#about', show: true },
  ].filter((row) => row.show);

  return (
    <div className="fixed inset-0 z-[70] flex items-end justify-center">
      <button className="absolute inset-0 bg-black/40" aria-label="Close account sheet" onClick={onClose} />
      <div
        className="relative w-full max-w-lg max-h-[min(88dvh,100%)] overflow-y-auto bg-[#F4F6F6] dark:bg-slate-900 rounded-t-[24px] px-4 pt-3 pb-[calc(88px+env(safe-area-inset-bottom))] shadow-2xl"
        role="dialog"
        aria-modal="true"
        aria-label="Account"
      >
        <div className="mx-auto mb-3 h-1.5 w-10 rounded-full bg-gray-300 dark:bg-slate-600" />
        <div className="flex items-start justify-between mb-4">
          <div className="min-w-0 flex-1 pr-2">
            <p className="text-[11px] font-semibold tracking-[0.14em] text-gray-400">ACCOUNT</p>
            <h2 className="text-[22px] font-bold text-gray-900 dark:text-slate-100 mt-1 truncate">
              {userId ? `Welcome, ${displayName || 'there'}` : 'Welcome'}
            </h2>
            <p className="text-[14px] text-gray-500 dark:text-slate-400 mt-0.5 truncate">
              {email || 'Sign in to join your group'}
            </p>
          </div>
          <button
            onClick={onClose}
            className="min-h-[44px] px-3 inline-flex items-center justify-center gap-1 rounded-full bg-white dark:bg-slate-800 text-[14px] font-semibold text-gray-700 dark:text-slate-200"
            aria-label="Close"
          >
            <X className="w-5 h-5" strokeWidth={1.8} />
            Close
          </button>
        </div>

        {userId && (
          <div className="flex items-center gap-3 mb-4 px-1">
            <UserAvatar avatar={avatar} userId={userId} role={role} size={52} />
            <div className="min-w-0">
              <p className="text-[16px] font-semibold text-gray-900 dark:text-slate-100 truncate">{displayName}</p>
              <p className="text-[13px] text-gray-500 truncate">{email}</p>
            </div>
          </div>
        )}

        <div className="bg-white dark:bg-slate-800 rounded-2xl overflow-hidden border border-black/[0.04] shadow-sm">
          {rows.map((row, index) => {
            const Icon = row.icon;
            return (
              <button
                key={row.label}
                onClick={() => go(row.href)}
                className={`w-full min-h-[60px] px-4 flex items-center gap-3 text-left ${
                  index > 0 ? 'border-t border-gray-100 dark:border-slate-700' : ''
                }`}
              >
                <span className="w-9 h-9 rounded-full border border-red-100 bg-red-50 text-red-600 inline-flex items-center justify-center">
                  <Icon className="w-4 h-4" strokeWidth={1.8} />
                </span>
                <span className="flex-1 min-w-0">
                  <span className="block text-[16px] font-semibold text-gray-900 dark:text-slate-100 truncate">{row.label}</span>
                  <span className="block text-[13px] text-gray-500 truncate">{row.subtitle}</span>
                </span>
                <ChevronRight className="w-4 h-4 text-gray-300" strokeWidth={1.8} />
              </button>
            );
          })}
        </div>

        <button
          onClick={toggleTheme}
          className="mt-3 w-full min-h-[52px] rounded-2xl bg-white dark:bg-slate-800 border border-black/[0.04] text-gray-900 dark:text-slate-100 font-semibold inline-flex items-center justify-center gap-2"
        >
          {theme === 'dark' ? <Sun className="w-4 h-4" strokeWidth={1.8} /> : <Moon className="w-4 h-4" strokeWidth={1.8} />}
          {theme === 'dark' ? 'Switch to light' : 'Switch to dark'}
        </button>

        <button
          onClick={async () => {
            onClose();
            if (userId) {
              await signOutApp();
              router.push('/');
            } else {
              router.push('/login');
            }
          }}
          className="mt-3 w-full min-h-[52px] rounded-2xl bg-white dark:bg-slate-800 border border-black/[0.04] text-red-600 font-semibold inline-flex items-center justify-center gap-2"
        >
          <LogOut className="w-4 h-4" strokeWidth={1.8} />
          {userId ? 'Sign out' : 'Sign in'}
        </button>
      </div>
    </div>
  );
}
