'use client';

import { ChevronRight } from 'lucide-react';
import { useRouter } from 'next/navigation';
import { PRCategory } from '@/lib/categories';
import GroupAvatar from './GroupAvatar';

interface CategoryCardProps {
  category: PRCategory;
  memberCount: number;
  isUserCategory: boolean;
}

export default function CategoryCard({ category, memberCount, isUserCategory }: CategoryCardProps) {
  const router = useRouter();

  return (
    <button
      type="button"
      onClick={() => router.push(`/groups/category?cat=${encodeURIComponent(category.value)}`)}
      className="w-full text-left px-4 py-3 min-h-[68px] flex items-center gap-3"
    >
      <span className="rounded-full border border-red-100 p-0.5">
        <GroupAvatar category={category.value} size={40} />
      </span>
      <span className="min-w-0 flex-1">
        <span className="block text-[16px] font-semibold text-gray-900 dark:text-slate-100 truncate">{category.label}</span>
        <span className="block text-[14px] text-gray-500">
          {memberCount} {memberCount === 1 ? 'member' : 'members'}
          {isUserCategory ? ' · Your stream' : ''}
          {category.status === 'archived' ? ' · Archived' : ''}
        </span>
      </span>
      <ChevronRight className="w-4 h-4 text-gray-300" strokeWidth={1.8} />
    </button>
  );
}
