'use client';

import { useState } from 'react';
import { AVATAR_OPTIONS, DP_AVATARS } from '@/lib/avatars';
import UserAvatar from './UserAvatar';

interface AvatarPickerModalProps {
  currentAvatar: string;
  userId: string;
  onSelect: (avatar: string) => void;
  onCancel: () => void;
}

export default function AvatarPickerModal({ currentAvatar, userId, onSelect, onCancel }: AvatarPickerModalProps) {
  const [selected, setSelected] = useState(currentAvatar || 'emoji:🍁');

  return (
    <div className="fixed inset-0 bg-black/60 flex flex-col items-center justify-end z-[70]" onClick={onCancel}>
      <div
        className="bg-white dark:bg-slate-800 rounded-t-2xl w-full max-w-lg shadow-xl flex flex-col pb-[calc(76px+env(safe-area-inset-bottom))]"
        style={{ maxHeight: '80vh' }}
        onClick={(e) => e.stopPropagation()}
      >
        <div className="flex items-center justify-between px-4 py-3 border-b border-gray-100 dark:border-slate-700">
          <h3 className="text-base font-semibold text-gray-800 dark:text-slate-100">Choose avatar</h3>
          <button onClick={onCancel} className="min-h-[44px] min-w-[44px] text-gray-400" aria-label="Close">✕</button>
        </div>

        <div className="overflow-y-auto flex-1 p-4 space-y-4">
          <div>
            <p className="text-sm font-semibold text-gray-700 dark:text-slate-200 mb-2">Illustrations</p>
            <div className="grid grid-cols-4 gap-3">
              {DP_AVATARS.map((dp) => {
                const value = `dp:${dp.id}`;
                return (
                  <button
                    key={dp.id}
                    onClick={() => setSelected(value)}
                    className={`min-h-[72px] rounded-2xl flex flex-col items-center justify-center gap-1 ${
                      selected === value ? 'ring-2 ring-red-600 bg-red-50' : 'bg-gray-50'
                    }`}
                    aria-label={dp.label}
                  >
                    <UserAvatar avatar={value} userId={userId} size={44} />
                    <span className="text-[10px] text-gray-500">{dp.label}</span>
                  </button>
                );
              })}
            </div>
          </div>

          <div>
            <p className="text-sm font-semibold text-gray-700 dark:text-slate-200 mb-2">Emoji</p>
            <div className="grid grid-cols-8 gap-2">
              {AVATAR_OPTIONS.map((emoji) => {
                const value = `emoji:${emoji}`;
                return (
                  <button
                    key={emoji}
                    onClick={() => setSelected(value)}
                    className={`aspect-square min-h-[44px] rounded-xl text-2xl ${
                      selected === value ? 'ring-2 ring-red-600 bg-red-50' : 'bg-gray-50'
                    }`}
                    aria-label={`Select ${emoji}`}
                  >
                    {emoji}
                  </button>
                );
              })}
            </div>
          </div>
        </div>

        <div className="flex gap-3 p-4 border-t border-gray-100 dark:border-slate-700">
          <button onClick={onCancel} className="flex-1 min-h-[44px] border border-gray-300 rounded-xl font-semibold">Cancel</button>
          <button onClick={() => onSelect(selected)} className="flex-1 min-h-[44px] bg-red-600 text-white rounded-xl font-semibold">Select</button>
        </div>
      </div>
    </div>
  );
}
