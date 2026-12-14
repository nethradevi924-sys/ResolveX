import Ticket, {
  TICKET_CATEGORIES,
  TICKET_PRIORITIES,
  TICKET_STATUSES,
} from '../models/Ticket.js';
import User from '../models/User.js';
import { getRecentNotifications } from '../utils/mailer.js';

export const getDashboardAnalytics = async (req, res, next) => {
  try {
    const scopeFilter = {};
    if (req.user.role === 'employee') {
      scopeFilter.createdBy = req.user._id;
    } else if (req.user.role === 'technician') {
      scopeFilter.assignedTo = req.user._id;
    }

    const tickets = await Ticket.find(scopeFilter)
      .populate('assignedTo', 'name email specialty')
      .lean();

    const statusCounts = Object.fromEntries(TICKET_STATUSES.map((s) => [s, 0]));
    const priorityCounts = Object.fromEntries(TICKET_PRIORITIES.map((p) => [p, 0]));
    const categoryCounts = Object.fromEntries(TICKET_CATEGORIES.map((c) => [c, 0]));

    const resolutionHoursAll = [];
    const resolutionByPriority = Object.fromEntries(TICKET_PRIORITIES.map((p) => [p, []]));
    let unassignedCount = 0;

    for (const t of tickets) {
      statusCounts[t.status] = (statusCounts[t.status] || 0) + 1;
      priorityCounts[t.priority] = (priorityCounts[t.priority] || 0) + 1;
      categoryCounts[t.category] = (categoryCounts[t.category] || 0) + 1;

      if (!t.assignedTo && ['Open', 'In Progress'].includes(t.status)) {
        unassignedCount += 1;
      }

      if (t.resolvedAt && t.createdAt) {
        const hrs = Math.max(
          0,
          (new Date(t.resolvedAt).getTime() - new Date(t.createdAt).getTime()) / (1000 * 60 * 60)
        );
        resolutionHoursAll.push(hrs);
        if (resolutionByPriority[t.priority]) {
          resolutionByPriority[t.priority].push(hrs);
        }
      }
    }

    const avg = (arr) =>
      arr.length ? Number((arr.reduce((a, b) => a + b, 0) / arr.length).toFixed(2)) : 0;

    const total = tickets.length;
    const resolvedOrClosed = statusCounts.Resolved + statusCounts.Closed;
    const pending = statusCounts.Open + statusCounts['In Progress'];

    const summary = {
      total,
      open: statusCounts.Open,
      inProgress: statusCounts['In Progress'],
      resolved: statusCounts.Resolved,
      closed: statusCounts.Closed,
      pending,
      critical: priorityCounts.Critical,
      unassigned: unassignedCount,
      resolutionRate: total > 0 ? Math.round((resolvedOrClosed / total) * 100) : 0,
      avgResolutionHours: avg(resolutionHoursAll),
      minResolutionHours: resolutionHoursAll.length
        ? Number(Math.min(...resolutionHoursAll).toFixed(2))
        : 0,
      maxResolutionHours: resolutionHoursAll.length
        ? Number(Math.max(...resolutionHoursAll).toFixed(2))
        : 0,
    };

    const avgResolutionByPriority = TICKET_PRIORITIES.map((priority) => ({
      priority,
      avgHours: avg(resolutionByPriority[priority]),
      resolvedCount: resolutionByPriority[priority].length,
    }));

    // 7-day trend
    const trendDays = [];
    for (let i = 6; i >= 0; i -= 1) {
      const d = new Date();
      d.setHours(0, 0, 0, 0);
      d.setDate(d.getDate() - i);
      const key = d.toISOString().slice(0, 10);
      const label = d.toLocaleDateString('en-US', { weekday: 'short', month: 'short', day: 'numeric' });
      trendDays.push({ key, label, created: 0, resolved: 0 });
    }
    const trendMap = Object.fromEntries(trendDays.map((d) => [d.key, d]));
    for (const t of tickets) {
      const createdKey = new Date(t.createdAt).toISOString().slice(0, 10);
      if (trendMap[createdKey]) trendMap[createdKey].created += 1;
      if (t.resolvedAt) {
        const resolvedKey = new Date(t.resolvedAt).toISOString().slice(0, 10);
        if (trendMap[resolvedKey]) trendMap[resolvedKey].resolved += 1;
      }
    }

    let technicianPerformance = [];
    if (req.user.role === 'admin') {
      const technicians = await User.find({ role: 'technician' }).select('name email specialty isActive');
      technicianPerformance = technicians.map((tech) => {
        const techTickets = tickets.filter(
          (t) => t.assignedTo && t.assignedTo._id.toString() === tech._id.toString()
        );
        const techResolved = techTickets.filter((t) => ['Resolved', 'Closed'].includes(t.status));
        const techHours = techTickets
          .filter((t) => t.resolvedAt && t.createdAt)
          .map(
            (t) =>
              (new Date(t.resolvedAt).getTime() - new Date(t.createdAt).getTime()) / (1000 * 60 * 60)
          );

        return {
          _id: tech._id,
          name: tech.name,
          email: tech.email,
          specialty: tech.specialty,
          isActive: tech.isActive,
          assignedTotal: techTickets.length,
          activeCount: techTickets.filter((t) => ['Open', 'In Progress'].includes(t.status)).length,
          resolvedCount: techResolved.length,
          avgResolutionHours: avg(techHours),
        };
      });
    }

    res.json({
      success: true,
      summary,
      breakdowns: {
        byStatus: TICKET_STATUSES.map((name) => ({ name, count: statusCounts[name] })),
        byPriority: TICKET_PRIORITIES.map((name) => ({ name, count: priorityCounts[name] })),
        byCategory: TICKET_CATEGORIES.map((name) => ({ name, count: categoryCounts[name] })),
      },
      avgResolutionByPriority,
      trend: trendDays,
      technicianPerformance,
    });
  } catch (err) {
    next(err);
  }
};

export const getNotifications = async (_req, res) => {
  res.json({
    success: true,
    notifications: getRecentNotifications(),
  });
};
