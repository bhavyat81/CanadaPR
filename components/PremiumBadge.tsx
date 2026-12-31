'use client';

export default function PremiumBadge({ compact = false }: { compact?: boolean }) {
  return (
    <span className={`inline-flex items-center rounded-full bg-red-600 text-white font-semibold align-middle ${compact ? 'text-[10px] px-1.5 py-0.5 ml-1' : 'text-[11px] px-2 py-0.5'}`}>
      Premium
    </span>
  );
}
