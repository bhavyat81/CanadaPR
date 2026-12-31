'use client';

import { useEffect, useState } from 'react';
import { useRouter } from 'next/navigation';
import { supabase } from '@/lib/supabase';
import { useAuth } from '@/components/AuthProvider';
import PageLoader from '@/components/PageLoader';
import { DISCLAIMER_TEXT } from '@/lib/disclaimer';
import { getNotificationsEnabled, setNotificationsEnabled } from '@/lib/pushNotifications';
import { isAllowlistedAdminEmail } from '@/lib/admin';
import { logAppEvent } from '@/lib/appEvents';
import AvatarPickerModal from '@/components/AvatarPickerModal';
import UserAvatar from '@/components/UserAvatar';
import { useTheme } from '@/components/ThemeProvider';
import { resolvePrimaryGroupKey } from '@/lib/primaryGroup';
import { getCategoryLabel } from '@/lib/categories';
import { formatMonth } from '@/lib/months';
import { useI18n, type AppLanguage } from '@/lib/i18n';
import { loadPremiumStatus, type PremiumStatus } from '@/lib/premium';
import { restorePurchases, openSubscriptionManagement, friendlyPurchaseError } from '@/lib/purchases';
import { signOutApp } from '@/lib/session';

export default function SettingsPage() {
  const { user, loading: authLoading } = useAuth();
  const { preference, setPreference } = useTheme();
  const { t, language, setLanguage } = useI18n();
  const router = useRouter();
  const [showSupporterBadge, setShowSupporterBadge] = useState(true);
  const [premiumStatus, setPremiumStatus] = useState<PremiumStatus | null>(null);
  const [premiumMessage, setPremiumMessage] = useState('');
  const [restoreBusy, setRestoreBusy] = useState(false);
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
  const [avatar, setAvatar] = useState('dp:maple-leaf');
  const [role, setRole] = useState<string | null>(null);
  const [pickerOpen, setPickerOpen] = useState(false);
  const [joinedGroups, setJoinedGroups] = useState<string[]>([]);
  const [primaryGroup, setPrimaryGroup] = useState<string | null>(null);
  const [showDelete, setShowDelete] = useState(false);
  const [deleting, setDeleting] = useState(false);
  const [deleteError, setDeleteError] = useState('');

  useEffect(() => {
    if (!authLoading && !user) router.push('/login');
  }, [user, authLoading, router]);

  useEffect(() => {
    if (!user) return;
    getNotificationsEnabled(user.id).then(setNotificationsOn);
    supabase.from('profiles').select('avatar, role').eq('id', user.id).maybeSingle().then(({ data }) => {
      if (data?.avatar) setAvatar(data.avatar);
      if (data?.role) setRole(data.role);
    });
    supabase.from('profiles').select('primary_group_key').eq('id', user.id).maybeSingle().then(({ data, error }) => {
      if (!error && data?.primary_group_key) setPrimaryGroup(data.primary_group_key);
    });
    supabase.from('group_members').select('group_key, joined_at').eq('user_id', user.id).then(({ data }) => {
      const rows = data ?? [];
      setJoinedGroups(rows.map((row) => row.group_key));
      setPrimaryGroup((current) => current || resolvePrimaryGroupKey(null, rows));
    });
    supabase.rpc('is_app_admin').then(({ data, error }) => {
      if (!error) setIsAdmin(!!data);
      else setIsAdmin(isAllowlistedAdminEmail(user.email));
    });
    loadPremiumStatus().then((status) => {
      setShowSupporterBadge(status.show_supporter_badge);
      setPremiumStatus(status);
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
    await signOutApp();
    router.push('/');
  };

  const handleDeleteAccount = async () => {
    if (!user) return;
    setDeleting(true);
    setDeleteError('');
    await logAppEvent('account_deleted');
    await supabase.from('group_members').delete().eq('user_id', user.id);
    const { error } = await supabase.from('profiles').delete().eq('id', user.id);
    if (error) {
      setDeleteError(error.message);
      setDeleting(false);
      return;
    }
    await signOutApp();
    router.push('/');
  };

  if (authLoading || !user) return <PageLoader label="Loading settings…" />;

  return (
    <div className="min-h-screen bg-[#F4F6F6] dark:bg-slate-900 px-4 pt-4 pb-28 page-fade-in">
      <div className="max-w-md mx-auto space-y-4">
        <h1 className="text-[28px] leading-tight font-bold tracking-tight text-gray-900 dark:text-slate-100">{t('settings')}</h1>

        <section className="bg-[#B3121C] text-white rounded-2xl px-4 py-4 space-y-3">
          <button onClick={() => router.push('/premium')} className="w-full text-left">
            <span className="block text-[16px] font-semibold">{t('premiumTitle')}</span>
            <span className="block text-[14px] text-white/80">
              {premiumStatus?.is_premium
                ? `${premiumStatus.source === 'gift' ? 'Gift month' : 'Monthly plan'}${premiumStatus.expires_at ? ` · expires ${new Date(premiumStatus.expires_at).toLocaleDateString()}` : ''}`
                : t('premiumPrice')}
            </span>
          </button>
          <div className="grid grid-cols-2 gap-2">
            <button
              disabled={restoreBusy}
              onClick={async () => {
                setPremiumMessage('');
                setRestoreBusy(true);
                try {
                  await restorePurchases();
                  setPremiumStatus(await loadPremiumStatus());
                  setPremiumMessage('Purchases restored for this account.');
                } catch (err) {
                  const friendly = friendlyPurchaseError(err);
                  if (friendly) setPremiumMessage(friendly);
                } finally {
                  setRestoreBusy(false);
                }
              }}
              className="min-h-[44px] rounded-full bg-white text-[#B3121C] font-semibold disabled:opacity-50"
            >
              {restoreBusy ? '…' : t('restore')}
            </button>
            <button
              onClick={() => openSubscriptionManagement()}
              className="min-h-[44px] rounded-full bg-white/15 text-white font-semibold"
            >
              Manage or cancel
            </button>
          </div>
          {premiumMessage && <p className="text-[12px] text-white/80">{premiumMessage}</p>}
        </section>
        <button
          onClick={() => router.push('/support')}
          className="w-full bg-white dark:bg-slate-800 rounded-2xl px-4 py-3 min-h-[60px] text-left border border-black/[0.04]"
        >
          <span className="block text-[16px] font-semibold">{t('support')}</span>
          <span className="block text-[14px] text-gray-500">{t('supportTitle')}</span>
        </button>
        <button
          onClick={() => router.push('/messages')}
          className="w-full bg-white dark:bg-slate-800 rounded-2xl px-4 py-3 min-h-[60px] text-left border border-black/[0.04]"
        >
          <span className="block text-[16px] font-semibold">{t('directMessages')}</span>
          <span className="block text-[14px] text-gray-500">{t('messages')}</span>
        </button>
        <button
          onClick={() => router.push('/pria')}
          className="w-full bg-white dark:bg-slate-800 rounded-2xl px-4 py-3 min-h-[60px] text-left border border-black/[0.04]"
        >
          <span className="block text-[16px] font-semibold">{t('askPria')}</span>
          <span className="block text-[14px] text-gray-500">PRia</span>
        </button>

        <section className="bg-white dark:bg-slate-800 rounded-2xl p-5 shadow-sm border border-black/[0.04] flex items-center gap-4">
          <UserAvatar avatar={avatar} userId={user.id} role={role} size={64} />
          <div className="flex-1">
            <p className="font-semibold text-gray-900 dark:text-slate-100">Avatar</p>
            <p className="text-sm text-gray-500">Choose an illustration or emoji.</p>
          </div>
          {!isAdmin && (
            <button onClick={() => setPickerOpen(true)} className="min-h-[44px] px-3 text-red-600 font-semibold">Change</button>
          )}
        </section>

        <button
          onClick={() => router.push('/calculator')}
          className="w-full bg-white dark:bg-slate-800 rounded-2xl px-4 py-3 min-h-[68px] shadow-sm border border-black/[0.04] flex items-center justify-between text-left"
        >
          <span>
            <span className="block text-[16px] font-semibold text-gray-900">CRS calculator</span>
            <span className="block text-[14px] text-gray-500">Estimate your Express Entry score</span>
          </span>
          <span className="text-gray-300 text-lg">›</span>
        </button>

        <section className="bg-white dark:bg-slate-800 rounded-2xl p-5 shadow-sm border border-black/[0.04]">
          <h2 className="font-semibold text-gray-800 dark:text-slate-100 mb-2">Primary group</h2>
          <p className="text-sm text-gray-500 mb-3">Home opens this group first. You can change it anytime.</p>
          <div className="space-y-2">
            {joinedGroups.length === 0 && <p className="text-sm text-gray-500">Join a group to choose a primary group.</p>}
            {joinedGroups.map((key) => {
              const [category, month] = key.split(':');
              return (
                <button
                  key={key}
                  onClick={async () => {
                    setPrimaryGroup(key);
                    await supabase.from('profiles').update({ primary_group_key: key }).eq('id', user.id);
                  }}
                  className={`w-full min-h-[48px] rounded-xl px-3 text-left text-[15px] ${primaryGroup === key ? 'bg-red-50 text-red-700 font-semibold' : 'bg-gray-50 dark:bg-slate-700'}`}
                >
                  {primaryGroup === key ? '★ ' : ''}{getCategoryLabel(category)}{month ? ` · ${formatMonth(month)}` : ''}
                </button>
              );
            })}
          </div>
        </section>

        <section className="bg-white dark:bg-slate-800 rounded-2xl p-5 shadow-sm border border-black/[0.04]">
          <h2 className="font-semibold text-gray-800 dark:text-slate-100 mb-3">{t('language')}</h2>
          <div className="grid grid-cols-2 gap-2">
            {([
              ['en', t('english')],
              ['hi', t('hindi')],
              ['pa', t('punjabi')],
              ['fr', t('french')],
            ] as Array<[AppLanguage, string]>).map(([code, label]) => (
              <button
                key={code}
                onClick={() => setLanguage(code)}
                className={`min-h-[44px] rounded-xl text-[14px] font-semibold ${language === code ? 'bg-red-600 text-white' : 'bg-gray-100 dark:bg-slate-700 text-gray-800 dark:text-slate-100'}`}
              >
                {label}
              </button>
            ))}
          </div>
        </section>

        <section className="bg-white dark:bg-slate-800 rounded-2xl p-5 shadow-sm border border-black/[0.04]">
          <h2 className="font-semibold text-gray-800 dark:text-slate-100 mb-3">{t('showSupporterBadge')}</h2>
          <button
            onClick={async () => {
              const next = !showSupporterBadge;
              setShowSupporterBadge(next);
              await supabase.rpc('set_supporter_badge_visible', { p_visible: next });
            }}
            className={`w-full min-h-[44px] rounded-xl font-semibold ${showSupporterBadge ? 'bg-red-600 text-white' : 'bg-gray-100 dark:bg-slate-700'}`}
          >
            {showSupporterBadge ? '♥ On' : 'Off'}
          </button>
        </section>

        <section className="bg-white dark:bg-slate-800 rounded-2xl p-5 shadow-sm border border-black/[0.04]">
          <h2 className="font-semibold text-gray-800 dark:text-slate-100 mb-3">{t('appearance')}</h2>
          <div className="grid grid-cols-3 gap-2">
            {(['light', 'dark', 'system'] as const).map((option) => (
              <button
                key={option}
                onClick={() => setPreference(option)}
                className={`min-h-[44px] rounded-xl text-[14px] font-semibold capitalize ${preference === option ? 'bg-red-600 text-white' : 'bg-gray-100 dark:bg-slate-700 text-gray-800 dark:text-slate-100'}`}
              >
                {option === 'light' ? t('light') : option === 'dark' ? t('dark') : t('system')}
              </button>
            ))}
          </div>
        </section>

        <button onClick={() => router.push('/help')} className="w-full bg-white dark:bg-slate-800 rounded-2xl px-4 py-3 min-h-[60px] text-left border border-black/[0.04]">
          <span className="block text-[16px] font-semibold">{t('help')}</span>
          <span className="block text-[14px] text-gray-500">How to use the app</span>
        </button>
        <button onClick={() => router.push('/tips')} className="w-full bg-white dark:bg-slate-800 rounded-2xl px-4 py-3 min-h-[60px] text-left border border-black/[0.04]">
          <span className="block text-[16px] font-semibold">Tips</span>
          <span className="block text-[14px] text-gray-500">Replay the short tips</span>
        </button>

        <section className="bg-white dark:bg-slate-800 rounded-2xl p-5 shadow-sm border border-black/[0.04]">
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

        <section className="bg-white dark:bg-slate-800 rounded-2xl p-5 shadow-sm border border-black/[0.04]">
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

        <section id="about" className="bg-white dark:bg-slate-800 rounded-2xl p-5 shadow-sm border border-black/[0.04]">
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
          {t('logOut')}
        </button>

        <button
          onClick={() => setShowDelete(true)}
          className="w-full bg-white dark:bg-slate-800 text-red-600 rounded-2xl p-4 font-semibold border border-red-200 dark:border-red-800"
        >
          Delete my account
        </button>
      </div>

      {showDelete && (
        <div className="fixed inset-0 bg-black/50 flex items-center justify-center z-[70] px-4 pb-[calc(76px+env(safe-area-inset-bottom))]">
          <div className="bg-white dark:bg-slate-800 rounded-2xl p-5 w-full max-w-sm">
            <h2 className="text-lg font-bold mb-2">Delete my account?</h2>
            <p className="text-sm text-gray-600 mb-4">This removes your profile and group memberships. This cannot be undone.</p>
            {deleteError && <p className="text-sm text-red-600 mb-3">{deleteError}</p>}
            <div className="flex gap-3">
              <button onClick={() => setShowDelete(false)} className="flex-1 min-h-[44px] rounded-xl bg-gray-100 font-semibold">Cancel</button>
              <button onClick={handleDeleteAccount} disabled={deleting} className="flex-1 min-h-[44px] rounded-xl bg-red-600 text-white font-semibold disabled:opacity-50">
                {deleting ? 'Deleting…' : 'Delete'}
              </button>
            </div>
          </div>
        </div>
      )}

      {pickerOpen && (
        <AvatarPickerModal
          currentAvatar={avatar}
          userId={user.id}
          onSelect={async (value) => {
            setAvatar(value);
            setPickerOpen(false);
            await supabase.from('profiles').update({ avatar: value }).eq('id', user.id);
          }}
          onCancel={() => setPickerOpen(false)}
        />
      )}
    </div>
  );
}
