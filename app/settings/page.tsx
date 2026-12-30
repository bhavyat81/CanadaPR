'use client';

import { useEffect, useState } from 'react';
import { useRouter } from 'next/navigation';
import { supabase } from '@/lib/supabase';
import { useAuth } from '@/components/AuthProvider';
import PageLoader from '@/components/PageLoader';
import { DISCLAIMER_TEXT } from '@/lib/disclaimer';
import { getNotificationsEnabled, setNotificationsEnabled } from '@/lib/pushNotifications';
import { isAllowlistedAdminEmail } from '@/lib/admin';

export default function SettingsPage() {
  const { user, loading: authLoading } = useAuth();
  const router = useRouter();
  const [notificationsOn, setNotificationsOn] = useState(false);
  const [savingNotifications, setSavingNotifications] = useState(false);
  const [notificationMessage, setNotificationMessage] = useState('');
  const [currentPassword, setCurrentPassword] = useState('');
  const [newPassword, setNewPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [passwordMessage, setPasswordMessage] = useState('');
  const [passwordError, setPasswordError] = useState('');
  const [savingPassword, setSavingPassword] = useState(false);
  const [isAdmin, setIsAdmin] = useState(false);

  useEffect(() => {
    if (!authLoading && !user) router.push('/login');
  }, [user, authLoading, router]);

  useEffect(() => {
    if (!user) return;
    getNotificationsEnabled(user.id).then(setNotificationsOn);
    supabase.rpc('is_app_admin').then(({ data, error }) => {
      if (!error) setIsAdmin(!!data);
      else setIsAdmin(isAllowlistedAdminEmail(user.email));
    });
  }, [user]);

  const handleToggleNotifications = async () => {
    if (!user) return;
    setSavingNotifications(true);
    setNotificationMessage('');
    const next = !notificationsOn;
    const ok = await setNotificationsEnabled(user.id, next);
    if (ok) {
      setNotificationsOn(next);
      setNotificationMessage(next ? 'Notifications are on for your groups.' : 'Notifications are off.');
    } else {
      setNotificationMessage('Could not save this setting yet. If you just updated the app, run the v2 database migration first.');
    }
    setSavingNotifications(false);
  };

  const handleChangePassword = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!user?.email) return;
    setPasswordError('');
    setPasswordMessage('');

    if (newPassword.length < 6) {
      setPasswordError('New password must be at least 6 characters.');
      return;
    }
    if (newPassword !== confirmPassword) {
      setPasswordError('New passwords do not match.');
      return;
    }

    setSavingPassword(true);
    const { error: signInError } = await supabase.auth.signInWithPassword({
      email: user.email,
      password: currentPassword,
    });
    if (signInError) {
      setPasswordError('Current password is incorrect.');
      setSavingPassword(false);
      return;
    }

    const { error } = await supabase.auth.updateUser({ password: newPassword });
    setSavingPassword(false);
    if (error) {
      setPasswordError(error.message);
      return;
    }
    setCurrentPassword('');
    setNewPassword('');
    setConfirmPassword('');
    setPasswordMessage('Password updated.');
  };

  const handleLogout = async () => {
    await supabase.auth.signOut();
    router.push('/');
  };

  if (authLoading || !user) return <PageLoader label="Loading settings…" />;

  return (
    <div className="min-h-screen bg-[#F2F2F7] dark:bg-slate-900 px-4 pt-4 pb-28 page-fade-in">
      <div className="max-w-md mx-auto space-y-4">
        <h1 className="text-[34px] leading-tight font-bold tracking-tight text-gray-900 dark:text-slate-100">Settings</h1>

        <section className="bg-white dark:bg-slate-800 rounded-2xl p-5 shadow-sm border border-gray-100 dark:border-slate-700">
          <h2 className="font-semibold text-gray-800 dark:text-slate-100 mb-2">Notifications</h2>
          <p className="text-sm text-gray-500 dark:text-slate-400 mb-4">
            Get updates when someone posts in a group you joined. Existing accounts stay off until you turn this on.
          </p>
          <button
            onClick={handleToggleNotifications}
            disabled={savingNotifications}
            className={`w-full py-3 rounded-xl font-semibold ${
              notificationsOn ? 'bg-red-600 text-white' : 'bg-gray-100 dark:bg-slate-700 text-gray-800 dark:text-slate-100'
            }`}
          >
            {savingNotifications ? 'Saving…' : notificationsOn ? 'Notifications: On' : 'Notifications: Off'}
          </button>
          {notificationMessage && (
            <p className="text-xs text-gray-500 dark:text-slate-400 mt-2">{notificationMessage}</p>
          )}
        </section>

        <section className="bg-white dark:bg-slate-800 rounded-2xl p-5 shadow-sm border border-gray-100 dark:border-slate-700">
          <h2 className="font-semibold text-gray-800 dark:text-slate-100 mb-3">Change password</h2>
          <form onSubmit={handleChangePassword} className="space-y-3">
            <input
              type="password"
              value={currentPassword}
              onChange={(e) => setCurrentPassword(e.target.value)}
              placeholder="Current password"
              required
              className="w-full border border-gray-300 dark:border-slate-600 rounded-lg px-3 py-2 bg-white dark:bg-slate-700"
            />
            <input
              type="password"
              value={newPassword}
              onChange={(e) => setNewPassword(e.target.value)}
              placeholder="New password"
              required
              minLength={6}
              className="w-full border border-gray-300 dark:border-slate-600 rounded-lg px-3 py-2 bg-white dark:bg-slate-700"
            />
            <input
              type="password"
              value={confirmPassword}
              onChange={(e) => setConfirmPassword(e.target.value)}
              placeholder="Confirm new password"
              required
              minLength={6}
              className="w-full border border-gray-300 dark:border-slate-600 rounded-lg px-3 py-2 bg-white dark:bg-slate-700"
            />
            {passwordError && <p className="text-sm text-red-600">{passwordError}</p>}
            {passwordMessage && <p className="text-sm text-green-600">{passwordMessage}</p>}
            <button
              type="submit"
              disabled={savingPassword}
              className="w-full bg-red-600 text-white py-3 rounded-xl font-semibold disabled:opacity-50"
            >
              {savingPassword ? 'Updating…' : 'Update password'}
            </button>
          </form>
        </section>

        <section className="bg-white dark:bg-slate-800 rounded-2xl p-5 shadow-sm border border-gray-100 dark:border-slate-700">
          <h2 className="font-semibold text-gray-800 dark:text-slate-100 mb-2">About</h2>
          <p className="text-sm text-gray-700 dark:text-slate-300 leading-relaxed">{DISCLAIMER_TEXT}</p>
          <p className="text-xs text-gray-400 dark:text-slate-500 mt-3">Canada Chat · community groups for PR applicants</p>
        </section>

        {isAdmin && (
          <button
            onClick={() => router.push('/admin')}
            className="w-full bg-white dark:bg-slate-800 rounded-2xl p-4 text-left font-semibold border border-gray-100 dark:border-slate-700"
          >
            Admin dashboard →
          </button>
        )}

        <button
          onClick={handleLogout}
          className="w-full bg-white dark:bg-slate-800 text-red-600 rounded-2xl p-4 font-semibold border border-red-200 dark:border-red-800"
        >
          Log out
        </button>
      </div>
    </div>
  );
}
