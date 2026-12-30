'use client';

import { useEffect, useState } from 'react';
import { supabase } from '@/lib/supabase';
import { useAuth } from '@/components/AuthProvider';
import { DISCLAIMER_TEXT } from '@/lib/disclaimer';

export default function DisclaimerGate({ children }: { children: React.ReactNode }) {
  const { user, loading } = useAuth();
  const [needsAck, setNeedsAck] = useState(false);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState('');

  useEffect(() => {
    if (loading || !user) {
      setNeedsAck(false);
      return;
    }

    let cancelled = false;
    const check = async () => {
      const { data, error: loadError } = await supabase
        .from('profiles')
        .select('disclaimer_accepted_at')
        .eq('id', user.id)
        .maybeSingle();

      if (cancelled) return;
      // If the additive column is not migrated yet, do not block the current app.
      if (loadError || !data) {
        setNeedsAck(false);
        return;
      }
      setNeedsAck(!data.disclaimer_accepted_at);
    };

    check();
    return () => {
      cancelled = true;
    };
  }, [user, loading]);

  const handleAccept = async () => {
    if (!user) return;
    setSaving(true);
    setError('');
    const { error: saveError } = await supabase
      .from('profiles')
      .update({ disclaimer_accepted_at: new Date().toISOString() })
      .eq('id', user.id);

    if (saveError) {
      setError('Could not save. Please try again.');
      setSaving(false);
      return;
    }
    setNeedsAck(false);
    setSaving(false);
  };

  return (
    <>
      {children}
      {needsAck && (
        <div className="fixed inset-0 z-[70] flex items-center justify-center bg-black/60 px-4">
          <div className="bg-white dark:bg-slate-800 rounded-2xl shadow-2xl w-full max-w-sm p-6">
            <h2 className="text-xl font-bold text-gray-800 dark:text-slate-100 mb-3">Please read this first</h2>
            <p className="text-sm text-gray-700 dark:text-slate-300 leading-relaxed mb-5">{DISCLAIMER_TEXT}</p>
            {error && <p className="text-xs text-red-600 mb-3">{error}</p>}
            <button
              onClick={handleAccept}
              disabled={saving}
              className="w-full py-3 bg-red-600 text-white font-semibold rounded-xl hover:bg-red-700 disabled:opacity-50"
            >
              {saving ? 'Saving…' : 'I understand'}
            </button>
          </div>
        </div>
      )}
    </>
  );
}
