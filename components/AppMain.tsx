'use client';

import { usePathname } from 'next/navigation';
import { useAuth } from './AuthProvider';

export default function AppMain({ children }: { children: React.ReactNode }) {
  const { user } = useAuth();
  const pathname = usePathname();
  const padForTabs = !!user && !pathname.startsWith('/chat') && !pathname.startsWith('/messages/thread');
  return (
    <main
      className={`flex-1 min-h-0 ${padForTabs ? 'pb-[calc(64px+env(safe-area-inset-bottom))] md:pb-0' : ''}`}
    >
      {children}
    </main>
  );
}
