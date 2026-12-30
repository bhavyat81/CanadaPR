'use client';

import { useRouter } from 'next/navigation';
import TipsCarousel from '@/components/TipsCarousel';
import { parentRoute, navigateBack } from '@/lib/navigation';

export default function TipsPage() {
  const router = useRouter();
  return (
    <div className="min-h-screen bg-[#F4F6F6] dark:bg-slate-900 px-4 pt-4 pb-28">
      <div className="max-w-md mx-auto">
        <button
          onClick={() => navigateBack(router, parentRoute('/tips/', ''))}
          className="min-h-[44px] text-red-600 font-semibold"
        >
          Back
        </button>
        <TipsCarousel onDone={() => router.push('/settings/')} />
      </div>
    </div>
  );
}
