import { getGroupIcon } from '@/lib/groupIcons';

export default function GroupAvatar({ category, size = 40 }: { category: string; size?: number }) {
  const icon = getGroupIcon(category);
  return (
    <div
      className="rounded-full flex items-center justify-center text-white flex-shrink-0"
      style={{ width: size, height: size, backgroundColor: icon.color, fontSize: Math.round(size * 0.48) }}
      aria-hidden
    >
      {icon.emoji}
    </div>
  );
}
