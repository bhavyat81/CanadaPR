'use client';

import { Suspense, useEffect, useMemo, useState } from 'react';
import { useRouter, useSearchParams } from 'next/navigation';
import { supabase } from '@/lib/supabase';
import { useAuth } from '@/components/AuthProvider';
import StreamBrowser from '@/components/StreamBrowser';
import PageLoader from '@/components/PageLoader';
import { MONTH_NAMES, formatMonth } from '@/lib/months';
import { getCategoryLabel } from '@/lib/categories';
import { chatHref, groupsHref, navigateBack, parentRoute } from '@/lib/navigation';
import { STREAM_SECTIONS, type StreamSectionId } from '@/lib/streams';
import { resolvePrimaryGroupKey } from '@/lib/primaryGroup';

const NON_EE_KEYS = ['pnp', 'quebec', 'startup', 'self-employed'];

function GroupsBrowser() {
  const { user, loading: authLoading, error: authError } = useAuth();
  const router = useRouter();
  const searchParams = useSearchParams();
  const section = (searchParams.get('section') || '') as StreamSectionId | '';
  const cat = searchParams.get('cat') || '';
  const year = searchParams.get('year') || '';

  const [userCategory, setUserCategory] = useState<string | null>(null);
  const [categoryCounts, setCategoryCounts] = useState<Record<string, number>>({});
  const [memberships, setMemberships] = useState<Set<string>>(new Set());
  const [monthCounts, setMonthCounts] = useState<Record<string, number>>({});
  const [years, setYears] = useState<number[]>([]);
  const [loadingData, setLoadingData] = useState(true);
  const [hasPrApplicationDate, setHasPrApplicationDate] = useState<boolean | null>(null);
  const [selectedDate, setSelectedDate] = useState('');
  const [savingDate, setSavingDate] = useState(false);
  const [saveDateError, setSaveDateError] = useState('');
  const [pendingMonth, setPendingMonth] = useState<string | null>(null);
  const [primaryKey, setPrimaryKey] = useState<string | null>(null);
  const [joining, setJoining] = useState(false);

  const activeCategory = section === 'non-express-entry' ? (cat || 'pnp') : cat;

  useEffect(() => {
    if (!authLoading && !authError && !user) router.push('/login');
  }, [user, authLoading, authError, router]);

  useEffect(() => {
    if (!user) return;
    const loadData = async () => {
      setLoadingData(true);
      const { data: profile } = await supabase.from('profiles').select('pr_category').eq('id', user.id).maybeSingle();
      setUserCategory(profile?.pr_category ?? null);
      const primaryResult = await supabase.from('profiles').select('primary_group_key').eq('id', user.id).maybeSingle();
      const storedPrimary = primaryResult.error ? null : primaryResult.data?.primary_group_key;

      const { data: journeyStep } = await supabase
        .from('journey_steps')
        .select('step_date')
        .eq('user_id', user.id)
        .eq('step_name', 'Filed PR Application')
        .maybeSingle();
      setHasPrApplicationDate(!!journeyStep?.step_date);

      const [{ data: profiles }, { data: mine }, { data: allMembers }] = await Promise.all([
        supabase.from('profiles').select('pr_category'),
        supabase.from('group_members').select('group_key, joined_at').eq('user_id', user.id),
        supabase.from('group_members').select('group_key'),
      ]);

      const counts: Record<string, number> = {};
      (profiles ?? []).forEach(({ pr_category }) => {
        if (pr_category) counts[pr_category] = (counts[pr_category] || 0) + 1;
      });
      setCategoryCounts(counts);
      setMemberships(new Set((mine ?? []).map((row) => row.group_key)));
      setPrimaryKey(resolvePrimaryGroupKey(storedPrimary, mine ?? []));

      const currentYear = new Date().getFullYear();
      const keys = section === 'non-express-entry' ? NON_EE_KEYS : activeCategory ? [activeCategory] : [];
      const foundYears = new Set<number>();
      const nextMonthCounts: Record<string, number> = {};
      (allMembers ?? []).forEach(({ group_key }) => {
        const colon = group_key.indexOf(':');
        if (colon === -1) return;
        const key = group_key.slice(0, colon);
        const month = group_key.slice(colon + 1);
        if (!keys.includes(key)) return;
        const groupYear = Number(month.slice(0, 4));
        if (groupYear) foundYears.add(groupYear);
        if (year && month.startsWith(`${year}-`) && (section !== 'non-express-entry' || key === activeCategory || !nextMonthCounts[month])) {
          nextMonthCounts[month] = (nextMonthCounts[month] || 0) + 1;
        }
      });
      const earliest = foundYears.size ? Math.min(...foundYears) : currentYear;
      const list: number[] = [];
      for (let value = currentYear; value >= earliest; value -= 1) list.push(value);
      if (list.length === 0) list.push(currentYear);
      setYears(list);
      setMonthCounts(nextMonthCounts);
      setLoadingData(false);
    };
    loadData();
  }, [user, section, activeCategory, year]);

  const handleSavePrDate = async () => {
    if (!user || !selectedDate) return;
    setSavingDate(true);
    setSaveDateError('');
    const { error } = await supabase.from('journey_steps').upsert({
      user_id: user.id,
      step_name: 'Filed PR Application',
      step_date: selectedDate,
    });
    setSavingDate(false);
    if (error) setSaveDateError('Failed to save your date. Please try again.');
    else setHasPrApplicationDate(true);
  };

  const openMonth = async (month: string, category: string) => {
    const key = `${category}:${month}`;
    if (memberships.has(key)) {
      router.push(chatHref(category, month));
      return;
    }
    setPendingMonth(month);
  };

  const confirmJoin = async () => {
    const category = monthCategory || activeCategory;
    if (!user || !pendingMonth || !category) return;
    setJoining(true);
    const key = `${category}:${pendingMonth}`;
    const { error } = await supabase.from('group_members').insert({ user_id: user.id, group_key: key });
    setJoining(false);
    if (error && error.code !== '23505') return;
    setPendingMonth(null);
    router.push(chatHref(category, pendingMonth));
  };

  const monthCategory = useMemo(() => {
    if (section !== 'non-express-entry' || !year) return activeCategory;
    const owned = [...memberships].find((key) => NON_EE_KEYS.some((prefix) => key.startsWith(`${prefix}:${year}-`)));
    return owned ? owned.split(':')[0] : 'pnp';
  }, [section, year, memberships, activeCategory]);

  if (authError) {
    return <div className="min-h-screen bg-[#F4F6F6] dark:bg-slate-900 flex items-center justify-center px-4 text-red-600">{authError}</div>;
  }
  if (authLoading || loadingData) return <PageLoader label="Loading groups…" />;

  if (!hasPrApplicationDate) {
    return (
      <div className="min-h-screen bg-[#F4F6F6] dark:bg-slate-900 flex items-center justify-center px-4 pb-[calc(76px+env(safe-area-inset-bottom))]">
        <div className="bg-white dark:bg-slate-800 rounded-2xl p-6 w-full max-w-md">
          <h2 className="text-xl font-bold mb-3">One quick step before joining</h2>
          <p className="text-sm text-gray-500 mb-4">Tell us when you submitted your PR application.</p>
          <input type="date" value={selectedDate} max={new Date().toISOString().split('T')[0]} onChange={(e) => setSelectedDate(e.target.value)} className="w-full min-h-[48px] border rounded-lg px-3 py-2 mb-4 bg-white dark:bg-slate-700 text-[16px]" />
          {saveDateError && <p className="text-sm text-red-600 mb-3">{saveDateError}</p>}
          <button onClick={handleSavePrDate} disabled={!selectedDate || savingDate} className="w-full min-h-[48px] rounded-full bg-red-600 text-white font-semibold disabled:opacity-50">Continue</button>
        </div>
      </div>
    );
  }

  const back = () => navigateBack(router, parentRoute('/groups/', searchParams.toString()));
  const showYears = section === 'non-express-entry' ? !year : !!cat && !year;
  const showMonths = !!year && (section === 'non-express-entry' || !!cat);

  return (
    <div className="min-h-screen bg-[#F4F6F6] dark:bg-slate-900 px-4 pt-4 pb-28 page-fade-in">
      <div className="max-w-md mx-auto space-y-4">
        {(section || cat || year) && (
          <button onClick={back} className="min-h-[44px] text-red-600 font-semibold">Back</button>
        )}
        <div>
          <h1 className="text-[28px] font-bold tracking-tight text-gray-900 dark:text-slate-100">
            {showMonths ? `${year} groups` : showYears ? 'Choose a year' : section ? STREAM_SECTIONS.find((item) => item.id === section)?.label : 'Groups'}
          </h1>
          <p className="text-[14px] text-gray-500 mt-1">
            {showMonths ? 'Pick a month to open that group.' : 'Choose a path, then a year and month.'}
          </p>
        </div>

        {!section && primaryKey && (
          <button
            onClick={() => {
              const colon = primaryKey.indexOf(':');
              if (colon === -1) return;
              router.push(chatHref(primaryKey.slice(0, colon), primaryKey.slice(colon + 1)));
            }}
            className="w-full bg-white dark:bg-slate-800 rounded-2xl border border-black/[0.04] shadow-sm px-4 py-3 text-left min-h-[68px]"
          >
            <span className="block text-[12px] font-semibold tracking-[0.12em] text-red-600">★ PRIMARY GROUP</span>
            <span className="block text-[16px] font-semibold text-gray-900 dark:text-slate-100 mt-1">
              {getCategoryLabel(primaryKey.split(':')[0])} · {formatMonth(primaryKey.split(':')[1] || '')}
            </span>
          </button>
        )}

        {!section && (
          <StreamBrowser
            memberCounts={categoryCounts}
            userCategory={userCategory}
            onSelectStream={(choice) => {
              if (choice.section === 'non-express-entry') {
                router.push(groupsHref({ section: 'non-express-entry' }));
                return;
              }
              router.push(groupsHref({ section: choice.section, branch: choice.branchId, cat: choice.category }));
            }}
          />
        )}

        {section && section !== 'non-express-entry' && !cat && (
          <StreamBrowser
            memberCounts={categoryCounts}
            userCategory={userCategory}
            initialSection={section}
            onSelectStream={(choice) => router.push(groupsHref({ section: choice.section, branch: choice.branchId, cat: choice.category }))}
          />
        )}

        {showYears && (
          <div className="bg-white dark:bg-slate-800 rounded-2xl overflow-hidden border border-black/[0.04] divide-y divide-gray-100 dark:divide-slate-700">
            {years.map((item) => (
              <button
                key={item}
                type="button"
                onClick={() => router.push(groupsHref({ section, cat: activeCategory || cat, year: String(item) }))}
                className="w-full min-h-[56px] px-4 text-left text-[16px] font-semibold text-gray-900 dark:text-slate-100"
              >
                {item}
              </button>
            ))}
          </div>
        )}

        {showMonths && (
          <div className="grid grid-cols-3 gap-2">
            {MONTH_NAMES.map((label, index) => {
              const month = `${year}-${String(index + 1).padStart(2, '0')}`;
              const count = monthCounts[month] || 0;
              return (
                <button
                  key={month}
                  type="button"
                  onClick={() => openMonth(month, monthCategory || activeCategory)}
                  className="min-h-[84px] rounded-2xl bg-white dark:bg-slate-800 border border-black/[0.04] px-2 py-3 text-center"
                >
                  <span className="block text-[14px] font-semibold text-gray-900 dark:text-slate-100">{label.slice(0, 3)}</span>
                  <span className="block text-[12px] text-gray-500 mt-1">{count} {count === 1 ? 'member' : 'members'}</span>
                </button>
              );
            })}
          </div>
        )}

        {activeCategory && showMonths && (
          <p className="text-[13px] text-gray-500">{getCategoryLabel(monthCategory || activeCategory)} · existing groups stay on their current keys.</p>
        )}
      </div>

      {pendingMonth && (
        <div className="fixed inset-0 z-[70] bg-black/40 flex items-end justify-center">
          <div className="bg-white dark:bg-slate-800 rounded-t-2xl w-full max-w-md p-5 pb-[calc(88px+env(safe-area-inset-bottom))]">
            <h2 className="text-[20px] font-bold">Join this group?</h2>
            <p className="text-[14px] text-gray-500 mt-2">You are not a member yet. Join to open the chat.</p>
            <div className="flex gap-3 mt-4">
              <button onClick={() => setPendingMonth(null)} className="flex-1 min-h-[48px] rounded-full bg-gray-100 dark:bg-slate-700 font-semibold">Cancel</button>
              <button onClick={confirmJoin} disabled={joining} className="flex-1 min-h-[48px] rounded-full bg-red-600 text-white font-semibold">
                {joining ? 'Joining…' : 'Join group'}
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}

export default function GroupsPage() {
  return (
    <Suspense fallback={<PageLoader label="Loading groups…" />}>
      <GroupsBrowser />
    </Suspense>
  );
}
