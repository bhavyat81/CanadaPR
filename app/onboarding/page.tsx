'use client';

import { useEffect, useState } from 'react';
import { useRouter } from 'next/navigation';
import { supabase } from '@/lib/supabase';
import { useAuth } from '@/components/AuthProvider';
import AvatarPickerModal from '@/components/AvatarPickerModal';
import UserAvatar from '@/components/UserAvatar';
import { generateMonths } from '@/lib/months';
import MonthYearPicker from '@/components/MonthYearPicker';
import { needsOnboarding } from '@/lib/onboarding';
import { buildGroupKey, getCategoryLabel } from '@/lib/categories';
import StreamBrowser from '@/components/StreamBrowser';
import TipsCarousel from '@/components/TipsCarousel';

const MONTHS = generateMonths();

export default function OnboardingPage() {
  const { user, loading: authLoading } = useAuth();
  const router = useRouter();
  const [step, setStep] = useState(1);
  const [displayName, setDisplayName] = useState('');
  const [avatar, setAvatar] = useState('dp:maple-leaf');
  const [pickerOpen, setPickerOpen] = useState(false);
  const [category, setCategory] = useState('');
  const [province, setProvince] = useState('');
  const [month, setMonth] = useState('');
  const [error, setError] = useState('');
  const [saving, setSaving] = useState(false);

  useEffect(() => {
    if (!authLoading && !user) router.push('/login');
  }, [user, authLoading, router]);

  useEffect(() => {
    if (!user) return;
    supabase
      .from('profiles')
      .select('display_name, pr_category, pr_month, onboarding_completed_at')
      .eq('id', user.id)
      .maybeSingle()
      .then(({ data }) => {
        if (data && !needsOnboarding(data)) router.replace('/welcome');
      });
  }, [user, router]);

  const finish = async () => {
    if (!user) return;
    setSaving(true);
    setError('');
    const payload: Record<string, string> = {
      id: user.id,
      display_name: displayName.trim(),
      pr_category: category,
      pr_month: month,
      avatar,
      onboarding_completed_at: new Date().toISOString(),
    };
    if (category === 'pnp' && province) payload.pnp_province = province;
    payload.primary_group_key = buildGroupKey(category, month);

    let { error: profileError } = await supabase.from('profiles').upsert(payload);
    if (profileError && /primary_group_key/i.test(profileError.message)) {
      delete payload.primary_group_key;
      ({ error: profileError } = await supabase.from('profiles').upsert(payload));
    }
    if (profileError) {
      setError(profileError.message);
      setSaving(false);
      return;
    }

    const groupKey = buildGroupKey(category, month);
    const { error: joinError } = await supabase.from('group_members').upsert(
      { user_id: user.id, group_key: groupKey },
      { onConflict: 'user_id,group_key' }
    );
    if (joinError && joinError.code !== '23505') {
      setError(joinError.message);
      setSaving(false);
      return;
    }
    setStep(5);
    setSaving(false);
  };

  if (authLoading || !user) {
    return <div className="min-h-screen flex items-center justify-center text-gray-500">Loading…</div>;
  }

  return (
    <div className="min-h-screen bg-[#F4F6F6] dark:bg-slate-900 px-4 pt-6 pb-[calc(28px+env(safe-area-inset-bottom))]">
      <div className="max-w-md mx-auto">
        {step < 5 && (
          <button
            type="button"
            onClick={() => (step > 1 ? setStep(step - 1) : router.push('/welcome/'))}
            className="min-h-[44px] text-red-600 font-semibold"
          >
            ← Back
          </button>
        )}
        <p className="text-[13px] text-gray-500 mb-1">Step {step} of 4</p>
        <h1 className="text-[32px] font-bold tracking-tight text-gray-900 dark:text-slate-100 mb-5">
          {step === 1 && 'Your profile'}
          {step === 2 && 'Your stream'}
          {step === 3 && 'Your month'}
          {step === 4 && 'Join your group'}
          {step === 5 && 'A few tips'}
        </h1>

        {step === 1 && (
          <div className="bg-white dark:bg-slate-800 rounded-2xl p-5 shadow-sm space-y-4">
            <button onClick={() => setPickerOpen(true)} className="mx-auto block" aria-label="Choose avatar">
              <UserAvatar avatar={avatar} userId={user.id} size={88} />
            </button>
            <input
              value={displayName}
              onChange={(e) => setDisplayName(e.target.value)}
              placeholder="Display name"
              className="w-full border border-gray-300 rounded-xl px-4 py-3"
            />
            <button
              disabled={!displayName.trim()}
              onClick={() => setStep(2)}
              className="w-full min-h-[48px] bg-red-600 text-white rounded-full font-semibold disabled:opacity-50"
            >
              Continue
            </button>
          </div>
        )}

        {step === 2 && (
          <div className="space-y-3">
            {category ? (
              <div className="bg-white dark:bg-slate-800 rounded-2xl p-5 shadow-sm border border-black/[0.04] space-y-3">
                <p className="text-[14px] text-gray-500">Selected stream</p>
                <p className="text-[18px] font-bold text-gray-900">{province ? `${province} · ` : ''}{getCategoryLabel(category)}</p>
                <button onClick={() => { setCategory(''); setProvince(''); }} className="min-h-[44px] text-red-600 font-semibold">Change stream</button>
                <button
                  onClick={() => setStep(3)}
                  className="w-full min-h-[48px] bg-red-600 text-white rounded-full font-semibold"
                >
                  Continue
                </button>
              </div>
            ) : (
              <StreamBrowser
                onSelectStream={(choice) => {
                  setCategory(choice.category);
                  setProvince(choice.province ?? '');
                }}
              />
            )}
          </div>
        )}

        {step === 3 && (
          <div className="bg-white dark:bg-slate-800 rounded-2xl p-5 shadow-sm space-y-3">
            <MonthYearPicker value={month} onChange={setMonth} />
            <button disabled={!month} onClick={() => setStep(4)} className="w-full min-h-[48px] bg-red-600 text-white rounded-full font-semibold disabled:opacity-50">
              Continue
            </button>
          </div>
        )}

        {step === 5 && (
          <div className="space-y-3">
            <TipsCarousel onDone={() => router.replace('/welcome')} />
            <button onClick={() => router.push('/help')} className="w-full min-h-[44px] text-red-600 font-semibold">How to use the app</button>
          </div>
        )}

        {step === 4 && (
          <div className="bg-white dark:bg-slate-800 rounded-2xl p-5 shadow-sm space-y-4">
            <p className="text-[15px] text-gray-700 dark:text-slate-200">
              We will add you to the {MONTHS.find((item) => item.value === month)?.label} group for your stream.
            </p>
            {error && <p className="text-sm text-red-600">{error}</p>}
            <button onClick={finish} disabled={saving} className="w-full min-h-[48px] bg-red-600 text-white rounded-full font-semibold disabled:opacity-50">
              {saving ? 'Joining…' : 'Join group and go Home'}
            </button>
          </div>
        )}
      </div>

      {pickerOpen && (
        <AvatarPickerModal
          currentAvatar={avatar}
          userId={user.id}
          onSelect={(value) => {
            setAvatar(value);
            setPickerOpen(false);
          }}
          onCancel={() => setPickerOpen(false)}
        />
      )}
    </div>
  );
}
