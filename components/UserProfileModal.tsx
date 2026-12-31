'use client';

import { useState, useEffect, useRef } from 'react';
import { supabase } from '@/lib/supabase';
import { formatMonth } from '@/lib/months';
import { getCategoryLabel } from '@/lib/categories';
import StatusTimeline, { JourneyStep } from './StatusTimeline';
import { useRouter } from 'next/navigation';
import ReportModal from './ReportModal';
import PremiumBadge from './PremiumBadge';
import { loadPublicBadges } from '@/lib/premium';

const BLOCK_SUCCESS_DISPLAY_DURATION = 1500;

interface UserProfile {
  display_name: string;
  pr_month: string | null;
  pr_category: string | null;
  application_status: string | null;
}

interface UserProfileModalProps {
  userId: string;
  isOpen: boolean;
  onClose: () => void;
  currentUserId?: string;
  onBlockUser?: (blockedId: string) => void;
}

export default function UserProfileModal({ userId, isOpen, onClose, currentUserId, onBlockUser }: UserProfileModalProps) {
  const [profile, setProfile] = useState<UserProfile | null>(null);
  const [journeySteps, setJourneySteps] = useState<JourneyStep[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [blocking, setBlocking] = useState(false);
  const [blocked, setBlocked] = useState(false);
  const [blockError, setBlockError] = useState(false);
  const [dmError, setDmError] = useState('');
  const [reportOpen, setReportOpen] = useState(false);
  const [isPremium, setIsPremium] = useState(false);
  const router = useRouter();
  const closeTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);

  useEffect(() => {
    return () => {
      if (closeTimerRef.current) clearTimeout(closeTimerRef.current);
    };
  }, []);

  useEffect(() => {
    if (!isOpen) return;

    let cancelled = false;

    setLoading(true);
    setError(null);
    setProfile(null);
    setJourneySteps([]);
      setBlocked(false);
      setDmError('');
      setIsPremium(false);

    const load = async () => {
      const [profileResult, stepsResult] = await Promise.all([
        supabase
          .from('profiles')
          .select('display_name, pr_month, pr_category, application_status')
          .eq('id', userId)
          .single(),
        supabase
          .from('journey_steps')
          .select('step_name, step_date')
          .eq('user_id', userId),
      ]);

      if (cancelled) return;

      if (profileResult.error) {
        setError('Could not load user profile.');
        console.error('Failed to load profile:', profileResult.error);
      } else {
        setProfile(profileResult.data);
      }

      if (!stepsResult.error && stepsResult.data) {
        setJourneySteps(stepsResult.data);
      }

      const badges = await loadPublicBadges([userId]);
      if (!cancelled) setIsPremium(!!badges[userId]?.is_premium);

      setLoading(false);
    };

    load();

    return () => {
      cancelled = true;
    };
  }, [userId, isOpen]);

  const handleBlockUser = async () => {
    if (!currentUserId || blocking) return;
    setBlocking(true);
    setBlockError(false);

    const { error: blockError } = await supabase.from('blocks').insert({
      blocker_id: currentUserId,
      blocked_id: userId,
    });

    if (blockError && blockError.code !== '23505') {
      console.error('Failed to block user:', blockError);
      setBlockError(true);
      setBlocking(false);
      return;
    }

    // Also create a report so the developer is notified
    await supabase.from('reports').insert({
      reporter_id: currentUserId,
      reported_user_id: userId,
      reason: 'User blocked',
      status: 'pending',
    });

    setBlocked(true);
    setBlocking(false);
    onBlockUser?.(userId);
    closeTimerRef.current = setTimeout(onClose, BLOCK_SUCCESS_DISPLAY_DURATION);
  };

  if (!isOpen) return null;

  const categoryLabel = profile?.pr_category ? getCategoryLabel(profile.pr_category) : null;

  return (
    <div
      className="fixed inset-0 z-[70] flex items-center justify-center bg-black/50 px-4 pb-[calc(76px+env(safe-area-inset-bottom))]"
      onClick={onClose}
    >
      <div
        className="bg-white dark:bg-slate-800 rounded-2xl shadow-xl p-6 w-full max-w-sm mx-4 max-h-[90vh] overflow-y-auto"
        onClick={(e) => e.stopPropagation()}
      >
        {/* Avatar */}
        <div className="text-center mb-3">
          <div className="w-16 h-16 rounded-full bg-gray-200 dark:bg-slate-600 flex items-center justify-center text-3xl mx-auto">
            👤
          </div>
        </div>

        <div className="flex items-start justify-between mb-4">
          <div className="min-w-0 flex-1">
            {loading ? (
              <div className="h-5 w-32 bg-gray-200 dark:bg-slate-700 rounded animate-pulse" />
            ) : (
              <>
                <h2 className="text-lg font-bold text-gray-800 dark:text-slate-100 truncate">
                  @{profile?.display_name ?? 'Unknown User'}&apos;s PR Journey
                  {isPremium && <PremiumBadge compact />}
                </h2>
                {categoryLabel && (
                  <p className="text-sm text-gray-500 dark:text-slate-400 mt-0.5">{categoryLabel}</p>
                )}
              </>
            )}
          </div>
          <button
            onClick={onClose}
            className="text-gray-400 dark:text-slate-500 hover:text-gray-600 dark:hover:text-slate-300 text-xl leading-none ml-4"
            aria-label="Close"
          >
            ✕
          </button>
        </div>

        {loading ? (
          <div className="flex flex-col gap-3 mt-2">
            {[1, 2, 3, 4, 5].map((i) => (
              <div key={i} className="flex items-center gap-3">
                <div className="h-5 w-5 rounded-full bg-gray-200 dark:bg-slate-700 animate-pulse" />
                <div className="h-4 w-36 bg-gray-200 dark:bg-slate-700 rounded animate-pulse" />
              </div>
            ))}
          </div>
        ) : error ? (
          <p className="text-sm text-red-600 dark:text-red-400">{error}</p>
        ) : (
          <>
            {profile?.pr_month && (
              <p className="text-sm text-gray-600 dark:text-slate-400 mb-3">
                <span className="font-medium text-gray-700 dark:text-slate-300">Application Month:</span>{' '}
                {formatMonth(profile.pr_month)}
              </p>
            )}
            <StatusTimeline
              journeySteps={journeySteps}
              applicationStatus={profile?.application_status ?? ''}
            />

            {currentUserId && currentUserId !== userId && (
              <div className="mt-5 pt-4 border-t dark:border-slate-700">
                {blocked ? (
                  <p className="text-sm text-center text-gray-500 dark:text-slate-400">
                    ✅ User blocked. Their messages will no longer be visible to you.
                  </p>
                ) : (
                  <>
                    <button
                      onClick={async () => {
                        setDmError('');
                        const { data, error } = await supabase.rpc('start_dm_thread', { p_other_user_id: userId });
                        if (error) {
                          setDmError(/premium_required/i.test(error.message)
                            ? 'Premium members can start a new direct message. You can still reply if someone messages you.'
                            : error.message);
                          return;
                        }
                        onClose();
                        router.push(`/dm/?thread=${data}`);
                      }}
                      className="w-full py-2.5 mb-2 text-sm font-semibold text-white bg-red-600 rounded-xl"
                    >
                      Message
                    </button>
                    {dmError && <p className="mb-2 text-xs text-red-600 text-center">{dmError}</p>}
                    <button
                      onClick={() => setReportOpen(true)}
                      className="w-full py-2.5 mb-2 text-sm font-semibold text-gray-700 border border-gray-200 rounded-xl"
                    >
                      Report user
                    </button>
                    <button
                      onClick={handleBlockUser}
                      disabled={blocking}
                      className="w-full py-2.5 text-sm font-semibold text-red-600 dark:text-red-400 border border-red-200 dark:border-red-800 rounded-xl hover:bg-red-50 dark:hover:bg-red-900/20 transition-colors disabled:opacity-40"
                    >
                      {blocking ? 'Blocking...' : '🚫 Block User'}
                    </button>
                    {blockError && (
                      <p className="mt-2 text-xs text-red-600 dark:text-red-400 text-center">
                        Could not block user. Please try again.
                      </p>
                    )}
                  </>
                )}
              </div>
            )}
          </>
        )}
      </div>
      {reportOpen && currentUserId && (
        <ReportModal
          reporterId={currentUserId}
          reportedUserId={userId}
          messageId=""
          messageContent="Profile report"
          groupMonth="profile"
          reportType="user"
          onClose={() => setReportOpen(false)}
        />
      )}
    </div>
  );
}
