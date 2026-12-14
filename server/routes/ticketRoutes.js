import express from 'express';
import {
  acceptTicket,
  addAttachments,
  addComment,
  assignTicket,
  createTicket,
  deleteTicket,
  getTicketById,
  getTickets,
  updateTicket,
  updateTicketStatus,
} from '../controllers/ticketController.js';
import { authorize, protect } from '../middleware/auth.js';
import { uploadAttachments } from '../middleware/upload.js';

const router = express.Router();

router.use(protect);

router
  .route('/')
  .get(getTickets)
  .post(uploadAttachments.array('attachments', 5), createTicket);

router
  .route('/:id')
  .get(getTicketById)
  .patch(uploadAttachments.array('attachments', 5), updateTicket)
  .delete(deleteTicket);

router.patch('/:id/assign', authorize('admin'), assignTicket);
router.patch('/:id/accept', authorize('technician', 'admin'), acceptTicket);
router.patch('/:id/status', authorize('technician', 'admin'), updateTicketStatus);
router.post('/:id/comments', addComment);
router.post('/:id/attachments', uploadAttachments.array('attachments', 5), addAttachments);

export default router;
