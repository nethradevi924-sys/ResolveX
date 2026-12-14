import express from 'express';
import { getDashboardAnalytics, getNotifications } from '../controllers/analyticsController.js';
import { authorize, protect } from '../middleware/auth.js';

const router = express.Router();

router.use(protect);

router.get('/dashboard', getDashboardAnalytics);
router.get('/notifications', authorize('admin'), getNotifications);

export default router;
