import mongoose from 'mongoose';

export const TICKET_CATEGORIES = [
  'Hardware',
  'Software',
  'Network',
  'Access & Accounts',
  'Security',
  'Other',
];

export const TICKET_PRIORITIES = ['Low', 'Medium', 'High', 'Critical'];

export const TICKET_STATUSES = ['Open', 'In Progress', 'Resolved', 'Closed'];

const counterSchema = new mongoose.Schema({
  _id: { type: String, required: true },
  seq: { type: Number, default: 1000 },
});

const Counter = mongoose.models.Counter || mongoose.model('Counter', counterSchema);

const attachmentSchema = new mongoose.Schema(
  {
    filename: { type: String, required: true },
    originalName: { type: String, required: true },
    mimetype: { type: String, required: true },
    size: { type: Number, required: true },
    url: { type: String, required: true },
    uploadedBy: { type: mongoose.Schema.Types.ObjectId, ref: 'User' },
  },
  { timestamps: { createdAt: 'uploadedAt', updatedAt: false } }
);

const commentSchema = new mongoose.Schema(
  {
    author: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
      required: true,
    },
    authorName: { type: String, required: true },
    authorRole: { type: String, required: true },
    message: {
      type: String,
      required: [true, 'Comment message is required'],
      trim: true,
      minlength: [1, 'Comment cannot be empty'],
      maxlength: [2000, 'Comment cannot exceed 2000 characters'],
    },
  },
  { timestamps: { createdAt: true, updatedAt: false } }
);

const activitySchema = new mongoose.Schema(
  {
    action: { type: String, required: true },
    actorName: { type: String, required: true },
    actorRole: { type: String, required: true },
    details: { type: String, default: '' },
  },
  { timestamps: { createdAt: true, updatedAt: false } }
);

const ticketSchema = new mongoose.Schema(
  {
    ticketNumber: {
      type: String,
      unique: true,
      index: true,
    },
    title: {
      type: String,
      required: [true, 'Ticket title is required'],
      trim: true,
      minlength: [4, 'Title must be at least 4 characters'],
      maxlength: [140, 'Title cannot exceed 140 characters'],
    },
    description: {
      type: String,
      required: [true, 'Problem description is required'],
      trim: true,
      minlength: [10, 'Description must be at least 10 characters'],
      maxlength: [5000, 'Description cannot exceed 5000 characters'],
    },
    category: {
      type: String,
      enum: {
        values: TICKET_CATEGORIES,
        message: `Category must be one of: ${TICKET_CATEGORIES.join(', ')}`,
      },
      default: 'Other',
    },
    priority: {
      type: String,
      enum: {
        values: TICKET_PRIORITIES,
        message: `Priority must be one of: ${TICKET_PRIORITIES.join(', ')}`,
      },
      default: 'Medium',
    },
    status: {
      type: String,
      enum: {
        values: TICKET_STATUSES,
        message: `Status must be one of: ${TICKET_STATUSES.join(', ')}`,
      },
      default: 'Open',
    },
    createdBy: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
      required: true,
      index: true,
    },
    assignedTo: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
      default: null,
      index: true,
    },
    resolutionNotes: {
      type: String,
      trim: true,
      maxlength: [3000, 'Resolution notes cannot exceed 3000 characters'],
      default: '',
    },
    acceptedAt: { type: Date, default: null },
    resolvedAt: { type: Date, default: null },
    closedAt: { type: Date, default: null },
    attachments: [attachmentSchema],
    comments: [commentSchema],
    activityLog: [activitySchema],
  },
  {
    timestamps: true,
    toJSON: { virtuals: true },
    toObject: { virtuals: true },
  }
);

ticketSchema.index({ title: 'text', description: 'text', ticketNumber: 'text' });
ticketSchema.index({ status: 1, priority: 1, category: 1 });

ticketSchema.virtual('resolutionTimeHours').get(function getResolutionHours() {
  if (!this.resolvedAt || !this.createdAt) return null;
  const diffMs = new Date(this.resolvedAt).getTime() - new Date(this.createdAt).getTime();
  return Math.max(0, Number((diffMs / (1000 * 60 * 60)).toFixed(2)));
});

ticketSchema.pre('validate', async function assignTicketNumber(next) {
  if (this.isNew && !this.ticketNumber) {
    const counter = await Counter.findByIdAndUpdate(
      'ticketNumber',
      { $inc: { seq: 1 } },
      { new: true, upsert: true, setDefaultsOnInsert: true }
    );
    this.ticketNumber = `RX-${counter.seq}`;
  }
  next();
});

const Ticket = mongoose.model('Ticket', ticketSchema);
export default Ticket;
