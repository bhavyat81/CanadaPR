'use client';

import { useMemo, useState } from 'react';
import { ChevronRight } from 'lucide-react';
import { getCategoryLabel, isArchivedCategory } from '@/lib/categories';
import {
  STREAM_PROVINCES,
  STREAM_SECTIONS,
  branchesForSection,
  categoriesForBranch,
  type StreamSectionId,
} from '@/lib/streams';
import GroupAvatar from './GroupAvatar';

export interface StreamChoice {
  category: string;
  province?: string;
  branchId: string;
  section: StreamSectionId;
}

interface StreamBrowserProps {
  memberCounts?: Record<string, number>;
  userCategory?: string | null;
  initialSection?: StreamSectionId | null;
  onSelectStream: (choice: StreamChoice) => void;
}

export default function StreamBrowser({ memberCounts = {}, userCategory, initialSection = null, onSelectStream }: StreamBrowserProps) {
  const [section, setSection] = useState<StreamSectionId | null>(initialSection);
  const [branchId, setBranchId] = useState<string | null>(null);
  const [province, setProvince] = useState<string | null>(null);

  const branch = useMemo(
    () => (branchId ? branchesForSection(section ?? 'others').find((item) => item.id === branchId) ?? null : null),
    [branchId, section]
  );

  const back = () => {
    if (province) {
      setProvince(null);
      return;
    }
    if (branchId) {
      setBranchId(null);
      return;
    }
    setSection(null);
  };

  const title = province
    ? province
    : branch
      ? branch.label
      : section
        ? STREAM_SECTIONS.find((item) => item.id === section)?.label
        : 'Choose a path';

  return (
    <div className="space-y-3">
      {(branchId || province || (section && !initialSection)) && (
        <button onClick={back} className="min-h-[44px] text-[15px] font-semibold text-red-600">
          Back
        </button>
      )}
      <div>
        <h2 className="text-[21px] font-bold text-gray-900 dark:text-slate-100">{title}</h2>
        {!section && <p className="text-[14px] text-gray-500 mt-1">Pick one of the three paths, then drill down to your stream.</p>}
      </div>

      {!section && (
        <div className="space-y-3">
          {STREAM_SECTIONS.map((item) => (
            <button
              key={item.id}
              onClick={() => {
                if (item.id === 'non-express-entry') {
                  onSelectStream({ category: 'pnp', branchId: 'base-pnp', section: 'non-express-entry' });
                  return;
                }
                setSection(item.id);
              }}
              className="w-full bg-white dark:bg-slate-800 rounded-2xl border border-black/[0.04] shadow-sm p-4 text-left min-h-[96px] flex items-center gap-3"
            >
              <span className="w-11 h-11 rounded-full bg-red-50 text-red-600 inline-flex items-center justify-center text-[15px] font-bold">
                {item.label.slice(0, 1)}
              </span>
              <span className="flex-1 min-w-0">
                <span className="block text-[16px] font-bold text-gray-900 dark:text-slate-100">{item.label}</span>
                <span className="block text-[14px] text-gray-500 mt-0.5">{item.description}</span>
              </span>
              <ChevronRight className="w-4 h-4 text-gray-300" strokeWidth={1.8} />
            </button>
          ))}
        </div>
      )}

      {section && section !== 'non-express-entry' && !branchId && (
        <div className="bg-white dark:bg-slate-800 rounded-2xl overflow-hidden border border-black/[0.04] shadow-sm divide-y divide-gray-100">
          {branchesForSection(section).map((item) => (
            <button
              key={item.id}
              onClick={() => setBranchId(item.id)}
              className="w-full text-left px-4 py-3 min-h-[68px] flex items-center gap-3"
            >
              <span className="flex-1 min-w-0">
                <span className="block text-[16px] font-semibold text-gray-900 dark:text-slate-100">{item.label}</span>
                <span className="block text-[14px] text-gray-500">{item.description}</span>
              </span>
              <ChevronRight className="w-4 h-4 text-gray-300" strokeWidth={1.8} />
            </button>
          ))}
        </div>
      )}

      {false && branch?.byProvince && !province && (
        <div className="bg-white dark:bg-slate-800 rounded-2xl overflow-hidden border border-black/[0.04] shadow-sm divide-y divide-gray-100">
          {STREAM_PROVINCES.map((item) => (
            <button
              key={item}
              onClick={() => setProvince(item)}
              className="w-full text-left px-4 py-3 min-h-[56px] flex items-center gap-3"
            >
              <span className="flex-1 text-[16px] font-semibold text-gray-900 dark:text-slate-100">{item}</span>
              <ChevronRight className="w-4 h-4 text-gray-300" strokeWidth={1.8} />
            </button>
          ))}
        </div>
      )}

      {branch && (
        <div className="bg-white dark:bg-slate-800 rounded-2xl overflow-hidden border border-black/[0.04] shadow-sm divide-y divide-gray-100">
          {categoriesForBranch(branch, userCategory).map((category) => (
            <button
              key={category.value}
              onClick={() => onSelectStream({
                category: category.value,
                province: province ?? undefined,
                branchId: branch.id,
                section: branch.section,
              })}
              className="w-full text-left px-4 py-3 min-h-[68px] flex items-center gap-3"
            >
              <span className="rounded-full border border-red-100 p-0.5">
                <GroupAvatar category={category.value} size={40} />
              </span>
              <span className="min-w-0 flex-1">
                <span className="block text-[16px] font-semibold text-gray-900 dark:text-slate-100 truncate">
                  {branch.byProvince && province ? `${province} · ${getCategoryLabel(category.value)}` : category.label}
                </span>
                <span className="block text-[14px] text-gray-500">
                  {(memberCounts[category.value] ?? 0)} {(memberCounts[category.value] ?? 0) === 1 ? 'member' : 'members'}
                  {userCategory === category.value ? ' · Your stream' : ''}
                  {category.status === 'archived' ? ' · Archived' : ''}
                </span>
              </span>
              <ChevronRight className="w-4 h-4 text-gray-300" strokeWidth={1.8} />
            </button>
          ))}
          {branch.byProvince && (
            <p className="px-4 py-3 text-[13px] text-gray-500">
              Existing PNP groups stay together under the current PNP group key. Choosing a province does not move members.
            </p>
          )}
        </div>
      )}

      {userCategory && isArchivedCategory(userCategory) && !section && (
        <button
          onClick={() => onSelectStream({ category: userCategory, branchId: 'existing', section: 'others' })}
          className="w-full bg-white rounded-2xl border border-black/[0.04] shadow-sm px-4 py-3 text-left min-h-[64px]"
        >
          <span className="block text-[16px] font-semibold">Your previous stream</span>
          <span className="block text-[14px] text-gray-500">{getCategoryLabel(userCategory)} · existing group stays available</span>
        </button>
      )}
    </div>
  );
}
