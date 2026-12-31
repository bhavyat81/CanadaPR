'use client';

import { useRouter } from 'next/navigation';
import { navigateBack } from '@/lib/navigation';

export default function PageBack({ href, label = 'Back' }: { href: string; label?: string }) {
  const router = useRouter();
  return (
    <button
      type="button"
      onClick={() => navigateBack(router, href)}
      className="min-h-[44px] inline-flex items-center text-red-600 font-semibold"
    >
      ← {label}
    </button>
  );
}
