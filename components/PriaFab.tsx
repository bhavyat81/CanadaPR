'use client';

import { usePathname, useRouter } from 'next/navigation';
import { useAuth } from '@/components/AuthProvider';

export default function PriaFab() {
  const { user } = useAuth();
  const pathname = usePathname();
  const router = useRouter();
  if (!user) return null;
  if (pathname.startsWith('/pria') || pathname.startsWith('/chat') || pathname.startsWith('/messages/thread')) {
    return null;
  }

  return (
    <button
      onClick={() => router.push('/pria/')}
      className="fixed right-4 z-40 w-14 h-14 rounded-full shadow-lg overflow-hidden border-2 border-white"
      style={{ bottom: 'calc(76px + env(safe-area-inset-bottom))' }}
      aria-label="Open PRia"
    >
      {/* eslint-disable-next-line @next/next/no-img-element */}
      <img src="/pria-avatar.jpg" alt="" className="w-full h-full" />
    </button>
  );
}
