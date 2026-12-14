import Ticket, {
  TICKET_CATEGORIES,
  TICKET_PRIORITIES,
  TICKET_STATUSES,
} from '../models/Ticket.js';
import User from '../models/User.js';
import { AppError } from '../middleware/errorHandler.js';
import { assertValidObjectId, requireFields } from '../utils/validators.js';
import { sendTicketNotification } from '../utils/mailer.js';

const ticketPopulate = [
  { path: 'createdBy', select: 'name email role department' },
  { path: 'assignedTo', select: 'name email role specialty department' },
];

const canAccessTicket = (ticket, user) => {
  if (user.role === 'admin') return true;
  const createdById = ticket.createdBy?._id?.toString() || ticket.createdBy?.toString();
  const assignedToId = ticket.assignedTo?._id?.toString() || ticket.assignedTo?.toString();
  if (user.role === 'employee') return createdById === user._id.toString();
  if (user.role === 'technician') {
    return assignedToId === user._id.toString() || createdById === user._id.toString();
  }
  return false;
};

const mapUploadedFiles = (files = [], userId) =>
  files.map((file) => ({
    filename: file.filename,
    originalName: file.originalname,
    mimetype: file.mimetype,
    size: file.size,
    url: `/uploads/${file.filename}`,
    uploadedBy: userId,
  }));

export const createTicket = async (req, res, next) => {
  try {
    requireFields(req.body, ['title', 'description']);
    const { title, description, category = 'Other', priority = 'Medium' } = req.body;

    if (!TICKET_CATEGORIES.includes(category)) {
      throw new AppError(`Invalid category. Allowed: ${TICKET_CATEGORIES.join(', ')}`, 400);
    }
    if (!TICKET_PRIORITIES.includes(priority)) {
      throw new AppError(`Invalid priority. Allowed: ${TICKET_PRIORITIES.join(', ')}`, 400);
    }

    const attachments = mapUploadedFiles(req.files, req.user._id);

    const ticket = await Ticket.create({
      title: String(title).trim(),
      description: String(description).trim(),
      category,
      priority,
      status: 'Open',
      createdBy: req.user._id,
      attachments,
      activityLog: [
        {
          action: 'Ticket Created',
          actorName: req.user.name,
          actorRole: req.user.role,
          details: `Reported with ${priority} priority in ${category}`,
        },
      ],
    });

    await ticket.populate(ticketPopulate);

    await sendTicketNotification({
      to: req.user.email,
      ticketNumber: ticket.ticketNumber,
      event: 'ticket_created',
      subject: `[${ticket.ticketNumber}] Support ticket received: ${ticket.title}`,
      text: `Hi ${req.user.name},\n\nYour IT support ticket ${ticket.ticketNumber} ("${ticket.title}") has been created with ${ticket.priority} priority.\nCurrent status: ${ticket.status}.`,
    });

    res.status(201).json({
      success: true,
      message: `Ticket ${ticket.ticketNumber} created successfully`,
      ticket,
    });
  } catch (err) {
    next(err);
  }
};

export const getTickets = async (req, res, next) => {
  try {
    const {
      search = '',
      status = '',
      priority = '',
      category = '',
      assignedTo = '',
      sortBy = 'newest',
      page = 1,
      limit = 50,
    } = req.query;

    const filter = {};

    if (req.user.role === 'employee') {
      filter.createdBy = req.user._id;
    } else if (req.user.role === 'technician') {
      filter.assignedTo = req.user._id;
    } else if (req.user.role === 'admin' && assignedTo) {
      if (assignedTo === 'unassigned') {
        filter.assignedTo = null;
      } else {
        assertValidObjectId(assignedTo, 'technician ID');
        filter.assignedTo = assignedTo;
      }
    }

    if (status && status !== 'All') {
      if (!TICKET_STATUSES.includes(status)) {
        throw new AppError(`Invalid status filter: ${status}`, 400);
      }
      filter.status = status;
    }

    if (priority && priority !== 'All') {
      if (!TICKET_PRIORITIES.includes(priority)) {
        throw new AppError(`Invalid priority filter: ${priority}`, 400);
      }
      filter.priority = priority;
    }

    if (category && category !== 'All') {
      if (!TICKET_CATEGORIES.includes(category)) {
        throw new AppError(`Invalid category filter: ${category}`, 400);
      }
      filter.category = category;
    }

    if (search && String(search).trim()) {
      const escaped = String(search)
        .trim()
        .replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
      const regex = new RegExp(escaped, 'i');
      filter.$or = [{ title: regex }, { description: regex }, { ticketNumber: regex }];
    }

    const pageNum = Math.max(1, Number(page) || 1);
    const limitNum = Math.min(100, Math.max(1, Number(limit) || 50));
    const skip = (pageNum - 1) * limitNum;

    let sortObj = { createdAt: -1 };
    if (sortBy === 'oldest') sortObj = { createdAt: 1 };
    if (sortBy === 'updated') sortObj = { updatedAt: -1 };

    let tickets;
    const total = await Ticket.countDocuments(filter);

    if (sortBy === 'priority') {
      const priorityRank = { Critical: 0, High: 1, Medium: 2, Low: 3 };
      const allMatching = await Ticket.find(filter)
        .populate(ticketPopulate)
        .sort({ createdAt: -1 });
      allMatching.sort((a, b) => priorityRank[a.priority] - priorityRank[b.priority]);
      tickets = allMatching.slice(skip, skip + limitNum);
    } else {
      tickets = await Ticket.find(filter)
        .populate(ticketPopulate)
        .sort(sortObj)
        .skip(skip)
        .limit(limitNum);
    }

    res.json({
      success: true,
      total,
      page: pageNum,
      pages: Math.max(1, Math.ceil(total / limitNum)),
      tickets,
    });
  } catch (err) {
    next(err);
  }
};

export const getTicketById = async (req, res, next) => {
  try {
    assertValidObjectId(req.params.id, 'ticket ID');
    const ticket = await Ticket.findById(req.params.id).populate(ticketPopulate);

    if (!ticket) {
      throw new AppError('Ticket not found', 404);
    }

    if (!canAccessTicket(ticket, req.user)) {
      throw new AppError('You do not have permission to view this ticket', 403);
    }

    res.json({
      success: true,
      ticket,
    });
  } catch (err) {
    next(err);
  }
};

export const updateTicket = async (req, res, next) => {
  try {
    assertValidObjectId(req.params.id, 'ticket ID');
    const ticket = await Ticket.findById(req.params.id);

    if (!ticket) {
      throw new AppError('Ticket not found', 404);
    }

    const isOwner = ticket.createdBy.toString() === req.user._id.toString();
    const isAdmin = req.user.role === 'admin';

    if (!isAdmin && !(req.user.role === 'employee' && isOwner)) {
      throw new AppError('You do not have permission to edit this ticket', 403);
    }

    if (!isAdmin && ticket.status !== 'Open') {
      throw new AppError(
        `Employees can only edit tickets while they are Open (current status: ${ticket.status})`,
        403
      );
    }

    const { title, description, category, priority } = req.body;
    const changes = [];

    if (title !== undefined) {
      if (String(title).trim().length < 4) {
        throw new AppError('Title must be at least 4 characters', 400);
      }
      if (ticket.title !== String(title).trim()) changes.push('title');
      ticket.title = String(title).trim();
    }

    if (description !== undefined) {
      if (String(description).trim().length < 10) {
        throw new AppError('Description must be at least 10 characters', 400);
      }
      if (ticket.description !== String(description).trim()) changes.push('description');
      ticket.description = String(description).trim();
    }

    if (category !== undefined) {
      if (!TICKET_CATEGORIES.includes(category)) {
        throw new AppError(`Invalid category`, 400);
      }
      if (ticket.category !== category) changes.push(`category → ${category}`);
      ticket.category = category;
    }

    if (priority !== undefined) {
      if (!TICKET_PRIORITIES.includes(priority)) {
        throw new AppError(`Invalid priority`, 400);
      }
      if (ticket.priority !== priority) changes.push(`priority → ${priority}`);
      ticket.priority = priority;
    }

    if (req.files?.length) {
      const addedFiles = mapUploadedFiles(req.files, req.user._id);
      ticket.attachments.push(...addedFiles);
      changes.push(`${addedFiles.length} attachment(s) added`);
    }

    if (changes.length > 0) {
      ticket.activityLog.push({
        action: 'Ticket Updated',
        actorName: req.user.name,
        actorRole: req.user.role,
        details: `Updated: ${changes.join(', ')}`,
      });
    }

    await ticket.save();
    await ticket.populate(ticketPopulate);

    res.json({
      success: true,
      message: 'Ticket updated successfully',
      ticket,
    });
  } catch (err) {
    next(err);
  }
};

export const deleteTicket = async (req, res, next) => {
  try {
    assertValidObjectId(req.params.id, 'ticket ID');
    const ticket = await Ticket.findById(req.params.id);

    if (!ticket) {
      throw new AppError('Ticket not found', 404);
    }

    const isOwner = ticket.createdBy.toString() === req.user._id.toString();
    const isAdmin = req.user.role === 'admin';

    if (!isAdmin && !(req.user.role === 'employee' && isOwner)) {
      throw new AppError('You do not have permission to delete this ticket', 403);
    }

    if (!isAdmin && ticket.status !== 'Open') {
      throw new AppError(
        `You can only delete tickets while they are Open (current status: ${ticket.status})`,
        403
      );
    }

    await ticket.deleteOne();

    res.json({
      success: true,
      message: `Ticket ${ticket.ticketNumber} deleted`,
    });
  } catch (err) {
    next(err);
  }
};

export const assignTicket = async (req, res, next) => {
  try {
    assertValidObjectId(req.params.id, 'ticket ID');
    const { technicianId } = req.body;

    const ticket = await Ticket.findById(req.params.id);
    if (!ticket) {
      throw new AppError('Ticket not found', 404);
    }

    if (!technicianId) {
      ticket.assignedTo = null;
      ticket.activityLog.push({
        action: 'Technician Unassigned',
        actorName: req.user.name,
        actorRole: req.user.role,
        details: 'Ticket returned to unassigned queue',
      });
      await ticket.save();
      await ticket.populate(ticketPopulate);
      return res.json({
        success: true,
        message: 'Ticket unassigned',
        ticket,
      });
    }

    assertValidObjectId(technicianId, 'technician ID');
    const technician = await User.findById(technicianId);
    if (!technician || !['technician', 'admin'].includes(technician.role)) {
      throw new AppError('Selected user is not a valid IT technician', 400);
    }
    if (!technician.isActive) {
      throw new AppError('Cannot assign ticket to an inactive technician', 400);
    }

    ticket.assignedTo = technician._id;
    ticket.activityLog.push({
      action: 'Technician Assigned',
      actorName: req.user.name,
      actorRole: req.user.role,
      details: `Assigned to ${technician.name}`,
    });

    await ticket.save();
    await ticket.populate(ticketPopulate);

    await sendTicketNotification({
      to: technician.email,
      ticketNumber: ticket.ticketNumber,
      event: 'ticket_assigned',
      subject: `[${ticket.ticketNumber}] Assigned to you: ${ticket.title}`,
      text: `Hi ${technician.name},\n\nTicket ${ticket.ticketNumber} ("${ticket.title}", Priority: ${ticket.priority}) has been assigned to you by ${req.user.name}.`,
    });

    if (ticket.createdBy?.email) {
      await sendTicketNotification({
        to: ticket.createdBy.email,
        ticketNumber: ticket.ticketNumber,
        event: 'ticket_assigned_employee',
        subject: `[${ticket.ticketNumber}] Technician assigned to your ticket`,
        text: `Hi ${ticket.createdBy.name},\n\nYour ticket ${ticket.ticketNumber} has been assigned to ${technician.name}.`,
      });
    }

    res.json({
      success: true,
      message: `Ticket assigned to ${technician.name}`,
      ticket,
    });
  } catch (err) {
    next(err);
  }
};

export const acceptTicket = async (req, res, next) => {
  try {
    assertValidObjectId(req.params.id, 'ticket ID');
    const ticket = await Ticket.findById(req.params.id);

    if (!ticket) {
      throw new AppError('Ticket not found', 404);
    }

    const isAssignedTech =
      ticket.assignedTo && ticket.assignedTo.toString() === req.user._id.toString();
    if (req.user.role !== 'admin' && !isAssignedTech) {
      throw new AppError('Only the assigned technician can accept this ticket', 403);
    }

    if (['Resolved', 'Closed'].includes(ticket.status)) {
      throw new AppError(`Cannot accept a ticket that is already ${ticket.status}`, 400);
    }

    ticket.acceptedAt = ticket.acceptedAt || new Date();
    if (ticket.status === 'Open') {
      ticket.status = 'In Progress';
    }
    ticket.activityLog.push({
      action: 'Ticket Accepted',
      actorName: req.user.name,
      actorRole: req.user.role,
      details: 'Technician accepted the support request and started working',
    });

    await ticket.save();
    await ticket.populate(ticketPopulate);

    if (ticket.createdBy?.email) {
      await sendTicketNotification({
        to: ticket.createdBy.email,
        ticketNumber: ticket.ticketNumber,
        event: 'ticket_accepted',
        subject: `[${ticket.ticketNumber}] Work started on your support ticket`,
        text: `Hi ${ticket.createdBy.name},\n\n${req.user.name} has accepted your ticket ${ticket.ticketNumber} and changed its status to In Progress.`,
      });
    }

    res.json({
      success: true,
      message: `Ticket ${ticket.ticketNumber} accepted and marked In Progress`,
      ticket,
    });
  } catch (err) {
    next(err);
  }
};

export const updateTicketStatus = async (req, res, next) => {
  try {
    assertValidObjectId(req.params.id, 'ticket ID');
    requireFields(req.body, ['status']);
    const { status, resolutionNotes } = req.body;

    if (!TICKET_STATUSES.includes(status)) {
      throw new AppError(`Invalid status. Allowed: ${TICKET_STATUSES.join(', ')}`, 400);
    }

    const ticket = await Ticket.findById(req.params.id);
    if (!ticket) {
      throw new AppError('Ticket not found', 404);
    }

    const isAssignedTech =
      ticket.assignedTo && ticket.assignedTo.toString() === req.user._id.toString();
    if (req.user.role !== 'admin' && !isAssignedTech) {
      throw new AppError('Only the assigned technician or an admin can update ticket status', 403);
    }

    if (resolutionNotes !== undefined) {
      ticket.resolutionNotes = String(resolutionNotes).trim();
    }

    if (status === 'Resolved' && !ticket.resolutionNotes) {
      throw new AppError('Please add resolution notes before marking a ticket as Resolved', 400);
    }

    const previousStatus = ticket.status;
    ticket.status = status;

    if (status === 'In Progress') {
      ticket.acceptedAt = ticket.acceptedAt || new Date();
      ticket.closedAt = null;
    } else if (status === 'Resolved') {
      ticket.acceptedAt = ticket.acceptedAt || new Date();
      ticket.resolvedAt = new Date();
      ticket.closedAt = null;
    } else if (status === 'Closed') {
      ticket.resolvedAt = ticket.resolvedAt || new Date();
      ticket.closedAt = new Date();
    } else if (status === 'Open') {
      ticket.resolvedAt = null;
      ticket.closedAt = null;
    }

    ticket.activityLog.push({
      action: 'Status Updated',
      actorName: req.user.name,
      actorRole: req.user.role,
      details: `${previousStatus} → ${status}${
        resolutionNotes ? ` (${String(resolutionNotes).trim().slice(0, 80)})` : ''
      }`,
    });

    await ticket.save();
    await ticket.populate(ticketPopulate);

    if (ticket.createdBy?.email) {
      await sendTicketNotification({
        to: ticket.createdBy.email,
        ticketNumber: ticket.ticketNumber,
        event: 'status_updated',
        subject: `[${ticket.ticketNumber}] Status updated to ${status}`,
        text: `Hi ${ticket.createdBy.name},\n\nYour ticket ${ticket.ticketNumber} ("${ticket.title}") changed from ${previousStatus} to ${status}.${
          ticket.resolutionNotes ? `\n\nResolution Notes:\n${ticket.resolutionNotes}` : ''
        }`,
      });
    }

    res.json({
      success: true,
      message: `Ticket status updated to ${status}`,
      ticket,
    });
  } catch (err) {
    next(err);
  }
};

export const addComment = async (req, res, next) => {
  try {
    assertValidObjectId(req.params.id, 'ticket ID');
    requireFields(req.body, ['message']);
    const message = String(req.body.message).trim();

    if (message.length > 2000) {
      throw new AppError('Comment cannot exceed 2000 characters', 400);
    }

    const ticket = await Ticket.findById(req.params.id).populate(ticketPopulate);
    if (!ticket) {
      throw new AppError('Ticket not found', 404);
    }

    if (!canAccessTicket(ticket, req.user)) {
      throw new AppError('You do not have permission to comment on this ticket', 403);
    }

    ticket.comments.push({
      author: req.user._id,
      authorName: req.user.name,
      authorRole: req.user.role,
      message,
    });

    ticket.activityLog.push({
      action: 'Comment Added',
      actorName: req.user.name,
      actorRole: req.user.role,
      details: message.slice(0, 90),
    });

    await ticket.save();
    await ticket.populate(ticketPopulate);

    // Notify the other participant(s)
    const recipient =
      req.user._id.toString() === ticket.createdBy?._id?.toString()
        ? ticket.assignedTo?.email
        : ticket.createdBy?.email;

    if (recipient) {
      await sendTicketNotification({
        to: recipient,
        ticketNumber: ticket.ticketNumber,
        event: 'comment_added',
        subject: `[${ticket.ticketNumber}] New comment from ${req.user.name}`,
        text: `${req.user.name} (${req.user.role}) commented on ${ticket.ticketNumber}:\n\n"${message}"`,
      });
    }

    res.status(201).json({
      success: true,
      message: 'Comment added',
      ticket,
    });
  } catch (err) {
    next(err);
  }
};

export const addAttachments = async (req, res, next) => {
  try {
    assertValidObjectId(req.params.id, 'ticket ID');
    const ticket = await Ticket.findById(req.params.id);
    if (!ticket) {
      throw new AppError('Ticket not found', 404);
    }

    if (!canAccessTicket(ticket, req.user)) {
      throw new AppError('You do not have permission to upload files to this ticket', 403);
    }

    if (!req.files || req.files.length === 0) {
      throw new AppError('Please attach at least one file', 400);
    }

    const added = mapUploadedFiles(req.files, req.user._id);
    ticket.attachments.push(...added);
    ticket.activityLog.push({
      action: 'Attachments Uploaded',
      actorName: req.user.name,
      actorRole: req.user.role,
      details: `Added ${added.length} file(s)`,
    });

    await ticket.save();
    await ticket.populate(ticketPopulate);

    res.status(201).json({
      success: true,
      message: `${added.length} attachment(s) uploaded`,
      ticket,
    });
  } catch (err) {
    next(err);
  }
};
