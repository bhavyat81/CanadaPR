'use client';

import { useState, useEffect } from 'react';
import { useRouter } from 'next/navigation';
import { supabase } from '@/lib/supabase';
import { useAuth } from '@/components/AuthProvider';
import { isAllowlistedAdminEmail } from '@/lib/admin';
import PageLoader from '@/components/PageLoader';

type Tab = 'overview' | 'monitoring' | 'reports' | 'users' | 'stats' | 'premium' | 'faq';

interface MonitorPayload {
  totals?: { signups: number; logins: number; deletions: number; first_opens: number };
  period?: { signups: number; logins: number; deletions: number; first_opens: number };
  daily?: Array<{ day: string; signups: number; logins: number; deletions: number; first_opens: number }>;
  group_counts?: Array<{ group_key: string; count: number }>;
}

interface DailySignup {
  day: string;
  count: number;
}

interface GroupCount {
  group_key: string;
  count: number;
}

interface GroupUser {
  group_key: string;
  user_id: string;
  display_name: string;
  joined_at: string;
}

interface Report {
  id: string;
  reporter_id: string;
  reported_user_id: string;
  message_id: string | null;
  message_content: string | null;
  reason: string;
  group_month: string | null;
  status: string;
  created_at: string;
  reporter_name?: string;
  reported_name?: string;
}

interface UserProfile {
  id: string;
  display_name: string;
  pr_category: string | null;
  pr_month: string | null;
  created_at: string;
}

interface Stats {
  totalUsers: number;
  totalMessages: number;
  totalReports: number;
  reportsByStatus: Record<string, number>;
}

export default function AdminPage() {
  const { user, loading: authLoading } = useAuth();
  const router = useRouter();
  const [tab, setTab] = useState<Tab>('overview');
  const [isAdmin, setIsAdmin] = useState(false);
  const [adminChecked, setAdminChecked] = useState(false);
  const [dailySignups, setDailySignups] = useState<DailySignup[]>([]);
  const [groupCounts, setGroupCounts] = useState<GroupCount[]>([]);
  const [groupUsers, setGroupUsers] = useState<GroupUser[]>([]);
  const [overviewError, setOverviewError] = useState('');
  const [overviewLoading, setOverviewLoading] = useState(false);
  const [selectedGroup, setSelectedGroup] = useState<string | null>(null);
  const [rangeDays, setRangeDays] = useState(7);
  const [monitor, setMonitor] = useState<MonitorPayload | null>(null);
  const [monitorError, setMonitorError] = useState('');
  const [monitorLoading, setMonitorLoading] = useState(false);

  // Reports state
  const [reports, setReports] = useState<Report[]>([]);
  const [reportsLoading, setReportsLoading] = useState(false);

  // Users state
  const [users, setUsers] = useState<UserProfile[]>([]);
  const [usersLoading, setUsersLoading] = useState(false);
  const [userSearch, setUserSearch] = useState('');

  // Stats state
  const [stats, setStats] = useState<Stats | null>(null);
  const [statsLoading, setStatsLoading] = useState(false);
  const [premiumPanel, setPremiumPanel] = useState<{
    premium_count?: number;
    gift_count?: number;
    tip_count?: number;
    tip_total_cents?: number;
    supporter_count?: number;
    daily_limit?: number;
    pending_reports?: number;
    subscribers?: Array<{ user_id: string; display_name: string; source: string; product_id?: string | null; expires_at: string | null }>;
    supporters?: Array<{ user_id: string; display_name: string; supporter_until: string | null; tip_count: number }>;
    gifts?: Array<{ id: string; buyer_name: string; recipient_name: string; status: string; created_at: string }>;
    tips?: Array<{ id: string; display_name: string; amount_cents: number; created_at: string }>;
    audit?: Array<{ id: string; action: string; reason: string; created_at: string }>;
  } | null>(null);
  const [premiumError, setPremiumError] = useState('');
  const [grantUserId, setGrantUserId] = useState('');
  const [grantReason, setGrantReason] = useState('');
  const [dailyLimit, setDailyLimit] = useState('100');
  const [faqId, setFaqId] = useState('aor');
  const [faqQuestion, setFaqQuestion] = useState('');
  const [faqAnswer, setFaqAnswer] = useState('');
  const [adminMessage, setAdminMessage] = useState('');

  // Access control: prefer the database helper, fall back to the allowlist
  // only if the v2 migration has not been applied yet.
  useEffect(() => {
    if (authLoading) return;
    if (!user) {
      router.replace('/welcome');
      return;
    }

    void (async () => {
      try {
        const { data, error } = await supabase.rpc('is_app_admin');
        const allowed = error ? isAllowlistedAdminEmail(user.email) : !!data;
        setIsAdmin(allowed);
        setAdminChecked(true);
        if (!allowed) router.replace('/welcome');
        else {
          const panelResult = await supabase.rpc('get_admin_premium_panel');
          if (!panelResult.error && panelResult.data) setPremiumPanel(panelResult.data as typeof premiumPanel);
        }
      } catch {
        const allowed = isAllowlistedAdminEmail(user.email);
        setIsAdmin(allowed);
        setAdminChecked(true);
        if (!allowed) router.replace('/welcome');
      }
    })();
  }, [user, authLoading, router]);

  const loadOverview = async () => {
    setOverviewLoading(true);
    setOverviewError('');
    try {
    const { data, error } = await supabase.rpc('get_admin_overview');
    if (error || !data) {
      setOverviewError('Admin overview needs the v2 database migration. Existing admin tools still work.');
      setOverviewLoading(false);
      return;
    }
    const payload = data as {
      daily_signups?: DailySignup[];
      group_counts?: GroupCount[];
      users_by_group?: GroupUser[];
    };
    setDailySignups(payload.daily_signups ?? []);
    setGroupCounts(payload.group_counts ?? []);
    setGroupUsers(payload.users_by_group ?? []);
    setOverviewLoading(false);
    } catch {
      setOverviewError('Could not load the admin overview. Try again.');
      setOverviewLoading(false);
    }
  };

  // Load data when tab changes
  useEffect(() => {
    if (!user || !isAdmin) return;

    if (tab === 'overview') loadOverview();
    else if (tab === 'monitoring') loadMonitoring(rangeDays);
    else if (tab === 'reports') loadReports();
    else if (tab === 'users') loadUsers();
    else if (tab === 'stats') loadStats();
    else if (tab === 'premium' || tab === 'faq' || tab === 'reports') loadPremium();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [tab, user, isAdmin, rangeDays]);

  const loadMonitoring = async (days: number) => {
    setMonitorLoading(true);
    setMonitorError('');
    const { data, error } = await supabase.rpc('get_admin_monitoring', { p_days: days });
    if (error || !data) {
      setMonitorError('Monitoring needs schema_v122 and an admin account. Non-admins cannot query this data.');
      setMonitor(null);
      setMonitorLoading(false);
      return;
    }
    setMonitor(data as MonitorPayload);
    setMonitorLoading(false);
  };

  const loadReports = async () => {
    setReportsLoading(true);
    try {
    const { data, error } = await supabase
      .from('reports')
      .select('*')
      .order('created_at', { ascending: false });

    if (error || !data) {
      setReports([]);
      setReportsLoading(false);
      return;
    }

    if (data) {
      // Fetch display names for reporters and reported users
      const reporterIds = [...new Set((data as Report[]).map((r) => r.reporter_id).filter(Boolean))];
      const reportedIds = [...new Set((data as Report[]).map((r) => r.reported_user_id).filter(Boolean))];
      const allIds = [...new Set([...reporterIds, ...reportedIds])];

      const { data: profiles } = allIds.length
        ? await supabase.from('profiles').select('id, display_name').in('id', allIds)
        : { data: [] as Array<{ id: string; display_name: string }> };

      const nameMap: Record<string, string> = {};
      (profiles ?? []).forEach((p: { id: string; display_name: string }) => {
        nameMap[p.id] = p.display_name;
      });

      const enriched = (data as Report[]).map((r) => ({
        ...r,
        reporter_name: nameMap[r.reporter_id] ?? (r.reporter_id || 'Unknown').slice(0, 8),
        reported_name: nameMap[r.reported_user_id] ?? (r.reported_user_id || 'Unknown').slice(0, 8),
      }));
      setReports(enriched);
    }
    setReportsLoading(false);
    } catch {
      setReports([]);
      setReportsLoading(false);
    }
  };

  const loadUsers = async () => {
    setUsersLoading(true);
    try {
      const { data } = await supabase
        .from('profiles')
        .select('id, display_name, pr_category, pr_month, created_at')
        .order('display_name', { ascending: true });
      setUsers((data as UserProfile[]) ?? []);
    } catch {
      setUsers([]);
    }
    setUsersLoading(false);
  };

  const loadStats = async () => {
    setStatsLoading(true);
    const [{ count: userCount }, { count: reportCount }] = await Promise.all([
      supabase.from('profiles').select('id', { count: 'exact', head: true }),
      supabase.from('reports').select('id', { count: 'exact', head: true }),
    ]);

    const { data: reportRows } = await supabase.from('reports').select('status');
    const byStatus: Record<string, number> = {};
    (reportRows ?? []).forEach((r: { status: string }) => {
      byStatus[r.status] = (byStatus[r.status] ?? 0) + 1;
    });

    setStats({
      totalUsers: userCount ?? 0,
      totalMessages: 0, // requires service role to count messages
      totalReports: reportCount ?? 0,
      reportsByStatus: byStatus,
    });
    setStatsLoading(false);
  };

  const loadPremium = async () => {
    setPremiumError('');
    try {
      const { data, error } = await supabase.rpc('get_admin_premium_panel');
      if (error || !data) {
        setPremiumError('Premium tools need the v125 and v126 database migrations.');
        setPremiumPanel(null);
        return;
      }
      const panel = data as typeof premiumPanel;
      setPremiumPanel(panel);
      if (panel?.daily_limit) setDailyLimit(String(panel.daily_limit));
    } catch {
      setPremiumError('Could not load Premium admin data.');
      setPremiumPanel(null);
    }
  };

  const handleDismissReport = async (reportId: string) => {
    await supabase.from('reports').update({ status: 'dismissed' }).eq('id', reportId);
    setReports((prev) => prev.map((r) => r.id === reportId ? { ...r, status: 'dismissed' } : r));
  };

  const handleActionReport = async (reportId: string, reportedUserId: string) => {
    await supabase.from('reports').update({ status: 'actioned' }).eq('id', reportId);
    await supabase.rpc('admin_ban_user', { p_user_id: reportedUserId, p_reason: 'Report actioned' });
    setReports((prev) => prev.map((r) => r.id === reportId ? { ...r, status: 'actioned' } : r));
  };

  const handleDeleteReportedMessage = async (report: Report) => {
    if (report.message_id) {
      await supabase.rpc('admin_delete_reported_message', { p_message_id: report.message_id, p_reason: report.reason });
    }
    await supabase.from('reports').update({ status: 'actioned' }).eq('id', report.id);
    setReports((prev) => prev.map((r) => r.id === report.id ? { ...r, status: 'actioned' } : r));
  };

  const handleMuteReportedUser = async (report: Report) => {
    await supabase.rpc('admin_mute_user', { p_user_id: report.reported_user_id, p_hours: 24, p_reason: report.reason });
    await supabase.from('reports').update({ status: 'actioned' }).eq('id', report.id);
    setReports((prev) => prev.map((r) => r.id === report.id ? { ...r, status: 'actioned' } : r));
  };

  if (authLoading || !adminChecked) {
    return <PageLoader label="Checking admin access…" />;
  }

  if (!user || !isAdmin) return null;

  const filteredUsers = users.filter((u) =>
    (u.display_name || 'Unknown').toLowerCase().includes(userSearch.toLowerCase())
  );

  const statusColor: Record<string, string> = {
    pending: 'bg-yellow-100 dark:bg-yellow-900/30 text-yellow-800 dark:text-yellow-300',
    dismissed: 'bg-gray-100 dark:bg-slate-700 text-gray-500 dark:text-slate-400',
    actioned: 'bg-red-100 dark:bg-red-900/30 text-red-700 dark:text-red-300',
  };

  return (
    <div className="min-h-screen bg-[#F4F6F6] dark:bg-slate-900 px-4 pt-4 pb-28">
      <div className="max-w-3xl mx-auto">
        <div className="mb-6 flex items-center gap-3">
          <button
            onClick={() => router.push('/settings/')}
            className="min-h-[44px] text-red-600 dark:text-red-400 font-semibold"
            aria-label="Back"
          >
            ← Back
          </button>
          <h1 className="text-[28px] font-bold tracking-tight text-gray-900 dark:text-slate-100">Admin</h1>
        </div>

        {/* Tabs */}
        <div className="flex gap-2 mb-6 overflow-x-auto pb-1">
          {(['overview', 'monitoring', 'reports', 'users', 'stats', 'premium', 'faq'] as Tab[]).map((t) => (
            <button
              key={t}
              type="button"
              onClick={() => setTab(t)}
              className={`shrink-0 min-h-[44px] px-4 rounded-xl text-sm font-semibold capitalize transition-colors ${
                tab === t
                  ? 'bg-red-600 text-white'
                  : 'bg-white dark:bg-slate-800 text-gray-700 dark:text-slate-200 border border-gray-200 dark:border-slate-700'
              }`}
            >
              {t}{t === 'reports' && (premiumPanel?.pending_reports ?? 0) > 0 ? ` (${premiumPanel?.pending_reports})` : ''}
            </button>
          ))}
        </div>

        {tab === 'monitoring' && (
          <div className="space-y-4">
            <div className="flex gap-2">
              {[1, 7, 30].map((days) => (
                <button
                  key={days}
                  onClick={() => setRangeDays(days)}
                  className={`flex-1 min-h-[44px] rounded-xl text-sm font-semibold ${rangeDays === days ? 'bg-red-600 text-white' : 'bg-white border border-gray-200'}`}
                >
                  {days === 1 ? 'Today' : `${days} days`}
                </button>
              ))}
            </div>
            {monitorLoading ? (
              <p className="text-center text-gray-400 py-8">Loading monitoring...</p>
            ) : monitorError ? (
              <p className="text-sm text-amber-700 bg-amber-50 rounded-xl p-4">{monitorError}</p>
            ) : monitor ? (
              <>
                <div className="grid grid-cols-2 gap-3">
                  {[
                    ['New signups', monitor.period?.signups ?? 0, monitor.totals?.signups ?? 0],
                    ['Logins', monitor.period?.logins ?? 0, monitor.totals?.logins ?? 0],
                    ['Account deletions', monitor.period?.deletions ?? 0, monitor.totals?.deletions ?? 0],
                    ['App installs (first opens)', monitor.period?.first_opens ?? 0, monitor.totals?.first_opens ?? 0],
                  ].map(([label, period, total]) => (
                    <div key={String(label)} className="bg-white rounded-xl p-4 border border-gray-100">
                      <p className="text-xs text-gray-500">{label}</p>
                      <p className="text-2xl font-bold text-red-600">{period}</p>
                      <p className="text-xs text-gray-400">Total {total}</p>
                    </div>
                  ))}
                </div>
                <div className="bg-white rounded-xl p-4 border border-gray-100">
                  <h3 className="text-sm font-semibold mb-3">Daily counts</h3>
                  {(monitor.daily ?? []).length === 0 ? (
                    <p className="text-xs text-gray-400">No events in this range.</p>
                  ) : (
                    <div className="space-y-2">
                      {(monitor.daily ?? []).map((row) => (
                        <div key={row.day} className="text-xs text-gray-700 flex justify-between gap-2">
                          <span>{row.day}</span>
                          <span>S {row.signups} · L {row.logins} · D {row.deletions} · I {row.first_opens}</span>
                        </div>
                      ))}
                    </div>
                  )}
                </div>
                <div className="bg-white rounded-xl p-4 border border-gray-100">
                  <h3 className="text-sm font-semibold mb-3">Users per group</h3>
                  {(monitor.group_counts ?? []).map((row) => (
                    <div key={row.group_key} className="flex justify-between text-sm py-1">
                      <span>{row.group_key}</span>
                      <span className="font-semibold">{row.count}</span>
                    </div>
                  ))}
                </div>
              </>
            ) : null}
          </div>
        )}

        {tab === 'overview' && (
          <div className="space-y-4">
            {overviewLoading ? (
              <p className="text-center text-gray-400 dark:text-slate-500 py-8">Loading overview...</p>
            ) : overviewError ? (
              <p className="text-sm text-amber-700 dark:text-amber-300 bg-amber-50 dark:bg-amber-900/20 rounded-xl p-4">{overviewError}</p>
            ) : (
              <>
                <div className="bg-white dark:bg-slate-800 rounded-xl p-4 shadow-sm border border-gray-100 dark:border-slate-700">
                  <h3 className="text-sm font-semibold text-gray-700 dark:text-slate-200 mb-3">Daily signups</h3>
                  {dailySignups.length === 0 ? (
                    <p className="text-xs text-gray-400">No signup data yet.</p>
                  ) : (
                    <div className="space-y-2">
                      {dailySignups.map((row) => (
                        <div key={row.day} className="flex items-center gap-3">
                          <span className="text-xs text-gray-500 w-24">{row.day}</span>
                          <div className="flex-1 h-2 bg-gray-100 dark:bg-slate-700 rounded-full overflow-hidden">
                            <div
                              className="h-full bg-red-500"
                              style={{ width: `${Math.min(100, row.count * 12)}%` }}
                            />
                          </div>
                          <span className="text-sm font-semibold w-8 text-right">{row.count}</span>
                        </div>
                      ))}
                    </div>
                  )}
                </div>

                <div className="bg-white dark:bg-slate-800 rounded-xl p-4 shadow-sm border border-gray-100 dark:border-slate-700">
                  <h3 className="text-sm font-semibold text-gray-700 dark:text-slate-200 mb-3">Users per group</h3>
                  {groupCounts.length === 0 ? (
                    <p className="text-xs text-gray-400">No group memberships yet.</p>
                  ) : (
                    <div className="space-y-2">
                      {groupCounts.map((row) => (
                        <button
                          key={row.group_key}
                          onClick={() => setSelectedGroup(selectedGroup === row.group_key ? null : row.group_key)}
                          className="w-full flex items-center justify-between text-left rounded-lg px-3 py-2 bg-gray-50 dark:bg-slate-700/50"
                        >
                          <span className="text-sm text-gray-800 dark:text-slate-100 truncate pr-3">{row.group_key}</span>
                          <span className="text-sm font-semibold">{row.count}</span>
                        </button>
                      ))}
                    </div>
                  )}
                  {selectedGroup && (
                    <div className="mt-3 border-t border-gray-100 dark:border-slate-700 pt-3 space-y-1">
                      {groupUsers
                        .filter((userRow) => userRow.group_key === selectedGroup)
                        .map((userRow) => (
                          <p key={`${userRow.group_key}-${userRow.user_id}`} className="text-xs text-gray-600 dark:text-slate-300 truncate">
                            {userRow.display_name || 'Unknown'}
                          </p>
                        ))}
                    </div>
                  )}
                </div>
              </>
            )}
          </div>
        )}

        {/* Reports Tab */}
        {tab === 'reports' && (
          <div className="space-y-3">
            {reportsLoading ? (
              <p className="text-center text-gray-400 dark:text-slate-500 py-8">Loading reports...</p>
            ) : reports.length === 0 ? (
              <p className="text-center text-gray-400 dark:text-slate-500 py-8">No reports found.</p>
            ) : (
              reports.map((r) => (
                <div key={r.id} className="bg-white dark:bg-slate-800 rounded-xl p-4 shadow-sm border border-gray-100 dark:border-slate-700">
                  <div className="flex items-start justify-between gap-2 mb-2">
                    <div className="min-w-0 text-sm text-gray-800 dark:text-slate-100">
                      <span className="font-semibold break-words">{r.reporter_name || 'Unknown'}</span>
                      <span className="text-gray-500 dark:text-slate-400"> reported </span>
                      <span className="font-semibold break-words">{r.reported_name || 'Unknown'}</span>
                    </div>
                    <span className={`text-xs px-2 py-0.5 rounded-full font-medium flex-shrink-0 ${statusColor[r.status] ?? statusColor.pending}`}>
                      {r.status}
                    </span>
                  </div>
                  <p className="text-xs text-gray-500 dark:text-slate-400 mb-1">
                    <span className="font-medium">Reason:</span> {r.reason}
                  </p>
                  {r.message_content && (
                    <p className="text-xs text-gray-600 dark:text-slate-300 bg-gray-50 dark:bg-slate-700 rounded-lg px-3 py-2 mb-2 line-clamp-2">
                      &ldquo;{r.message_content}&rdquo;
                    </p>
                  )}
                  <div className="flex items-center justify-between text-xs text-gray-400 dark:text-slate-500">
                    <span>{r.group_month ?? '—'}</span>
                    <span>{new Date(r.created_at).toLocaleDateString()}</span>
                  </div>
                  {r.status === 'pending' && (
                    <div className="grid grid-cols-2 gap-2 mt-3">
                      <button
                        onClick={() => handleDismissReport(r.id)}
                        className="py-2 text-xs font-medium bg-gray-100 dark:bg-slate-700 text-gray-700 dark:text-slate-200 rounded-lg"
                      >
                        Dismiss
                      </button>
                      <button
                        onClick={() => handleDeleteReportedMessage(r)}
                        className="py-2 text-xs font-medium bg-gray-100 dark:bg-slate-700 rounded-lg"
                      >
                        Delete message
                      </button>
                      <button
                        onClick={() => handleMuteReportedUser(r)}
                        className="py-2 text-xs font-medium bg-amber-100 text-amber-800 rounded-lg"
                      >
                        Mute 24h
                      </button>
                      <button
                        onClick={() => handleActionReport(r.id, r.reported_user_id)}
                        className="py-2 text-xs font-medium bg-red-600 text-white rounded-lg"
                      >
                        Ban user
                      </button>
                    </div>
                  )}
                </div>
              ))
            )}
          </div>
        )}

        {/* Users Tab */}
        {tab === 'users' && (
          <div>
            <div className="mb-4">
              <input
                type="text"
                placeholder="Search by name..."
                value={userSearch}
                onChange={(e) => setUserSearch(e.target.value)}
                className="w-full border border-gray-300 dark:border-slate-600 rounded-xl px-4 py-2 text-sm text-gray-800 dark:text-slate-100 bg-white dark:bg-slate-800 focus:outline-none focus:ring-2 focus:ring-red-500"
              />
              <p className="text-xs text-gray-400 dark:text-slate-500 mt-1 px-1">
                {filteredUsers.length} user{filteredUsers.length !== 1 ? 's' : ''}
              </p>
            </div>
            {usersLoading ? (
              <p className="text-center text-gray-400 dark:text-slate-500 py-8">Loading users...</p>
            ) : (
              <div className="space-y-2">
                {filteredUsers.map((u) => (
                  <div key={u.id} className="bg-white dark:bg-slate-800 rounded-xl px-4 py-3 shadow-sm border border-gray-100 dark:border-slate-700 flex items-center gap-3">
                    <div className="w-8 h-8 rounded-full bg-gray-200 dark:bg-slate-600 flex items-center justify-center text-sm flex-shrink-0">👤</div>
                    <div className="flex-1 min-w-0">
                      <p className="text-sm font-semibold text-gray-800 dark:text-slate-100 truncate">{u.display_name || 'Unknown'}</p>
                      <p className="text-xs text-gray-500 dark:text-slate-400 truncate">
                        {u.pr_category ?? '—'} · {u.pr_month ?? '—'}
                      </p>
                    </div>
                    <p className="text-xs text-gray-400 dark:text-slate-500 flex-shrink-0">
                      {new Date(u.created_at).toLocaleDateString()}
                    </p>
                  </div>
                ))}
              </div>
            )}
          </div>
        )}

        {tab === 'premium' && (
          <div className="space-y-4">
            {premiumError ? (
              <p className="text-sm text-amber-700 bg-amber-50 rounded-xl p-4">{premiumError}</p>
            ) : (
              <>
                <div className="grid grid-cols-2 gap-3">
                  <div className="bg-white dark:bg-slate-800 rounded-xl p-4 border border-gray-100">
                    <p className="text-xs text-gray-500">Premium subscribers</p>
                    <p className="text-2xl font-bold text-red-600">{premiumPanel?.premium_count ?? 0}</p>
                  </div>
                  <div className="bg-white dark:bg-slate-800 rounded-xl p-4 border border-gray-100">
                    <p className="text-xs text-gray-500">Gifts</p>
                    <p className="text-2xl font-bold text-red-600">{premiumPanel?.gift_count ?? 0}</p>
                  </div>
                  <div className="bg-white dark:bg-slate-800 rounded-xl p-4 border border-gray-100">
                    <p className="text-xs text-gray-500">Tips</p>
                    <p className="text-2xl font-bold text-red-600">{premiumPanel?.tip_count ?? 0}</p>
                  </div>
                  <div className="bg-white dark:bg-slate-800 rounded-xl p-4 border border-gray-100">
                    <p className="text-xs text-gray-500">Tips total</p>
                    <p className="text-2xl font-bold text-red-600">${(((premiumPanel?.tip_total_cents ?? 0) / 100).toFixed(2))}</p>
                  </div>
                </div>
                <div className="bg-white dark:bg-slate-800 rounded-xl p-4 border border-gray-100 space-y-2">
                  <h3 className="text-sm font-semibold">Grant or revoke Premium</h3>
                  <input value={grantUserId} onChange={(e) => setGrantUserId(e.target.value)} placeholder="User id" className="w-full border rounded-lg px-3 py-2 text-sm" />
                  <input value={grantReason} onChange={(e) => setGrantReason(e.target.value)} placeholder="Reason (required)" className="w-full border rounded-lg px-3 py-2 text-sm" />
                  <div className="flex gap-2">
                    <button
                      onClick={async () => {
                        setAdminMessage('');
                        const { error } = await supabase.rpc('admin_grant_premium', { p_user_id: grantUserId, p_reason: grantReason });
                        setAdminMessage(error ? error.message : 'Premium granted.');
                        loadPremium();
                      }}
                      className="flex-1 min-h-[40px] rounded-lg bg-red-600 text-white text-sm font-semibold"
                    >
                      Grant
                    </button>
                    <button
                      onClick={async () => {
                        setAdminMessage('');
                        const { error } = await supabase.rpc('admin_revoke_premium', { p_user_id: grantUserId, p_reason: grantReason });
                        setAdminMessage(error ? error.message : 'Premium revoked.');
                        loadPremium();
                      }}
                      className="flex-1 min-h-[40px] rounded-lg bg-gray-100 text-sm font-semibold"
                    >
                      Revoke
                    </button>
                  </div>
                  <div className="flex gap-2">
                    <input value={dailyLimit} onChange={(e) => setDailyLimit(e.target.value)} className="flex-1 border rounded-lg px-3 py-2 text-sm" />
                    <button
                      onClick={async () => {
                        const { error } = await supabase.rpc('admin_set_daily_limit', { p_limit: Number(dailyLimit), p_reason: 'Admin limit change' });
                        setAdminMessage(error ? error.message : 'Daily limit updated.');
                        loadPremium();
                      }}
                      className="px-3 rounded-lg bg-red-600 text-white text-sm font-semibold"
                    >
                      Set limit
                    </button>
                  </div>
                  {adminMessage && <p className="text-xs text-gray-600">{adminMessage}</p>}
                </div>
                <div className="bg-white dark:bg-slate-800 rounded-xl p-4 border border-gray-100">
                  <h3 className="text-sm font-semibold mb-3">Premium users</h3>
                  {(premiumPanel?.subscribers ?? []).map((row) => (
                    <p key={row.user_id} className="text-sm py-1 truncate">{row.display_name || 'Unknown'} · {row.source} · {row.product_id || 'plan'} · {row.expires_at ? new Date(row.expires_at).toLocaleDateString() : '—'}</p>
                  ))}
                </div>
                <div className="bg-white dark:bg-slate-800 rounded-xl p-4 border border-gray-100">
                  <h3 className="text-sm font-semibold mb-3">Supporters</h3>
                  {(premiumPanel?.supporters ?? []).map((row) => (
                    <p key={row.user_id} className="text-sm py-1 truncate">{row.display_name || 'Unknown'} · tips {row.tip_count} · {row.supporter_until ? new Date(row.supporter_until).toLocaleDateString() : 'tip badge'}</p>
                  ))}
                </div>
                <div className="bg-white dark:bg-slate-800 rounded-xl p-4 border border-gray-100">
                  <h3 className="text-sm font-semibold mb-3">Audit</h3>
                  {(premiumPanel?.audit ?? []).slice(0, 20).map((row) => (
                    <p key={row.id} className="text-xs py-1">{row.action} · {row.reason}</p>
                  ))}
                </div>
                <div className="bg-white dark:bg-slate-800 rounded-xl p-4 border border-gray-100">
                  <h3 className="text-sm font-semibold mb-3">Gifts</h3>
                  {(premiumPanel?.gifts ?? []).map((row) => (
                    <p key={row.id} className="text-sm py-1 truncate">{row.buyer_name || 'Unknown'} → {row.recipient_name || 'Unknown'} · {row.status}</p>
                  ))}
                </div>
                <div className="bg-white dark:bg-slate-800 rounded-xl p-4 border border-gray-100">
                  <h3 className="text-sm font-semibold mb-3">Recent tips</h3>
                  {(premiumPanel?.tips ?? []).slice(0, 20).map((row) => (
                    <p key={row.id} className="text-sm py-1 truncate">{row.display_name || 'Unknown'} · ${(row.amount_cents / 100).toFixed(2)}</p>
                  ))}
                </div>
              </>
            )}
          </div>
        )}

        {tab === 'faq' && (
          <div className="bg-white dark:bg-slate-800 rounded-xl p-4 border border-gray-100 space-y-2">
            <h3 className="text-sm font-semibold">PRia FAQ editor</h3>
            <input value={faqId} onChange={(e) => setFaqId(e.target.value)} placeholder="FAQ id, e.g. aor" className="w-full border rounded-lg px-3 py-2 text-sm" />
            <input value={faqQuestion} onChange={(e) => setFaqQuestion(e.target.value)} placeholder="English question" className="w-full border rounded-lg px-3 py-2 text-sm" />
            <textarea value={faqAnswer} onChange={(e) => setFaqAnswer(e.target.value)} placeholder="English answer" className="w-full min-h-[96px] border rounded-lg px-3 py-2 text-sm" />
            <button
              onClick={async () => {
                const { error } = await supabase.rpc('admin_upsert_pria_faq', {
                  p_id: faqId,
                  p_question_en: faqQuestion,
                  p_answer_en: faqAnswer,
                  p_topic: faqId,
                });
                setAdminMessage(error ? error.message : 'FAQ saved.');
              }}
              className="w-full min-h-[44px] rounded-lg bg-red-600 text-white font-semibold"
            >
              Save FAQ
            </button>
            {adminMessage && <p className="text-xs text-gray-600">{adminMessage}</p>}
          </div>
        )}

        {/* Stats Tab */}
        {tab === 'stats' && (
          <div>
            {statsLoading ? (
              <p className="text-center text-gray-400 dark:text-slate-500 py-8">Loading stats...</p>
            ) : stats ? (
              <div className="space-y-3">
                <div className="grid grid-cols-2 gap-3">
                  <div className="bg-white dark:bg-slate-800 rounded-xl p-4 shadow-sm border border-gray-100 dark:border-slate-700 text-center">
                    <p className="text-3xl font-bold text-red-600 dark:text-red-400">{stats.totalUsers}</p>
                    <p className="text-sm text-gray-500 dark:text-slate-400 mt-1">Total Users</p>
                  </div>
                  <div className="bg-white dark:bg-slate-800 rounded-xl p-4 shadow-sm border border-gray-100 dark:border-slate-700 text-center">
                    <p className="text-3xl font-bold text-red-600 dark:text-red-400">{stats.totalReports}</p>
                    <p className="text-sm text-gray-500 dark:text-slate-400 mt-1">Total Reports</p>
                  </div>
                </div>

                <div className="bg-white dark:bg-slate-800 rounded-xl p-4 shadow-sm border border-gray-100 dark:border-slate-700">
                  <h3 className="text-sm font-semibold text-gray-700 dark:text-slate-200 mb-3">Reports by Status</h3>
                  {Object.entries(stats.reportsByStatus).length === 0 ? (
                    <p className="text-xs text-gray-400 dark:text-slate-500">No reports yet.</p>
                  ) : (
                    <div className="space-y-2">
                      {Object.entries(stats.reportsByStatus).map(([status, count]) => (
                        <div key={status} className="flex items-center justify-between">
                          <span className={`text-xs px-2 py-0.5 rounded-full font-medium capitalize ${statusColor[status] ?? statusColor.pending}`}>
                            {status}
                          </span>
                          <span className="text-sm font-bold text-gray-800 dark:text-slate-100">{count}</span>
                        </div>
                      ))}
                    </div>
                  )}
                </div>
              </div>
            ) : null}
          </div>
        )}
      </div>
    </div>
  );
}
