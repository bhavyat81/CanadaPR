'use client';

import { usePathname } from 'next/navigation';
import { useAuth } from './AuthProvider';

export default function AppMain({ children }: { children: React.ReactNode }) {
  const { user } = useAuth();
  const pathname = usePathname();
  const fillScreen = pathname.startsWith('/chat') || pathname.startsWith('/dm') || pathname.startsWith('/pria');
  const padForTabs = !!user && !fillScreen && !pathname.startsWith('/onboarding');
  return (
    <main
      className={
        fillScreen
          ? 'flex-1 min-h-0 flex flex-col'
          : `flex-1 min-h-0 overflow-y-auto ${padForTabs ? 'pb-[calc(76px+env(safe-area-inset-bottom))] md:pb-0' : ''}`
      }
    >
      {children}
    </main>
  );
}
