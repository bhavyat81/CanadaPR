'use client';

import { useState, useEffect } from 'react';
import { useRouter } from 'next/navigation';
import { supabase } from '@/lib/supabase';
import { useAuth } from '@/components/AuthProvider';
import StreamBrowser from '@/components/StreamBrowser';

interface CategoryCounts {
  [category: string]: number;
}

export default function GroupsPage() {
  const { user, loading: authLoading, error: authError } = useAuth();
  const router = useRouter();
  const [userCategory, setUserCategory] = useState<string | null>(null);
  const [categoryCounts, setCategoryCounts] = useState<CategoryCounts>({});
  const [loadingData, setLoadingData] = useState(true);
  const [hasPrApplicationDate, setHasPrApplicationDate] = useState<boolean | null>(null);
  const [selectedDate, setSelectedDate] = useState('');
  const [savingDate, setSavingDate] = useState(false);
  const [saveDateError, setSaveDateError] = useState('');

  useEffect(() => {
    if (!authLoading && !authError && !user) {
      router.push('/login');
    }
  }, [user, authLoading, authError, router]);

  useEffect(() => {
    if (!user) return;

    const loadData = async () => {
      setLoadingData(true);

      const { data: profile } = await supabase
        .from('profiles')
        .select('pr_category')
        .eq('id', user.id)
        .single();

      setUserCategory(profile?.pr_category ?? null);

      const { data: journeyStep } = await supabase
        .from('journey_steps')
        .select('step_date')
        .eq('user_id', user.id)
        .eq('step_name', 'Filed PR Application')
        .maybeSingle();

      setHasPrApplicationDate(!!(journeyStep?.step_date));

      const { data: profiles } = await supabase
        .from('profiles')
        .select('pr_category');

      if (profiles) {
        const counts: CategoryCounts = {};
        profiles.forEach(({ pr_category }) => {
          if (pr_category) {
            counts[pr_category] = (counts[pr_category] || 0) + 1;
          }
        });
        setCategoryCounts(counts);
      }

      setLoadingData(false);
    };

    loadData();
  }, [user]);

  const handleSavePrDate = async () => {
    if (!user || !selectedDate) return;
    setSavingDate(true);
    setSaveDateError('');
    const { error } = await supabase
      .from('journey_steps')
      .upsert({ user_id: user.id, step_name: 'Filed PR Application', step_date: selectedDate });
    setSavingDate(false);
    if (error) {
      setSaveDateError('Failed to save your date. Please try again.');
    } else {
      setHasPrApplicationDate(true);
    }
  };

  if (authError) {
    return (
      <div className="min-h-screen bg-[#F4F6F6] dark:bg-slate-900 flex items-center justify-center px-4">
        <div className="text-center max-w-sm">
          <p className="text-red-600 dark:text-red-400 font-semibold mb-2">Connection Error</p>
          <p className="text-gray-500 dark:text-slate-400 text-sm mb-4">{authError}</p>
          <button
            onClick={() => window.location.reload()}
            className="bg-red-600 text-white px-6 py-2 rounded-full font-semibold"
          >
            Retry
          </button>
        </div>
      </div>
    );
  }

  if (authLoading || loadingData) {
    return (
      <div className="min-h-screen bg-[#F4F6F6] dark:bg-slate-900 flex items-center justify-center">
        <div className="flex flex-col items-center gap-3">
          <div className="h-9 w-9 rounded-full border-2 border-red-200 border-t-red-600 animate-spin" />
          <div className="text-gray-500 dark:text-slate-400">Loading groups...</div>
        </div>
      </div>
    );
  }

  if (!hasPrApplicationDate) {
    return (
      <div className="min-h-screen bg-[#F4F6F6] dark:bg-slate-900 flex items-center justify-center px-4">
        <div className="bg-white dark:bg-slate-800 rounded-2xl shadow-sm border border-black/[0.04] p-6 w-full max-w-md text-center">
          <h2 className="text-xl font-bold text-gray-800 dark:text-slate-100 mb-3">One quick step before joining</h2>
          <p className="text-gray-600 dark:text-slate-400 mb-6">
            Before joining a group, please tell us when you submitted your PR application. This helps us show accurate PR journey data for all members.
          </p>
          <label className="block text-sm font-medium text-gray-700 dark:text-slate-300 mb-2 text-left">
            When did you submit your PR application?
          </label>
          <input
            type="date"
            value={selectedDate}
            max={new Date().toISOString().split('T')[0]}
            onChange={(e) => setSelectedDate(e.target.value)}
            className="w-full border border-gray-300 dark:border-slate-600 rounded-lg px-3 py-2 mb-4 bg-white dark:bg-slate-700 text-gray-800 dark:text-slate-100"
          />
          {saveDateError && (
            <p className="text-red-600 dark:text-red-400 text-sm mb-3">{saveDateError}</p>
          )}
          <button
            onClick={handleSavePrDate}
            disabled={!selectedDate || savingDate}
            className="w-full bg-red-600 text-white py-3 rounded-full font-semibold disabled:opacity-50"
          >
            {savingDate ? 'Saving...' : 'Continue'}
          </button>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-[#F4F6F6] dark:bg-slate-900 px-4 pt-4 pb-28 page-fade-in">
      <div className="max-w-md mx-auto space-y-4">
        <div>
          <h1 className="text-[28px] font-bold tracking-tight text-gray-900 dark:text-slate-100">Groups</h1>
          <p className="text-[14px] text-gray-500 mt-1">Choose a path, then your stream and application month.</p>
        </div>
        <StreamBrowser
          memberCounts={categoryCounts}
          userCategory={userCategory}
          onSelectStream={(choice) => {
            const params = new URLSearchParams({ cat: choice.category });
            if (choice.province) params.set('province', choice.province);
            router.push(`/groups/category?${params.toString()}`);
          }}
        />
      </div>
    </div>
  );
}
