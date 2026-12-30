'use client';

import { useState } from 'react';
import Link from 'next/link';
import { supabase } from '@/lib/supabase';
import { isNativeCapacitor } from '@/lib/capacitor';

export default function ForgotPasswordPage() {
  const [email, setEmail] = useState('');
  const [message, setMessage] = useState('');
  const [error, setError] = useState('');
  const [submitting, setSubmitting] = useState(false);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setSubmitting(true);
    setError('');
    setMessage('');
    const redirectTo = isNativeCapacitor()
      ? 'canadachat://reset-password'
      : `${window.location.origin}/reset-password/`;
    const { error: resetError } = await supabase.auth.resetPasswordForEmail(email, { redirectTo });
    setSubmitting(false);
    if (resetError) {
      setError(resetError.message);
      return;
    }
    setMessage('If that email has an account, a reset link is on its way.');
  };

  return (
    <div className="min-h-screen bg-[#F2F2F7] dark:bg-slate-900 flex items-center justify-center px-4">
      <div className="bg-white dark:bg-slate-800 rounded-2xl shadow-lg p-8 w-full max-w-md">
        <h1 className="text-2xl font-bold text-gray-900 dark:text-slate-100 mb-2">Forgot password?</h1>
        <p className="text-sm text-gray-500 dark:text-slate-400 mb-6">Enter your email and we will send a reset link.</p>
        <form onSubmit={handleSubmit} className="space-y-4">
          <input
            type="email"
            required
            value={email}
            onChange={(e) => setEmail(e.target.value)}
            placeholder="you@example.com"
            className="w-full border border-gray-300 dark:border-slate-600 rounded-lg px-4 py-3 bg-white dark:bg-slate-700"
          />
          {error && <p className="text-sm text-red-600">{error}</p>}
          {message && <p className="text-sm text-green-700">{message}</p>}
          <button type="submit" disabled={submitting} className="w-full min-h-[44px] bg-red-600 text-white rounded-xl font-semibold disabled:opacity-50">
            {submitting ? 'Sending…' : 'Send reset link'}
          </button>
        </form>
        <Link href="/login" className="block text-center text-sm text-red-600 font-medium mt-5">Back to log in</Link>
      </div>
    </div>
  );
}
