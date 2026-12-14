import { useCallback, useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import {
  Check,
  Edit3,
  Eye,
  Paperclip,
  Plus,
  Search,
  SlidersHorizontal,
  Trash2,
  X,
} from 'lucide-react';
import api, { getApiError } from '../api/client.js';
import { useAuth } from '../context/AuthContext.jsx';
import { useToast } from '../context/ToastContext.jsx';
import { CategoryBadge, PriorityBadge, StatusBadge } from '../components/Badges.jsx';
import TicketFormModal from '../components/TicketFormModal.jsx';
import {
  TICKET_CATEGORIES,
  TICKET_PRIORITIES,
  TICKET_STATUSES,
  formatRelativeTime,
} from '../utils/constants.js';

export default function TicketsPage({ refreshKey, onOpenCreateTicket, onTicketsChanged }) {
  const { user } = useAuth();
  const { showToast } = useToast();

  const [tickets, setTickets] = useState([]);
  const [technicians, setTechnicians] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  const [search, setSearch] = useState('');
  const [status, setStatus] = useState('All');
  const [priority, setPriority] = useState('All');
  const [category, setCategory] = useState('All');
  const [assignedTo, setAssignedTo] = useState('');
  const [sortBy, setSortBy] = useState('newest');

  const [editingTicket, setEditingTicket] = useState(null);
  const [deletingId, setDeletingId] = useState(null);

  const fetchTickets = useCallback(async () => {
    setLoading(true);
    setError('');
    try {
      const params = new URLSearchParams();
      if (search.trim()) params.set('search', search.trim());
      if (status !== 'All') params.set('status', status);
      if (priority !== 'All') params.set('priority', priority);
      if (category !== 'All') params.set('category', category);
      if (user?.role === 'admin' && assignedTo) params.set('assignedTo', assignedTo);
      params.set('sortBy', sortBy);

      const { data } = await api.get(`/tickets?${params.toString()}`);
      setTickets(data.tickets || []);
    } catch (err) {
      setError(getApiError(err));
    } finally {
      setLoading(false);
    }
  }, [search, status, priority, category, assignedTo, sortBy, user?.role]);

  useEffect(() => {
    const timer = setTimeout(fetchTickets, 180);
    return () => clearTimeout(timer);
  }, [fetchTickets, refreshKey]);

  useEffect(() => {
    if (user?.role === 'admin') {
      api
        .get('/users/technicians')
        .then(({ data }) => setTechnicians(data.technicians || []))
        .catch(() => {});
    }
  }, [user?.role]);

  const canModifyTicket = (ticket) => {
    if (user?.role === 'admin') return true;
    const ownerId = ticket.createdBy?._id || ticket.createdBy;
    return user?.role === 'employee' && ownerId === user?._id && ticket.status === 'Open';
  };

  const handleAssign = async (ticketId, technicianId) => {
    try {
      const { data } = await api.patch(`/tickets/${ticketId}/assign`, {
        technicianId: technicianId || null,
      });
      setTickets((prev) => prev.map((t) => (t._id === ticketId ? data.ticket : t)));
      showToast(data.message);
      onTicketsChanged?.();
    } catch (err) {
      showToast(getApiError(err), 'error');
    }
  };

  const handleAccept = async (ticketId) => {
    try {
      const { data } = await api.patch(`/tickets/${ticketId}/accept`);
      setTickets((prev) => prev.map((t) => (t._id === ticketId ? data.ticket : t)));
      showToast(data.message);
      onTicketsChanged?.();
    } catch (err) {
      showToast(getApiError(err), 'error');
    }
  };

  const handleDelete = async (ticket) => {
    if (!window.confirm(`Delete ticket ${ticket.ticketNumber} ("${ticket.title}")?`)) return;
    setDeletingId(ticket._id);
    try {
      const { data } = await api.delete(`/tickets/${ticket._id}`);
      setTickets((prev) => prev.filter((t) => t._id !== ticket._id));
      showToast(data.message || 'Ticket deleted');
      onTicketsChanged?.();
    } catch (err) {
      showToast(getApiError(err), 'error');
    } finally {
      setDeletingId(null);
    }
  };

  const resetFilters = () => {
    setSearch('');
    setStatus('All');
    setPriority('All');
    setCategory('All');
    setAssignedTo('');
    setSortBy('newest');
  };

  const hasActiveFilters =
    search || status !== 'All' || priority !== 'All' || category !== 'All' || assignedTo;

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold tracking-tight text-slate-900 dark:text-white">
            {user?.role === 'technician'
              ? 'Assigned Support Tickets'
              : user?.role === 'employee'
              ? 'My Support Tickets'
              : 'All Organization Tickets'}
          </h1>
          <p className="text-sm text-slate-500 dark:text-slate-400 mt-0.5">
            Search, filter, track, and manage IT support requests.
          </p>
        </div>

        {(user?.role === 'employee' || user?.role === 'admin') && (
          <button
            onClick={onOpenCreateTicket}
            className="inline-flex items-center gap-2 rounded-xl bg-indigo-600 px-4 py-2.5 text-sm font-semibold text-white shadow-sm hover:bg-indigo-700 transition cursor-pointer self-start sm:self-auto"
          >
            <Plus className="h-4 w-4" />
            New Ticket
          </button>
        )}
      </div>

      {/* Search & Filters */}
      <div className="rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-4 shadow-xs space-y-3">
        <div className="flex flex-col md:flex-row gap-3">
          <div className="relative flex-1">
            <Search className="absolute left-3.5 top-1/2 -translate-y-1/2 h-4 w-4 text-slate-400" />
            <input
              type="text"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="Search by ticket #, title, or problem description..."
              className="w-full rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-950 pl-10 pr-4 py-2 text-sm text-slate-900 dark:text-white focus:border-indigo-500 focus:bg-white dark:focus:bg-slate-900 focus:outline-none"
            />
          </div>

          <div className="flex flex-wrap items-center gap-2">
            <select
              value={status}
              onChange={(e) => setStatus(e.target.value)}
              className="rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-950 px-3 py-2 text-sm text-slate-700 dark:text-slate-200 focus:outline-none focus:border-indigo-500"
            >
              <option value="All">All Statuses</option>
              {TICKET_STATUSES.map((s) => (
                <option key={s} value={s}>
                  {s}
                </option>
              ))}
            </select>

            <select
              value={priority}
              onChange={(e) => setPriority(e.target.value)}
              className="rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-950 px-3 py-2 text-sm text-slate-700 dark:text-slate-200 focus:outline-none focus:border-indigo-500"
            >
              <option value="All">All Priorities</option>
              {TICKET_PRIORITIES.map((p) => (
                <option key={p} value={p}>
                  {p}
                </option>
              ))}
            </select>

            <select
              value={category}
              onChange={(e) => setCategory(e.target.value)}
              className="rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-950 px-3 py-2 text-sm text-slate-700 dark:text-slate-200 focus:outline-none focus:border-indigo-500"
            >
              <option value="All">All Categories</option>
              {TICKET_CATEGORIES.map((c) => (
                <option key={c} value={c}>
                  {c}
                </option>
              ))}
            </select>

            {user?.role === 'admin' && (
              <select
                value={assignedTo}
                onChange={(e) => setAssignedTo(e.target.value)}
                className="rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-950 px-3 py-2 text-sm text-slate-700 dark:text-slate-200 focus:outline-none focus:border-indigo-500"
              >
                <option value="">All Assignees</option>
                <option value="unassigned">Unassigned Only</option>
                {technicians.map((tech) => (
                  <option key={tech._id} value={tech._id}>
                    {tech.name}
                  </option>
                ))}
              </select>
            )}

            <select
              value={sortBy}
              onChange={(e) => setSortBy(e.target.value)}
              className="rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-950 px-3 py-2 text-sm text-slate-700 dark:text-slate-200 focus:outline-none focus:border-indigo-500"
            >
              <option value="newest">Newest First</option>
              <option value="oldest">Oldest First</option>
              <option value="priority">Highest Priority</option>
              <option value="updated">Recently Updated</option>
            </select>

            {hasActiveFilters && (
              <button
                onClick={resetFilters}
                className="inline-flex items-center gap-1 rounded-xl px-3 py-2 text-xs font-medium text-rose-600 dark:text-rose-400 hover:bg-rose-50 dark:hover:bg-rose-950/40 cursor-pointer"
              >
                <X className="h-3.5 w-3.5" />
                Reset
              </button>
            )}
          </div>
        </div>
      </div>

      {error && (
        <div className="rounded-xl border border-rose-200 dark:border-rose-800 bg-rose-50 dark:bg-rose-950/50 p-4 text-sm text-rose-700 dark:text-rose-300">
          {error}
        </div>
      )}

      {/* Tickets List */}
      <div className="rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 shadow-xs overflow-hidden">
        {loading ? (
          <div className="p-10 text-center text-sm text-slate-500">Loading tickets...</div>
        ) : tickets.length === 0 ? (
          <div className="p-12 text-center space-y-2">
            <SlidersHorizontal className="h-8 w-8 text-slate-300 dark:text-slate-600 mx-auto" />
            <p className="text-sm font-semibold text-slate-700 dark:text-slate-200">
              No matching tickets found
            </p>
            <p className="text-xs text-slate-500 dark:text-slate-400">
              Try adjusting your search query or filters.
            </p>
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-left border-collapse">
              <thead>
                <tr className="border-b border-slate-200 dark:border-slate-800 bg-slate-50/70 dark:bg-slate-950/50 text-[11px] font-semibold uppercase tracking-wider text-slate-500 dark:text-slate-400">
                  <th className="py-3.5 px-4">Ticket</th>
                  <th className="py-3.5 px-4">Category</th>
                  <th className="py-3.5 px-4">Priority</th>
                  <th className="py-3.5 px-4">Status</th>
                  <th className="py-3.5 px-4">Assigned To</th>
                  <th className="py-3.5 px-4">Updated</th>
                  <th className="py-3.5 px-4 text-right">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100 dark:divide-slate-800 text-sm">
                {tickets.map((ticket) => {
                  const editable = canModifyTicket(ticket);
                  return (
                    <tr
                      key={ticket._id}
                      className="hover:bg-slate-50/80 dark:hover:bg-slate-800/30 transition"
                    >
                      <td className="py-3.5 px-4 max-w-xs">
                        <div className="flex items-center gap-2 mb-0.5">
                          <Link
                            to={`/tickets/${ticket._id}`}
                            className="font-mono text-xs font-semibold text-indigo-600 dark:text-indigo-400 hover:underline"
                          >
                            {ticket.ticketNumber}
                          </Link>
                          {ticket.attachments?.length > 0 && (
                            <span
                              className="inline-flex items-center gap-0.5 text-[11px] text-slate-400"
                              title={`${ticket.attachments.length} attachment(s)`}
                            >
                              <Paperclip className="h-3 w-3" />
                              {ticket.attachments.length}
                            </span>
                          )}
                        </div>
                        <Link
                          to={`/tickets/${ticket._id}`}
                          className="font-medium text-slate-900 dark:text-white hover:text-indigo-600 dark:hover:text-indigo-400 line-clamp-1"
                        >
                          {ticket.title}
                        </Link>
                        <p className="text-xs text-slate-500 dark:text-slate-400 truncate">
                          by {ticket.createdBy?.name || 'Unknown'}
                        </p>
                      </td>

                      <td className="py-3.5 px-4">
                        <CategoryBadge category={ticket.category} />
                      </td>

                      <td className="py-3.5 px-4">
                        <PriorityBadge priority={ticket.priority} />
                      </td>

                      <td className="py-3.5 px-4">
                        <StatusBadge status={ticket.status} />
                      </td>

                      <td className="py-3.5 px-4">
                        {user?.role === 'admin' ? (
                          <select
                            value={ticket.assignedTo?._id || ''}
                            onChange={(e) => handleAssign(ticket._id, e.target.value)}
                            className="rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-950 px-2.5 py-1 text-xs text-slate-700 dark:text-slate-200 focus:border-indigo-500 focus:outline-none"
                          >
                            <option value="">Unassigned</option>
                            {technicians.map((tech) => (
                              <option key={tech._id} value={tech._id}>
                                {tech.name} ({tech.workload?.active || 0} active)
                              </option>
                            ))}
                          </select>
                        ) : (
                          <span className="text-xs text-slate-600 dark:text-slate-300">
                            {ticket.assignedTo?.name || (
                              <span className="text-slate-400 italic">Unassigned</span>
                            )}
                          </span>
                        )}
                      </td>

                      <td className="py-3.5 px-4 text-xs text-slate-500 dark:text-slate-400 whitespace-nowrap">
                        {formatRelativeTime(ticket.updatedAt)}
                      </td>

                      <td className="py-3.5 px-4 text-right">
                        <div className="inline-flex items-center justify-end gap-1.5">
                          {user?.role === 'technician' && ticket.status === 'Open' && (
                            <button
                              onClick={() => handleAccept(ticket._id)}
                              className="inline-flex items-center gap-1 rounded-lg bg-emerald-600 px-2.5 py-1 text-xs font-medium text-white hover:bg-emerald-700 transition cursor-pointer"
                              title="Accept ticket"
                            >
                              <Check className="h-3.5 w-3.5" />
                              Accept
                            </button>
                          )}

                          <Link
                            to={`/tickets/${ticket._id}`}
                            className="rounded-lg p-1.5 text-slate-500 hover:bg-slate-100 hover:text-indigo-600 dark:text-slate-400 dark:hover:bg-slate-800"
                            title="View Details"
                          >
                            <Eye className="h-4 w-4" />
                          </Link>

                          {editable && (
                            <>
                              <button
                                onClick={() => setEditingTicket(ticket)}
                                className="rounded-lg p-1.5 text-slate-500 hover:bg-slate-100 hover:text-indigo-600 dark:text-slate-400 dark:hover:bg-slate-800 cursor-pointer"
                                title="Edit Ticket"
                              >
                                <Edit3 className="h-4 w-4" />
                              </button>
                              <button
                                onClick={() => handleDelete(ticket)}
                                disabled={deletingId === ticket._id}
                                className="rounded-lg p-1.5 text-slate-500 hover:bg-rose-50 hover:text-rose-600 dark:text-slate-400 dark:hover:bg-rose-950/50 cursor-pointer"
                                title="Delete Ticket"
                              >
                                <Trash2 className="h-4 w-4" />
                              </button>
                            </>
                          )}
                        </div>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        )}
      </div>

      <TicketFormModal
        isOpen={Boolean(editingTicket)}
        initialTicket={editingTicket}
        onClose={() => setEditingTicket(null)}
        onSaved={(updated) => {
          setTickets((prev) => prev.map((t) => (t._id === updated._id ? updated : t)));
          onTicketsChanged?.();
        }}
      />
    </div>
  );
}
