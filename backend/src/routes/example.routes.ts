import express from 'express';
import { authorize } from '../middleware/authorization.middleware';
import { success } from '../utils/response';

const router = express.Router();

// Example route: only admins can create users
router.post('/users', authorize('admin'), (req, res) => {
  return success(res, { id: 'created' }, 'Usuario creado', 201);
});

// Example route: admin or teacher can access dashboard
router.get('/dashboard', authorize('admin', 'teacher'), (req, res) => {
  return success(res, { stats: {} }, 'Dashboard', 200);
});

export default router;
