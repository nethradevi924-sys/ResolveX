import { useCallback, useEffect, useState } from 'react';
import { Award, BarChart3, Clock, Mail, RefreshCw, TrendingUp } from 'lucide-react';
import api, { getApiError } from '../api/client.js';
import { useAuth } from '../context/AuthContext.jsx';
import { PriorityBadge } from '../components/Badges.jsx';
import { formatDateTime } from '../utils/constants.js';

export default function AnalyticsPage({ refreshKey }) {
  const { user } = useAuth();
  const [data, setData] = useState(null);
  const [notifications, setNotifications] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  const loadAnalytics = useCallback(async () => {
    setLoading(true);
    setError('');
    try {
      const requests = [api.get('/analytics/dashboard')];
      if (user?.role === 'admin') {
        requests.push(api.get('/analytics/notifications'));
      }
      const [analyticsRes, notifRes] = await Promise.all(requests);
      setData(analyticsRes.data);
      if (notifRes) setNotifications(notifRes.data.notifications || []);
    } catch (err) {
      setError(getApiError(err));
    } finally {
      setLoading(false);
    }
  }, [user?.role]);

  useEffect(() => {
    loadAnalytics();
  }, [loadAnalytics, refreshKey]);

  const summary = data?.summary || {};
  const maxCategory = Math.max(
    1,
    ...(data?.breakdowns?.byCategory || []).map((c) => c.count)
  );

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold tracking-tight text-slate-900 dark:text-white">
            Resolution Time & Performance Analytics
          </h1>
          <p className="text-sm text-slate-500 dark:text-slate-400 mt-0.5">
            Monitor SLA resolution speed, category hotspots, and team throughput.
          </p>
        </div>

        <button
          onClick={loadAnalytics}
          className="inline-flex items-center gap-2 rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 px-3.5 py-2 text-sm font-medium text-slate-700 dark:text-slate-200 hover:bg-slate-50 dark:hover:bg-slate-800 cursor-pointer self-start"
        >
          <RefreshCw className="h-4 w-4" />
          Refresh
        </button>
      </div>

      {error && (
        <div className="rounded-xl border border-rose-200 dark:border-rose-800 bg-rose-50 dark:bg-rose-950/50 p-4 text-sm text-rose-700 dark:text-rose-300">
          {error}
        </div>
      )}

      {loading ? (
        <div className="p-10 text-center text-sm text-slate-500">Loading analytics...</div>
      ) : (
        <>
          {/* Resolution SLA KPIs */}
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
            <div className="rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-5 shadow-xs">
              <div className="flex items-center justify-between text-xs font-semibold uppercase tracking-wider text-slate-500">
                Average Resolution
                <Clock className="h-4 w-4 text-indigo-500" />
              </div>
              <p className="mt-3 text-3xl font-bold text-slate-900 dark:text-white">
                {summary.avgResolutionHours}h
              </p>
              <p className="mt-1 text-xs text-slate-500">
                Fastest: {summary.minResolutionHours}h • Slowest: {summary.maxResolutionHours}h
              </p>
            </div>

            <div className="rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-5 shadow-xs">
              <div className="flex items-center justify-between text-xs font-semibold uppercase tracking-wider text-slate-500">
                Resolution Rate
                <TrendingUp className="h-4 w-4 text-emerald-500" />
              </div>
              <p className="mt-3 text-3xl font-bold text-slate-900 dark:text-white">
                {summary.resolutionRate}%
              </p>
              <p className="mt-1 text-xs text-slate-500">
                {summary.resolved + summary.closed} of {summary.total} tickets completed
              </p>
            </div>

            <div className="rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-5 shadow-xs">
              <div className="flex items-center justify-between text-xs font-semibold uppercase tracking-wider text-slate-500">
                Active Backlog
                <BarChart3 className="h-4 w-4 text-amber-500" />
              </div>
              <p className="mt-3 text-3xl font-bold text-slate-900 dark:text-white">
                {summary.pending}
              </p>
              <p className="mt-1 text-xs text-slate-500">
                {summary.open} Open • {summary.inProgress} In Progress
              </p>
            </div>

            <div className="rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-5 shadow-xs">
              <div className="flex items-center justify-between text-xs font-semibold uppercase tracking-wider text-slate-500">
                Critical Tickets
                <Award className="h-4 w-4 text-rose-500" />
              </div>
              <p className="mt-3 text-3xl font-bold text-slate-900 dark:text-white">
                {summary.critical}
              </p>
              <p className="mt-1 text-xs text-slate-500">
                {summary.unassigned} currently unassigned
              </p>
            </div>
          </div>

          <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
            {/* Avg Resolution Time by Priority */}
            <div className="rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-6 shadow-xs space-y-4">
              <div>
                <h2 className="text-base font-semibold text-slate-900 dark:text-white">
                  Avg Resolution Time by Priority
                </h2>
                <p className="text-xs text-slate-500 dark:text-slate-400">
                  Average hours from ticket creation to resolution
                </p>
              </div>
              <div className="space-y-3">
                {(data?.avgResolutionByPriority || []).map((row) => (
                  <div
                    key={row.priority}
                    className="flex items-center justify-between rounded-xl border border-slate-100 dark:border-slate-800 bg-slate-50/70 dark:bg-slate-950/60 px-4 py-3"
                  >
                    <div className="flex items-center gap-3">
                      <PriorityBadge priority={row.priority} />
                      <span className="text-xs text-slate-500 dark:text-slate-400">
                        {row.resolvedCount} resolved
                      </span>
                    </div>
                    <span className="font-mono text-sm font-semibold text-slate-900 dark:text-white">
                      {row.resolvedCount > 0 ? `${row.avgHours} hrs` : '—'}
                    </span>
                  </div>
                ))}
              </div>
            </div>

            {/* Category Breakdown */}
            <div className="rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-6 shadow-xs space-y-4">
              <div>
                <h2 className="text-base font-semibold text-slate-900 dark:text-white">
                  Issue Category Breakdown
                </h2>
                <p className="text-xs text-slate-500 dark:text-slate-400">
                  Where employees experience the most technical issues
                </p>
              </div>
              <div className="space-y-3.5">
                {(data?.breakdowns?.byCategory || []).map((cat) => (
                  <div key={cat.name} className="space-y-1">
                    <div className="flex justify-between text-xs">
                      <span className="font-medium text-slate-700 dark:text-slate-300">
                        {cat.name}
                      </span>
                      <span className="font-semibold text-slate-900 dark:text-white">
                        {cat.count}
                      </span>
                    </div>
                    <div className="h-2 rounded-full bg-slate-100 dark:bg-slate-800 overflow-hidden">
                      <div
                        className="h-full rounded-full bg-indigo-500"
                        style={{ width: `${(cat.count / maxCategory) * 100}%` }}
                      />
                    </div>
                  </div>
                ))}
              </div>
            </div>
          </div>

          {/* Admin Technician Performance */}
          {user?.role === 'admin' && (
            <div className="rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 shadow-xs overflow-hidden">
              <div className="px-6 py-4 border-b border-slate-200 dark:border-slate-800">
                <h2 className="text-base font-semibold text-slate-900 dark:text-white">
                  IT Technician Performance
                </h2>
                <p className="text-xs text-slate-500 dark:text-slate-400">
                  Workload distribution and average resolution speed per technician
                </p>
              </div>
              <div className="overflow-x-auto">
                <table className="w-full text-left border-collapse text-sm">
                  <thead>
                    <tr className="border-b border-slate-200 dark:border-slate-800 bg-slate-50/70 dark:bg-slate-950/50 text-[11px] font-semibold uppercase tracking-wider text-slate-500">
                      <th className="py-3 px-5">Technician</th>
                      <th className="py-3 px-5">Specialty</th>
                      <th className="py-3 px-5">Assigned</th>
                      <th className="py-3 px-5">Active</th>
                      <th className="py-3 px-5">Resolved</th>
                      <th className="py-3 px-5">Avg Time</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-100 dark:divide-slate-800">
                    {(data?.technicianPerformance || []).map((tech) => (
                      <tr key={tech._id}>
                        <td className="py-3.5 px-5">
                          <p className="font-semibold text-slate-900 dark:text-white">
                            {tech.name}
                          </p>
                          <p className="text-xs text-slate-400">{tech.email}</p>
                        </td>
                        <td className="py-3.5 px-5 text-xs text-slate-600 dark:text-slate-300">
                          {tech.specialty || 'General Support'}
                        </td>
                        <td className="py-3.5 px-5 font-medium">{tech.assignedTotal}</td>
                        <td className="py-3.5 px-5 text-amber-600 dark:text-amber-400 font-medium">
                          {tech.activeCount}
                        </td>
                        <td className="py-3.5 px-5 text-emerald-600 dark:text-emerald-400 font-medium">
                          {tech.resolvedCount}
                        </td>
                        <td className="py-3.5 px-5 font-mono text-xs">
                          {tech.resolvedCount > 0 ? `${tech.avgResolutionHours} hrs` : '—'}
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </div>
          )}

          {/* Email Notification Dispatch Log (Admin) */}
          {user?.role === 'admin' && (
            <div className="rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 shadow-xs overflow-hidden">
              <div className="px-6 py-4 border-b border-slate-200 dark:border-slate-800 flex items-center justify-between">
                <div>
                  <h2 className="text-base font-semibold text-slate-900 dark:text-white flex items-center gap-2">
                    <Mail className="h-4 w-4 text-indigo-500" />
                    Recent Email Notification Events
                  </h2>
                  <p className="text-xs text-slate-500 dark:text-slate-400">
                    Automated alerts dispatched via Nodemailer on ticket creation, assignment, and
                    resolution
                  </p>
                </div>
              </div>

              {notifications.length === 0 ? (
                <div className="p-6 text-sm text-slate-400">
                  No email notifications dispatched yet in this session. Create, assign, or update a
                  ticket to trigger alerts.
                </div>
              ) : (
                <div className="divide-y divide-slate-100 dark:divide-slate-800 max-h-72 overflow-y-auto">
                  {notifications.map((n) => (
                    <div
                      key={n.id}
                      className="px-6 py-3 flex flex-col sm:flex-row sm:items-center justify-between gap-2 text-xs"
                    >
                      <div className="space-y-0.5">
                        <p className="font-semibold text-slate-800 dark:text-slate-200">
                          {n.subject}
                        </p>
                        <p className="text-slate-500 dark:text-slate-400">
                          To: {n.to} • Mode: <span className="uppercase">{n.mode}</span>
                        </p>
                      </div>
                      <span className="text-slate-400 shrink-0">{formatDateTime(n.sentAt)}</span>
                    </div>
                  ))}
                </div>
              )}
            </div>
          )}
        </>
      )}
    </div>
  );
}
