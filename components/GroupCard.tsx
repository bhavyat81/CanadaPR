import Link from 'next/link';
import { ChevronRight } from 'lucide-react';
import GroupAvatar from './GroupAvatar';

interface GroupCardProps {
  month: string;
  displayName: string;
  memberCount: number;
  isUserGroup: boolean;
  category: string;
  isJoined: boolean;
  onJoin?: () => void;
}

export default function GroupCard({ month, displayName, memberCount, isUserGroup, category, isJoined, onJoin }: GroupCardProps) {
  const href = `/chat?category=${encodeURIComponent(category)}&month=${encodeURIComponent(month)}`;

  return (
    <div className="px-4 py-3 min-h-[68px] flex items-center gap-3">
      <span className="rounded-full border border-red-100 p-0.5">
        <GroupAvatar category={category} size={40} />
      </span>
      <div className="min-w-0 flex-1">
        <p className="text-[16px] font-semibold text-gray-900 dark:text-slate-100 truncate">
          {displayName}
          {isUserGroup ? ' · Your group' : ''}
        </p>
        <p className="text-[14px] text-gray-500">
          {memberCount} {memberCount === 1 ? 'member' : 'members'}
        </p>
      </div>
      {isJoined ? (
        <Link href={href} className="min-h-[44px] inline-flex items-center text-[14px] font-semibold text-red-600">
          Open
          <ChevronRight className="w-4 h-4" strokeWidth={1.8} />
        </Link>
      ) : (
        <button onClick={onJoin} className="min-h-[44px] px-3 rounded-full bg-red-600 text-white text-[13px] font-semibold">
          Join
        </button>
      )}
    </div>
  );
}
