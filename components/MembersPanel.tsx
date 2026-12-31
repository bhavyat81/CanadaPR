'use client';

import { useEffect, useState } from 'react';
import UserProfileModal from './UserProfileModal';
import UserAvatar from './UserAvatar';
import PremiumBadge from './PremiumBadge';
import { loadPublicBadges } from '@/lib/premium';

interface Member {
  id: string;
  display_name: string;
  avatar_emoji?: string;
  role?: string;
}

interface MembersPanelProps {
  members: Member[];
}

export default function MembersPanel({ members }: MembersPanelProps) {
  const [expanded, setExpanded] = useState(false);
  const [selectedUserId, setSelectedUserId] = useState<string | null>(null);
  const [premiumIds, setPremiumIds] = useState<Record<string, boolean>>({});

  useEffect(() => {
    loadPublicBadges(members.map((member) => member.id)).then((badges) => {
      const next: Record<string, boolean> = {};
      Object.entries(badges).forEach(([id, badge]) => {
        next[id] = badge.is_premium;
      });
      setPremiumIds(next);
    });
  }, [members]);

  const sorted = [...members].sort((a, b) =>
    a.display_name.localeCompare(b.display_name)
  );

  return (
    <>
      <div className="relative">
        <button
          onClick={() => setExpanded((v) => !v)}
          className="text-sm font-medium text-gray-600 dark:text-slate-300 hover:text-red-600 dark:hover:text-red-400 transition-colors flex items-center gap-1 flex-shrink-0"
          aria-label="Members"
        >
          👥 {members.length}
        </button>

        {expanded && (
          <div className="absolute right-0 top-full mt-1 w-64 bg-white dark:bg-slate-800 rounded-xl shadow-xl border border-gray-200 dark:border-slate-700 z-40 overflow-hidden">
            <div className="px-4 py-3 border-b border-gray-100 dark:border-slate-700 bg-gray-50 dark:bg-slate-700/50">
              <p className="text-sm font-semibold text-gray-700 dark:text-slate-200">
                {members.length} applicant{members.length !== 1 ? 's' : ''} in this group
              </p>
            </div>
            <div className="max-h-64 overflow-y-auto">
              {sorted.length === 0 ? (
                <p className="text-sm text-gray-400 dark:text-slate-500 px-4 py-3">No members yet</p>
              ) : (
                sorted.map((member) => (
                  <button
                    key={member.id}
                    onClick={() => {
                      setExpanded(false);
                      setSelectedUserId(member.id);
                    }}
                    className="w-full text-left px-4 py-2.5 hover:bg-red-50 dark:hover:bg-slate-700 transition-colors flex items-center gap-2"
                  >
                    <UserAvatar avatar={member.avatar_emoji} userId={member.id} role={member.role} size={28} />
                    <span className="text-sm font-medium text-gray-800 dark:text-slate-100 truncate">
                      {member.display_name}
                    </span>
                    {premiumIds[member.id] && <PremiumBadge compact />}
                    {(member.role === 'admin' || member.role === 'creator_admin') && (
                      <span className="text-[10px] bg-red-600 text-white rounded-full px-1.5 py-0.5">Admin</span>
                    )}
                  </button>
                ))
              )}
            </div>
          </div>
        )}
      </div>

      {selectedUserId && (
        <UserProfileModal
          userId={selectedUserId}
          isOpen={true}
          onClose={() => setSelectedUserId(null)}
        />
      )}
    </>
  );
}
