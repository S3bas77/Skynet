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
import { authorize } from '../middleware/authorization.middleware';

const router = Router();

// GET /user
router.get('/', authenticateToken, authorize('admin', 'teacher'), listUsers);

// GET /user/:id
router.get('/:id', authenticateToken, authorize('admin', 'teacher'), getUser);

// POST /user
router.post('/', authenticateToken, authorize('admin'), createUser);

// PUT /user/:id
router.put('/:id', authenticateToken, authorize('admin', 'teacher'), updateUser);

// DELETE /user/:id
router.delete('/:id', authenticateToken, authorize('admin'), deleteUser);

// POST /user/:id/block
router.post('/:id/block', authenticateToken, authorize('admin'), blockUser);

// POST /user/:id/unblock
router.post('/:id/unblock', authenticateToken, authorize('admin'), unblockUser);

// POST /user/:id/reactivate
router.post('/:id/reactivate', authenticateToken, authorize('admin'), reactivateUser);

// POST /user/:id/reset-password
router.post('/:id/reset-password', authenticateToken, authorize('admin'), resetPassword);

export default router;