'use client';

import { useState, useEffect } from 'react';
import Image from 'next/image';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { supabase } from '@/lib/supabase';
import { useAuth } from '@/components/AuthProvider';
import { useKeyboardHeight } from '@/hooks/useKeyboardHeight';
import { getRememberedEmail, setRememberMe, setRememberedEmail } from '@/lib/authStorage';

export default function LoginPage() {
  const router = useRouter();
  const { user, loading, error: authError } = useAuth();
  const keyboardHeight = useKeyboardHeight();
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [rememberMe, setRememberMeChecked] = useState(true);
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState('');

  useEffect(() => {
    setEmail(getRememberedEmail());
  }, []);

  useEffect(() => {
    if (!loading && !authError && user) {
      router.replace('/welcome');
    }
  }, [user, loading, authError, router]);

  if (loading) {
    return (
      <div className="min-h-screen bg-gray-50 dark:bg-slate-900 flex items-center justify-center">
        <div className="text-gray-500 dark:text-slate-400 text-lg">Loading…</div>
      </div>
    );
  }

  if (!authError && user) {
    return null;
  }

  const handleLogin = async (e: React.FormEvent) => {
    e.preventDefault();
    setSubmitting(true);
    setError('');

    setRememberMe(rememberMe);
    setRememberedEmail(email);
    const { error } = await supabase.auth.signInWithPassword({ email, password });

    if (error) {
      setError(error.message);
      setSubmitting(false);
    } else {
      router.push('/welcome');
    }
  };

  return (
    <div className="min-h-screen bg-[#F4F6F6] dark:bg-slate-900 flex items-center justify-center px-4" style={{ paddingBottom: keyboardHeight }}>
      <div className="bg-white dark:bg-slate-800 rounded-2xl shadow-sm border border-black/[0.04] p-6 w-full max-w-md">
        <div className="text-center mb-8">
          <div className="flex justify-center mb-4">
            <Image src="/logo.png" alt="Canada Chat" width={96} height={96} className="shadow-lg rounded-2xl" />
          </div>
          <Link href="/" className="inline-flex min-h-[44px] items-center text-red-600 font-semibold mb-2">← Back</Link>
          <h1 className="text-2xl font-bold text-gray-800 dark:text-slate-100">Welcome Back</h1>
          <p className="text-gray-500 dark:text-slate-400 mt-1">Log in to your Canada Chat account</p>
        </div>

        {authError && (
          <div className="bg-red-50 dark:bg-red-900/20 border border-red-200 dark:border-red-700 text-red-700 dark:text-red-400 px-4 py-3 rounded-lg mb-6">
            ⚠️ {authError}
          </div>
        )}

        {error && (
          <div className="bg-red-50 dark:bg-red-900/20 border border-red-200 dark:border-red-700 text-red-700 dark:text-red-400 px-4 py-3 rounded-lg mb-6">
            {error}
          </div>
        )}

        <form onSubmit={handleLogin} className="space-y-5">
          <div>
            <label className="block text-sm font-medium text-gray-700 dark:text-slate-300 mb-1">Email</label>
            <input
              type="email"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              required
              className="w-full border border-gray-300 dark:border-slate-600 rounded-lg px-4 py-3 text-gray-900 dark:text-slate-100 bg-white dark:bg-slate-700 appearance-none focus:outline-none focus:ring-2 focus:ring-red-500 focus:border-transparent"
              placeholder="you@example.com"
              inputMode="email"
            />
          </div>
          <div>
            <label className="block text-sm font-medium text-gray-700 dark:text-slate-300 mb-1">Password</label>
            <input
              type="password"
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              required
              className="w-full border border-gray-300 dark:border-slate-600 rounded-lg px-4 py-3 text-gray-900 dark:text-slate-100 bg-white dark:bg-slate-700 appearance-none focus:outline-none focus:ring-2 focus:ring-red-500 focus:border-transparent"
              placeholder="••••••••"
            />
          </div>
          <div className="flex items-center justify-between gap-3">
            <label className="flex items-center gap-2 text-sm text-gray-600 dark:text-slate-300 min-h-[44px]">
              <input
                type="checkbox"
                checked={rememberMe}
                onChange={(e) => setRememberMeChecked(e.target.checked)}
                className="h-4 w-4 accent-red-600"
              />
              Remember me
            </label>
            <Link href="/forgot-password" className="text-sm text-red-600 font-medium min-h-[44px] inline-flex items-center">
              Forgot password?
            </Link>
          </div>
          <button
            type="submit"
            disabled={submitting}
            className="w-full bg-red-600 text-white py-3 rounded-lg font-semibold hover:bg-red-700 disabled:opacity-50 disabled:cursor-not-allowed transition-colors"
          >
            {submitting ? 'Logging in...' : 'Log In'}
          </button>
        </form>

        <p className="text-center text-gray-500 dark:text-slate-400 mt-6">
          Don&apos;t have an account?{' '}
          <Link href="/signup" className="text-red-600 font-medium hover:underline">
            Sign Up
          </Link>
        </p>
      </div>
    </div>
  );
}