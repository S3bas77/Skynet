import { Router, Request, Response } from 'express';
import { success } from '../utils/response';
import authorize from '../middleware/authorization.middleware';

const router = Router();

// Example: only admin can create users
router.post('/users', authorize('admin'), (req: Request, res: Response) => {
  // Placeholder implementation
  const created = { id: 'user_1', ...req.body };
  return success(res, created, 'Usuario creado', 201);
});

export default router;
