import express from 'express';
import {
  createUser,
  deleteUser,
  getTechnicians,
  getUsers,
  updateUser,
} from '../controllers/userController.js';
import { authorize, protect } from '../middleware/auth.js';

const router = express.Router();

router.use(protect, authorize('admin'));

router.get('/technicians', getTechnicians);
router.route('/').get(getUsers).post(createUser);
router.route('/:id').patch(updateUser).delete(deleteUser);

export default router;
