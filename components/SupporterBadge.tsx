'use client';

export default function SupporterBadge({ compact = false }: { compact?: boolean }) {
  return (
    <span
      className={`inline-flex items-center rounded-full bg-red-50 text-red-700 font-semibold align-middle ${compact ? 'text-[10px] px-1.5 py-0.5 ml-1' : 'text-[11px] px-2 py-0.5'}`}
      title="Supporter"
    >
      ♥
    </span>
  );
}
