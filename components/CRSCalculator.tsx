'use client';

import Link from 'next/link';
import { CRS_DISCLAIMER } from '@/lib/crs/score';

/** Legacy entry point. The full wizard lives on /calculator. */
export default function CRSCalculator() {
  return (
    <div className="bg-white rounded-2xl p-5 border border-black/[0.04] shadow-sm">
      <h2 className="text-[18px] font-bold text-gray-900">CRS calculator</h2>
      <p className="text-[14px] text-gray-500 mt-1">Estimate your Express Entry score with the current IRCC grid.</p>
      <Link href="/calculator" className="mt-4 inline-flex min-h-[44px] items-center justify-center w-full rounded-full bg-red-600 text-white font-semibold">
        Open calculator
      </Link>
      <p className="text-[12px] text-gray-400 mt-3 text-center">{CRS_DISCLAIMER}</p>
    </div>
  );
}
