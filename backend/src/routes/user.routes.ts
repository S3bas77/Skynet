import { Router } from 'express';
import {
  listUsers,
  getUser,
  createUser,
  updateUser,
  deleteUser,
  blockUser,
  unblockUser,
  reactivateUser,
  resetPassword,
} from '../controllers/user.controller';
import authenticateToken from '../middleware/auth.middleware';
import { updateActivity } from '../middleware/activity.middleware';
import { authorize } from '../middleware/authorization.middleware';

const router = Router();

// Apply authentication and activity update to all routes
router.use(authenticateToken, updateActivity);

// GET /user
router.get('/', authorize('admin', 'teacher'), listUsers);

// GET /user/:id
router.get('/:id', authorize('admin', 'teacher'), getUser);

// POST /user
router.post('/', authorize('admin'), createUser);

// PUT /user/:id
router.put('/:id', authorize('admin', 'teacher'), updateUser);

// DELETE /user/:id
router.delete('/:id', authorize('admin'), deleteUser);

// POST /user/:id/block
router.post('/:id/block', authorize('admin'), blockUser);

// POST /user/:id/unblock
router.post('/:id/unblock', authorize('admin'), unblockUser);

// POST /user/:id/reactivate
router.post('/:id/reactivate', authorize('admin'), reactivateUser);

// POST /user/:id/reset-password
router.post('/:id/reset-password', authorize('admin'), resetPassword);

export default router;