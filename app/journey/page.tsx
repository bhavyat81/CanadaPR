'use client';

import { useEffect, useState } from 'react';
import { useRouter } from 'next/navigation';
import { supabase } from '@/lib/supabase';
import { useAuth } from '@/components/AuthProvider';
import { JOURNEY_GLOSSARY, JOURNEY_GUIDE } from '@/lib/journeyGuide';
import { navigateBack, parentRoute } from '@/lib/navigation';
import { DISCLAIMER_TEXT } from '@/lib/disclaimer';

export default function JourneyGuidePage() {
  const { user } = useAuth();
  const router = useRouter();
  const [marked, setMarked] = useState<Record<string, string>>({});
  const [message, setMessage] = useState('');

  useEffect(() => {
    if (!user) return;
    supabase.from('journey_steps').select('step_name, step_date').eq('user_id', user.id).then(({ data }) => {
      const next: Record<string, string> = {};
      (data ?? []).forEach((row) => {
        if (row.step_date) next[row.step_name] = row.step_date;
      });
      setMarked(next);
    });
  }, [user]);

  const markStage = async (milestone: string) => {
    if (!user) {
      router.push('/login/');
      return;
    }
    const today = new Date().toISOString().slice(0, 10);
    const { error } = await supabase.from('journey_steps').upsert(
      { user_id: user.id, step_name: milestone, step_date: today },
      { onConflict: 'user_id,step_name' }
    );
    if (error) {
      setMessage('Could not save this stage. Try again from Profile.');
      return;
    }
    setMarked((prev) => ({ ...prev, [milestone]: today }));
    setMessage(`Marked ${milestone} as today.`);
  };

  return (
    <div className="min-h-screen bg-[#F4F6F6] dark:bg-slate-900 px-4 pt-4 pb-28 page-fade-in">
      <div className="max-w-md mx-auto space-y-4">
        <button onClick={() => navigateBack(router, parentRoute('/journey/', ''))} className="min-h-[44px] text-red-600 font-semibold">Back</button>
        <div>
          <p className="text-[12px] font-semibold tracking-[0.12em] text-gray-400">YOUR PR JOURNEY</p>
          <h1 className="text-[28px] font-bold tracking-tight text-gray-900 dark:text-slate-100">Your PR journey explained</h1>
          <p className="text-[14px] text-gray-500 mt-2">A plain-English outline of common stages. Processing times vary, and this is not legal advice.</p>
        </div>

        <div className="relative pl-6">
          <div className="absolute left-[11px] top-2 bottom-2 w-0.5 bg-red-100 dark:bg-red-950" />
          {JOURNEY_GUIDE.map((stage) => {
            const done = !!marked[stage.milestone];
            return (
              <section key={stage.id} className="relative mb-4">
                <span className={`absolute -left-6 top-5 w-3.5 h-3.5 rounded-full border-2 ${done ? 'bg-red-600 border-red-600' : 'bg-white dark:bg-slate-900 border-red-300'}`} />
                <div className="bg-white dark:bg-slate-800 rounded-2xl border border-black/[0.04] shadow-sm p-4">
                  <div className="flex items-start justify-between gap-3">
                    <h2 className="text-[17px] font-bold text-gray-900 dark:text-slate-100">{stage.title}</h2>
                    <span className={`text-[11px] font-semibold rounded-full px-2 py-1 ${done ? 'bg-red-50 text-red-700' : 'bg-gray-100 dark:bg-slate-700 text-gray-500'}`}>
                      {done ? 'Marked' : 'Not marked'}
                    </span>
                  </div>
                  <p className="text-[14px] text-gray-600 dark:text-slate-300 mt-2">{stage.what}</p>
                  <p className="text-[14px] text-gray-600 dark:text-slate-300 mt-2"><span className="font-semibold">What you do: </span>{stage.youDo}</p>
                  <p className="text-[14px] text-gray-600 dark:text-slate-300 mt-2"><span className="font-semibold">Typical next step: </span>{stage.next}</p>
                  <p className="text-[12px] text-gray-400 mt-2">Terms: {stage.terms.join(', ')}</p>
                  <p className="text-[12px] text-gray-500 mt-1">Matching milestone: {stage.milestone}</p>
                  <button onClick={() => markStage(stage.milestone)} className="mt-3 min-h-[44px] text-[14px] font-semibold text-red-600">
                    Mark this as my current stage
                  </button>
                </div>
              </section>
            );
          })}
        </div>

        {message && <p className="text-[13px] text-gray-600">{message}</p>}

        <section className="bg-white dark:bg-slate-800 rounded-2xl border border-black/[0.04] p-4">
          <h2 className="text-[18px] font-bold mb-3">Glossary</h2>
          <div className="space-y-3">
            {JOURNEY_GLOSSARY.map((item) => (
              <div key={item.term}>
                <p className="text-[14px] font-semibold">{item.term}</p>
                <p className="text-[13px] text-gray-500">{item.meaning}</p>
              </div>
            ))}
          </div>
        </section>

        <p className="text-[12px] text-gray-500 leading-relaxed">
          {DISCLAIMER_TEXT} Official information is on{' '}
          <a className="text-red-600 underline" href="https://www.canada.ca/en/immigration-refugees-citizenship.html" target="_blank" rel="noopener noreferrer">canada.ca</a>.
        </p>
      </div>
    </div>
  );
}
