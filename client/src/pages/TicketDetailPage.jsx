import { useCallback, useEffect, useState } from 'react';
import { Link, useNavigate, useParams } from 'react-router-dom';
import {
  ArrowLeft,
  CheckCircle2,
  Clock,
  Edit3,
  FileText,
  History,
  MessageSquare,
  Paperclip,
  Send,
  Trash2,
  Upload,
  UserCog,
} from 'lucide-react';
import api, { getApiError } from '../api/client.js';
import { useAuth } from '../context/AuthContext.jsx';
import { useToast } from '../context/ToastContext.jsx';
import { CategoryBadge, PriorityBadge, RoleBadge, StatusBadge } from '../components/Badges.jsx';
import TicketFormModal from '../components/TicketFormModal.jsx';
import { TICKET_STATUSES, formatDateTime } from '../utils/constants.js';

export default function TicketDetailPage({ onTicketsChanged }) {
  const { id } = useParams();
  const navigate = useNavigate();
  const { user } = useAuth();
  const { showToast } = useToast();

  const [ticket, setTicket] = useState(null);
  const [technicians, setTechnicians] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  const [commentText, setCommentText] = useState('');
  const [postingComment, setPostingComment] = useState(false);

  const [statusDraft, setStatusDraft] = useState('');
  const [resolutionNotes, setResolutionNotes] = useState('');
  const [savingStatus, setSavingStatus] = useState(false);
  const [assigning, setAssigning] = useState(false);

  const [editModalOpen, setEditModalOpen] = useState(false);
  const [uploadingFiles, setUploadingFiles] = useState(false);

  const loadTicket = useCallback(async () => {
    setLoading(true);
    setError('');
    try {
      const { data } = await api.get(`/tickets/${id}`);
      setTicket(data.ticket);
      setStatusDraft(data.ticket.status);
      setResolutionNotes(data.ticket.resolutionNotes || '');
    } catch (err) {
      setError(getApiError(err));
    } finally {
      setLoading(false);
    }
  }, [id]);

  useEffect(() => {
    loadTicket();
  }, [loadTicket]);

  useEffect(() => {
    if (user?.role === 'admin') {
      api
        .get('/users/technicians')
        .then(({ data }) => setTechnicians(data.technicians || []))
        .catch(() => {});
    }
  }, [user?.role]);

  const isAdmin = user?.role === 'admin';
  const isOwner = ticket && (ticket.createdBy?._id || ticket.createdBy) === user?._id;
  const isAssignedTech = ticket && (ticket.assignedTo?._id || ticket.assignedTo) === user?._id;
  const canEditOrDelete = Boolean(
    ticket && (isAdmin || (user?.role === 'employee' && isOwner && ticket.status === 'Open'))
  );
  const canUpdateStatus = Boolean(ticket && (isAdmin || isAssignedTech));

  const handleAssign = async (technicianId) => {
    setAssigning(true);
    try {
      const { data } = await api.patch(`/tickets/${ticket._id}/assign`, {
        technicianId: technicianId || null,
      });
      setTicket(data.ticket);
      showToast(data.message);
      onTicketsChanged?.();
    } catch (err) {
      showToast(getApiError(err), 'error');
    } finally {
      setAssigning(false);
    }
  };

  const handleAccept = async () => {
    setSavingStatus(true);
    try {
      const { data } = await api.patch(`/tickets/${ticket._id}/accept`);
      setTicket(data.ticket);
      setStatusDraft(data.ticket.status);
      showToast(data.message);
      onTicketsChanged?.();
    } catch (err) {
      showToast(getApiError(err), 'error');
    } finally {
      setSavingStatus(false);
    }
  };

  const handleStatusSave = async (e) => {
    e.preventDefault();
    if (statusDraft === 'Resolved' && !resolutionNotes.trim()) {
      showToast('Please enter resolution notes before resolving this ticket.', 'error');
      return;
    }

    setSavingStatus(true);
    try {
      const { data } = await api.patch(`/tickets/${ticket._id}/status`, {
        status: statusDraft,
        resolutionNotes: resolutionNotes.trim(),
      });
      setTicket(data.ticket);
      showToast(data.message);
      onTicketsChanged?.();
    } catch (err) {
      showToast(getApiError(err), 'error');
    } finally {
      setSavingStatus(false);
    }
  };

  const handleAddComment = async (e) => {
    e.preventDefault();
    if (!commentText.trim()) return;
    setPostingComment(true);
    try {
      const { data } = await api.post(`/tickets/${ticket._id}/comments`, {
        message: commentText.trim(),
      });
      setTicket(data.ticket);
      setCommentText('');
      showToast('Comment posted');
    } catch (err) {
      showToast(getApiError(err), 'error');
    } finally {
      setPostingComment(false);
    }
  };

  const handleUploadMore = async (e) => {
    const files = Array.from(e.target.files || []);
    if (!files.length) return;
    setUploadingFiles(true);
    try {
      const fd = new FormData();
      files.forEach((f) => fd.append('attachments', f));
      const { data } = await api.post(`/tickets/${ticket._id}/attachments`, fd);
      setTicket(data.ticket);
      showToast(data.message);
    } catch (err) {
      showToast(getApiError(err), 'error');
    } finally {
      setUploadingFiles(false);
      e.target.value = '';
    }
  };

  const handleDelete = async () => {
    if (!window.confirm(`Permanently delete ticket ${ticket.ticketNumber}?`)) return;
    try {
      await api.delete(`/tickets/${ticket._id}`);
      showToast(`Ticket ${ticket.ticketNumber} deleted`);
      onTicketsChanged?.();
      navigate('/tickets');
    } catch (err) {
      showToast(getApiError(err), 'error');
    }
  };

  if (loading) {
    return <div className="p-10 text-center text-sm text-slate-500">Loading ticket details...</div>;
  }

  if (error || !ticket) {
    return (
      <div className="space-y-4">
        <Link
          to="/tickets"
          className="inline-flex items-center gap-2 text-sm font-medium text-indigo-600 dark:text-indigo-400 hover:underline"
        >
          <ArrowLeft className="h-4 w-4" />
          Back to Tickets
        </Link>
        <div className="rounded-2xl border border-rose-200 dark:border-rose-800 bg-rose-50 dark:bg-rose-950/50 p-6 text-sm text-rose-700 dark:text-rose-300">
          {error || 'Ticket not found'}
        </div>
      </div>
    );
  }

  return (
    <div className="space-y-6">
      {/* Top Bar */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div className="space-y-2">
          <Link
            to="/tickets"
            className="inline-flex items-center gap-1.5 text-xs font-medium text-slate-500 hover:text-indigo-600 dark:text-slate-400 dark:hover:text-indigo-400"
          >
            <ArrowLeft className="h-3.5 w-3.5" />
            Back to Tickets
          </Link>
          <div className="flex items-center gap-2.5 flex-wrap">
            <span className="font-mono text-sm font-bold text-indigo-600 dark:text-indigo-400 bg-indigo-50 dark:bg-indigo-950/60 px-2.5 py-1 rounded-lg">
              {ticket.ticketNumber}
            </span>
            <StatusBadge status={ticket.status} />
            <PriorityBadge priority={ticket.priority} />
            <CategoryBadge category={ticket.category} />
          </div>
          <h1 className="text-xl sm:text-2xl font-bold text-slate-900 dark:text-white">
            {ticket.title}
          </h1>
        </div>

        {canEditOrDelete && (
          <div className="flex items-center gap-2 shrink-0">
            <button
              onClick={() => setEditModalOpen(true)}
              className="inline-flex items-center gap-1.5 rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 px-3.5 py-2 text-sm font-medium text-slate-700 dark:text-slate-200 hover:bg-slate-50 dark:hover:bg-slate-800 cursor-pointer"
            >
              <Edit3 className="h-4 w-4" />
              Edit
            </button>
            <button
              onClick={handleDelete}
              className="inline-flex items-center gap-1.5 rounded-xl border border-rose-200 dark:border-rose-800 bg-rose-50 dark:bg-rose-950/40 px-3.5 py-2 text-sm font-medium text-rose-600 dark:text-rose-400 hover:bg-rose-100 dark:hover:bg-rose-950 cursor-pointer"
            >
              <Trash2 className="h-4 w-4" />
              Delete
            </button>
          </div>
        )}
      </div>

      {/* Main Grid */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        {/* Left Column */}
        <div className="lg:col-span-2 space-y-6">
          {/* Problem Description */}
          <div className="rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-6 shadow-xs space-y-4">
            <h2 className="text-sm font-semibold uppercase tracking-wider text-slate-500 dark:text-slate-400">
              Problem Description
            </h2>
            <p className="text-sm leading-relaxed text-slate-700 dark:text-slate-200 whitespace-pre-wrap">
              {ticket.description}
            </p>

            {/* Attachments */}
            <div className="pt-4 border-t border-slate-100 dark:border-slate-800">
              <div className="flex items-center justify-between mb-3">
                <h3 className="text-xs font-semibold uppercase tracking-wider text-slate-500 dark:text-slate-400 flex items-center gap-1.5">
                  <Paperclip className="h-3.5 w-3.5" />
                  Attachments ({ticket.attachments?.length || 0})
                </h3>
                <label className="inline-flex items-center gap-1.5 text-xs font-semibold text-indigo-600 dark:text-indigo-400 hover:underline cursor-pointer">
                  <Upload className="h-3.5 w-3.5" />
                  {uploadingFiles ? 'Uploading...' : 'Add File'}
                  <input
                    type="file"
                    multiple
                    disabled={uploadingFiles}
                    onChange={handleUploadMore}
                    className="hidden"
                    accept="image/*,.pdf,.txt,.csv,.json,.zip"
                  />
                </label>
              </div>

              {ticket.attachments?.length > 0 ? (
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                  {ticket.attachments.map((file) => (
                    <a
                      key={file._id || file.filename}
                      href={file.url}
                      target="_blank"
                      rel="noreferrer"
                      className="flex items-center gap-3 rounded-xl border border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-slate-950 p-3 hover:border-indigo-400 transition"
                    >
                      <FileText className="h-5 w-5 text-indigo-500 shrink-0" />
                      <div className="min-w-0">
                        <p className="text-xs font-medium text-slate-800 dark:text-slate-200 truncate">
                          {file.originalName}
                        </p>
                        <p className="text-[11px] text-slate-400">
                          {(file.size / 1024).toFixed(1)} KB
                        </p>
                      </div>
                    </a>
                  ))}
                </div>
              ) : (
                <p className="text-xs text-slate-400">No files attached to this ticket.</p>
              )}
            </div>
          </div>

          {/* Resolution Notes Callout */}
          {ticket.resolutionNotes && (
            <div className="rounded-2xl border border-emerald-200 dark:border-emerald-800/70 bg-emerald-50/70 dark:bg-emerald-950/30 p-5 space-y-2">
              <div className="flex items-center gap-2 text-emerald-700 dark:text-emerald-300 font-semibold text-sm">
                <CheckCircle2 className="h-4 w-4" />
                IT Resolution Notes
              </div>
              <p className="text-sm text-emerald-900 dark:text-emerald-100 whitespace-pre-wrap">
                {ticket.resolutionNotes}
              </p>
            </div>
          )}

          {/* Comments */}
          <div className="rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-6 shadow-xs space-y-5">
            <h2 className="text-base font-semibold text-slate-900 dark:text-white flex items-center gap-2">
              <MessageSquare className="h-4 w-4 text-indigo-500" />
              Comments & Discussion ({ticket.comments?.length || 0})
            </h2>

            <div className="space-y-3">
              {ticket.comments?.length > 0 ? (
                ticket.comments.map((c) => (
                  <div
                    key={c._id}
                    className="rounded-xl border border-slate-100 dark:border-slate-800 bg-slate-50/80 dark:bg-slate-950/60 p-4 space-y-1.5"
                  >
                    <div className="flex items-center justify-between gap-2 flex-wrap">
                      <div className="flex items-center gap-2">
                        <span className="text-sm font-semibold text-slate-900 dark:text-white">
                          {c.authorName}
                        </span>
                        <RoleBadge role={c.authorRole} />
                      </div>
                      <span className="text-xs text-slate-400">{formatDateTime(c.createdAt)}</span>
                    </div>
                    <p className="text-sm text-slate-700 dark:text-slate-300 whitespace-pre-wrap">
                      {c.message}
                    </p>
                  </div>
                ))
              ) : (
                <p className="text-sm text-slate-400">
                  No comments yet. Start the conversation below.
                </p>
              )}
            </div>

            <form onSubmit={handleAddComment} className="space-y-3 pt-2">
              <textarea
                rows={3}
                value={commentText}
                onChange={(e) => setCommentText(e.target.value)}
                placeholder="Write a comment or update for the support team..."
                className="w-full rounded-xl border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950 px-3.5 py-2.5 text-sm text-slate-900 dark:text-white focus:border-indigo-500 focus:outline-none focus:ring-2 focus:ring-indigo-500/20"
              />
              <div className="flex justify-end">
                <button
                  type="submit"
                  disabled={postingComment || !commentText.trim()}
                  className="inline-flex items-center gap-2 rounded-xl bg-indigo-600 px-4 py-2 text-sm font-semibold text-white hover:bg-indigo-700 disabled:opacity-50 transition cursor-pointer"
                >
                  <Send className="h-3.5 w-3.5" />
                  {postingComment ? 'Posting...' : 'Post Comment'}
                </button>
              </div>
            </form>
          </div>
        </div>

        {/* Right Sidebar */}
        <div className="space-y-6">
          {/* Admin Assignment */}
          {isAdmin && (
            <div className="rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-5 shadow-xs space-y-3">
              <h3 className="text-sm font-semibold text-slate-900 dark:text-white flex items-center gap-2">
                <UserCog className="h-4 w-4 text-indigo-500" />
                Assign IT Technician
              </h3>
              <select
                disabled={assigning}
                value={ticket.assignedTo?._id || ''}
                onChange={(e) => handleAssign(e.target.value)}
                className="w-full rounded-xl border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950 px-3 py-2.5 text-sm text-slate-900 dark:text-white focus:border-indigo-500 focus:outline-none"
              >
                <option value="">Unassigned</option>
                {technicians.map((tech) => (
                  <option key={tech._id} value={tech._id}>
                    {tech.name} — {tech.specialty || 'Support'} ({tech.workload?.active || 0} active)
                  </option>
                ))}
              </select>
            </div>
          )}

          {/* Technician / Admin Status Controls */}
          {canUpdateStatus && (
            <div className="rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-5 shadow-xs space-y-4">
              <h3 className="text-sm font-semibold text-slate-900 dark:text-white">
                Resolution Workflow
              </h3>

              {ticket.status === 'Open' && (
                <button
                  type="button"
                  disabled={savingStatus}
                  onClick={handleAccept}
                  className="w-full rounded-xl bg-emerald-600 px-4 py-2.5 text-sm font-semibold text-white hover:bg-emerald-700 disabled:opacity-60 transition cursor-pointer"
                >
                  Accept Support Request
                </button>
              )}

              <form onSubmit={handleStatusSave} className="space-y-3">
                <div>
                  <label className="block text-xs font-medium text-slate-500 dark:text-slate-400 mb-1">
                    Ticket Status
                  </label>
                  <select
                    value={statusDraft}
                    onChange={(e) => setStatusDraft(e.target.value)}
                    className="w-full rounded-xl border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950 px-3 py-2 text-sm text-slate-900 dark:text-white focus:border-indigo-500 focus:outline-none"
                  >
                    {TICKET_STATUSES.map((s) => (
                      <option key={s} value={s}>
                        {s}
                      </option>
                    ))}
                  </select>
                </div>

                <div>
                  <label className="block text-xs font-medium text-slate-500 dark:text-slate-400 mb-1">
                    Resolution Notes {statusDraft === 'Resolved' && <span className="text-rose-500">*</span>}
                  </label>
                  <textarea
                    rows={3}
                    value={resolutionNotes}
                    onChange={(e) => setResolutionNotes(e.target.value)}
                    placeholder="Document root cause and fix applied..."
                    className="w-full rounded-xl border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950 px-3 py-2 text-sm text-slate-900 dark:text-white focus:border-indigo-500 focus:outline-none"
                  />
                </div>

                <button
                  type="submit"
                  disabled={savingStatus}
                  className="w-full rounded-xl bg-indigo-600 px-4 py-2.5 text-sm font-semibold text-white hover:bg-indigo-700 disabled:opacity-60 transition cursor-pointer"
                >
                  {savingStatus ? 'Updating...' : 'Update Status'}
                </button>
              </form>
            </div>
          )}

          {/* Ticket Metadata */}
          <div className="rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-5 shadow-xs space-y-3 text-xs">
            <h3 className="text-sm font-semibold text-slate-900 dark:text-white flex items-center gap-2">
              <Clock className="h-4 w-4 text-slate-400" />
              Ticket Metadata
            </h3>
            <dl className="space-y-2.5">
              <div className="flex justify-between gap-2">
                <dt className="text-slate-500 dark:text-slate-400">Reported By</dt>
                <dd className="font-medium text-slate-900 dark:text-white text-right">
                  {ticket.createdBy?.name} ({ticket.createdBy?.department || 'General'})
                </dd>
              </div>
              <div className="flex justify-between gap-2">
                <dt className="text-slate-500 dark:text-slate-400">Assigned Technician</dt>
                <dd className="font-medium text-slate-900 dark:text-white text-right">
                  {ticket.assignedTo?.name || 'Unassigned'}
                </dd>
              </div>
              <div className="flex justify-between gap-2">
                <dt className="text-slate-500 dark:text-slate-400">Created</dt>
                <dd className="text-slate-700 dark:text-slate-300 text-right">
                  {formatDateTime(ticket.createdAt)}
                </dd>
              </div>
              <div className="flex justify-between gap-2">
                <dt className="text-slate-500 dark:text-slate-400">Resolved</dt>
                <dd className="text-slate-700 dark:text-slate-300 text-right">
                  {formatDateTime(ticket.resolvedAt)}
                </dd>
              </div>
              {ticket.resolutionTimeHours !== null && (
                <div className="flex justify-between gap-2 pt-2 border-t border-slate-100 dark:border-slate-800">
                  <dt className="text-slate-500 dark:text-slate-400">Resolution Time</dt>
                  <dd className="font-semibold text-emerald-600 dark:text-emerald-400">
                    {ticket.resolutionTimeHours} hrs
                  </dd>
                </div>
              )}
            </dl>
          </div>

          {/* Activity Timeline */}
          <div className="rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-5 shadow-xs space-y-3">
            <h3 className="text-sm font-semibold text-slate-900 dark:text-white flex items-center gap-2">
              <History className="h-4 w-4 text-slate-400" />
              Activity Audit Trail
            </h3>
            <div className="space-y-3 max-h-72 overflow-y-auto pr-1">
              {[...(ticket.activityLog || [])].reverse().map((act, idx) => (
                <div
                  key={act._id || idx}
                  className="relative pl-4 border-l-2 border-slate-200 dark:border-slate-700 space-y-0.5"
                >
                  <span className="absolute -left-[5px] top-1.5 h-2 w-2 rounded-full bg-indigo-500" />
                  <p className="text-xs font-semibold text-slate-800 dark:text-slate-200">
                    {act.action}
                  </p>
                  {act.details && (
                    <p className="text-[11px] text-slate-500 dark:text-slate-400">{act.details}</p>
                  )}
                  <p className="text-[10px] text-slate-400">
                    {act.actorName} • {formatDateTime(act.createdAt)}
                  </p>
                </div>
              ))}
            </div>
          </div>
        </div>
      </div>

      <TicketFormModal
        isOpen={editModalOpen}
        initialTicket={ticket}
        onClose={() => setEditModalOpen(false)}
        onSaved={(updated) => {
          setTicket(updated);
          onTicketsChanged?.();
        }}
      />
    </div>
  );
}
