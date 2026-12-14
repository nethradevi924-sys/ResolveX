import { useCallback, useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import {
  AlertTriangle,
  ArrowRight,
  CheckCircle2,
  Clock,
  FolderOpen,
  Layers,
  Plus,
  Timer,
  Wrench,
} from 'lucide-react';
import api, { getApiError } from '../api/client.js';
import { useAuth } from '../context/AuthContext.jsx';
import { CategoryBadge, PriorityBadge, StatusBadge } from '../components/Badges.jsx';
import { formatRelativeTime } from '../utils/constants.js';

export default function DashboardPage({ refreshKey, onOpenCreateTicket }) {
  const { user } = useAuth();
  const [analytics, setAnalytics] = useState(null);
  const [recentTickets, setRecentTickets] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  const loadData = useCallback(async () => {
    setLoading(true);
    setError('');
    try {
      const [analyticsRes, ticketsRes] = await Promise.all([
        api.get('/analytics/dashboard'),
        api.get('/tickets?limit=6&sortBy=newest'),
      ]);
      setAnalytics(analyticsRes.data);
      setRecentTickets(ticketsRes.data.tickets || []);
    } catch (err) {
      setError(getApiError(err));
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    loadData();
  }, [loadData, refreshKey]);

  const summary = analytics?.summary || {
    total: 0,
    open: 0,
    inProgress: 0,
    resolved: 0,
    closed: 0,
    pending: 0,
    critical: 0,
    unassigned: 0,
    avgResolutionHours: 0,
    resolutionRate: 0,
  };

  const roleHeadline = {
    employee: 'Your IT Support Overview',
    technician: 'Technician Resolution Queue',
    admin: 'IT Service Desk Operations',
  }[user?.role] || 'Dashboard';

  const kpiCards = [
    {
      label: user?.role === 'technician' ? 'Assigned Tickets' : 'Total Tickets',
      value: summary.total,
      sub: `${summary.resolutionRate}% resolved rate`,
      icon: Layers,
      accent: 'bg-indigo-50 text-indigo-600 dark:bg-indigo-950/60 dark:text-indigo-400',
    },
    {
      label: 'Pending Queue',
      value: summary.pending,
      sub: `${summary.open} Open • ${summary.inProgress} In Progress`,
      icon: FolderOpen,
      accent: 'bg-amber-50 text-amber-600 dark:bg-amber-950/60 dark:text-amber-400',
    },
    {
      label: 'Resolved & Closed',
      value: summary.resolved + summary.closed,
      sub: `${summary.resolved} Resolved • ${summary.closed} Closed`,
      icon: CheckCircle2,
      accent: 'bg-emerald-50 text-emerald-600 dark:bg-emerald-950/60 dark:text-emerald-400',
    },
    {
      label: user?.role === 'admin' && summary.unassigned > 0 ? 'Unassigned / Critical' : 'Avg Resolution Time',
      value:
        user?.role === 'admin' && summary.unassigned > 0
          ? `${summary.unassigned} / ${summary.critical}`
          : `${summary.avgResolutionHours}h`,
      sub:
        user?.role === 'admin' && summary.unassigned > 0
          ? `Avg resolution: ${summary.avgResolutionHours}h`
          : `${summary.critical} critical priority`,
      icon: user?.role === 'admin' && summary.unassigned > 0 ? AlertTriangle : Timer,
      accent:
        summary.critical > 0
          ? 'bg-rose-50 text-rose-600 dark:bg-rose-950/60 dark:text-rose-400'
          : 'bg-cyan-50 text-cyan-600 dark:bg-cyan-950/60 dark:text-cyan-400',
    },
  ];

  const maxTrendValue = Math.max(
    1,
    ...(analytics?.trend || []).flatMap((d) => [d.created, d.resolved])
  );

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold tracking-tight text-slate-900 dark:text-white">
            {roleHeadline}
          </h1>
          <p className="text-sm text-slate-500 dark:text-slate-400 mt-0.5">
            Welcome back, {user?.name}. Here is the live snapshot of support activity.
          </p>
        </div>

        <div className="flex items-center gap-3">
          {(user?.role === 'employee' || user?.role === 'admin') && (
            <button
              onClick={onOpenCreateTicket}
              className="inline-flex items-center gap-2 rounded-xl bg-indigo-600 px-4 py-2.5 text-sm font-semibold text-white shadow-sm hover:bg-indigo-700 transition cursor-pointer"
            >
              <Plus className="h-4 w-4" />
              Create Ticket
            </button>
          )}
          <Link
            to="/tickets"
            className="inline-flex items-center gap-2 rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 px-4 py-2.5 text-sm font-medium text-slate-700 dark:text-slate-200 hover:bg-slate-50 dark:hover:bg-slate-800 transition"
          >
            View All Tickets
            <ArrowRight className="h-4 w-4" />
          </Link>
        </div>
      </div>

      {error && (
        <div className="rounded-xl border border-rose-200 dark:border-rose-800 bg-rose-50 dark:bg-rose-950/50 p-4 text-sm text-rose-700 dark:text-rose-300">
          {error}
        </div>
      )}

      {/* KPI Cards */}
      <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-4 gap-4">
        {kpiCards.map((card) => {
          const Icon = card.icon;
          return (
            <div
              key={card.label}
              className="rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-5 shadow-xs"
            >
              <div className="flex items-center justify-between">
                <span className="text-xs font-semibold uppercase tracking-wider text-slate-500 dark:text-slate-400">
                  {card.label}
                </span>
                <div className={`rounded-xl p-2 ${card.accent}`}>
                  <Icon className="h-4 w-4" />
                </div>
              </div>
              <div className="mt-3 text-3xl font-bold text-slate-900 dark:text-white">
                {loading ? '—' : card.value}
              </div>
              <p className="mt-1 text-xs text-slate-500 dark:text-slate-400">{card.sub}</p>
            </div>
          );
        })}
      </div>

      {/* Charts & Breakdown */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        {/* 7-Day Trend */}
        <div className="lg:col-span-2 rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-5 shadow-xs">
          <div className="flex items-center justify-between mb-5">
            <div>
              <h2 className="text-base font-semibold text-slate-900 dark:text-white">
                7-Day Ticket Volume
              </h2>
              <p className="text-xs text-slate-500 dark:text-slate-400">
                Created vs. resolved tickets over the last week
              </p>
            </div>
            <div className="flex items-center gap-4 text-xs">
              <span className="flex items-center gap-1.5 text-slate-600 dark:text-slate-300">
                <span className="h-2.5 w-2.5 rounded-xs bg-indigo-500" />
                Created
              </span>
              <span className="flex items-center gap-1.5 text-slate-600 dark:text-slate-300">
                <span className="h-2.5 w-2.5 rounded-xs bg-emerald-500" />
                Resolved
              </span>
            </div>
          </div>

          <div className="grid grid-cols-7 gap-2 sm:gap-3 items-end h-44 pt-4">
            {(analytics?.trend || []).map((day) => (
              <div key={day.key} className="flex flex-col items-center h-full justify-end gap-2">
                <div className="flex items-end gap-1 h-32 w-full justify-center">
                  <div
                    className="w-3 sm:w-4 rounded-t-md bg-indigo-500/90 transition-all"
                    style={{ height: `${Math.max(6, (day.created / maxTrendValue) * 100)}%` }}
                    title={`${day.created} created`}
                  />
                  <div
                    className="w-3 sm:w-4 rounded-t-md bg-emerald-500/90 transition-all"
                    style={{ height: `${Math.max(6, (day.resolved / maxTrendValue) * 100)}%` }}
                    title={`${day.resolved} resolved`}
                  />
                </div>
                <span className="text-[10px] sm:text-xs text-slate-500 dark:text-slate-400 text-center truncate w-full">
                  {day.label.split(',')[0]}
                </span>
              </div>
            ))}
          </div>
        </div>

        {/* Priority Breakdown */}
        <div className="rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-5 shadow-xs">
          <h2 className="text-base font-semibold text-slate-900 dark:text-white">
            Tickets by Priority
          </h2>
          <p className="text-xs text-slate-500 dark:text-slate-400 mb-5">
            Distribution across urgency levels
          </p>

          <div className="space-y-4">
            {(analytics?.breakdowns?.byPriority || []).map((item) => {
              const pct = summary.total > 0 ? Math.round((item.count / summary.total) * 100) : 0;
              const barColor = {
                Critical: 'bg-rose-500',
                High: 'bg-orange-500',
                Medium: 'bg-indigo-500',
                Low: 'bg-slate-400',
              }[item.name];

              return (
                <div key={item.name} className="space-y-1.5">
                  <div className="flex items-center justify-between text-xs">
                    <span className="font-medium text-slate-700 dark:text-slate-300">
                      {item.name}
                    </span>
                    <span className="text-slate-500 dark:text-slate-400">
                      {item.count} ({pct}%)
                    </span>
                  </div>
                  <div className="h-2 rounded-full bg-slate-100 dark:bg-slate-800 overflow-hidden">
                    <div
                      className={`h-full rounded-full ${barColor}`}
                      style={{ width: `${pct}%` }}
                    />
                  </div>
                </div>
              );
            })}
          </div>
        </div>
      </div>

      {/* Recent Tickets */}
      <div className="rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 shadow-xs overflow-hidden">
        <div className="flex items-center justify-between px-5 py-4 border-b border-slate-200 dark:border-slate-800">
          <div>
            <h2 className="text-base font-semibold text-slate-900 dark:text-white">
              Recent Support Tickets
            </h2>
            <p className="text-xs text-slate-500 dark:text-slate-400">
              Latest updates across your visible queue
            </p>
          </div>
          <Link
            to="/tickets"
            className="text-xs font-semibold text-indigo-600 dark:text-indigo-400 hover:underline"
          >
            Manage all →
          </Link>
        </div>

        {loading ? (
          <div className="p-8 text-center text-sm text-slate-500">Loading tickets...</div>
        ) : recentTickets.length === 0 ? (
          <div className="p-10 text-center space-y-2">
            <Wrench className="h-8 w-8 text-slate-300 dark:text-slate-600 mx-auto" />
            <p className="text-sm font-medium text-slate-700 dark:text-slate-300">
              No tickets in your queue yet
            </p>
            <p className="text-xs text-slate-500 dark:text-slate-400">
              {user?.role === 'employee'
                ? 'Click "Create Ticket" to report a technical problem.'
                : 'Tickets assigned or created will appear here.'}
            </p>
          </div>
        ) : (
          <div className="divide-y divide-slate-100 dark:divide-slate-800">
            {recentTickets.map((ticket) => (
              <Link
                key={ticket._id}
                to={`/tickets/${ticket._id}`}
                className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 px-5 py-3.5 hover:bg-slate-50 dark:hover:bg-slate-800/40 transition"
              >
                <div className="min-w-0 space-y-1">
                  <div className="flex items-center gap-2 flex-wrap">
                    <span className="font-mono text-xs font-semibold text-indigo-600 dark:text-indigo-400">
                      {ticket.ticketNumber}
                    </span>
                    <CategoryBadge category={ticket.category} />
                    <span className="text-xs text-slate-400 flex items-center gap-1">
                      <Clock className="h-3 w-3" />
                      {formatRelativeTime(ticket.createdAt)}
                    </span>
                  </div>
                  <p className="text-sm font-medium text-slate-900 dark:text-white truncate">
                    {ticket.title}
                  </p>
                  <p className="text-xs text-slate-500 dark:text-slate-400">
                    Reporter: {ticket.createdBy?.name || 'Unknown'} •{' '}
                    {ticket.assignedTo ? `Tech: ${ticket.assignedTo.name}` : 'Unassigned'}
                  </p>
                </div>

                <div className="flex items-center gap-2 shrink-0">
                  <PriorityBadge priority={ticket.priority} />
                  <StatusBadge status={ticket.status} />
                </div>
              </Link>
            ))}
          </div>
        )}
      </div>
    </div>
  );
}
