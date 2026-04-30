import { Router, Request, Response } from 'express';
import { success } from '../utils/response';
import authorize from '../middleware/authorization.middleware';

const router = Router();

// Example: admin or teacher can view dashboard
router.get('/dashboard', authorize('admin', 'teacher'), (req: Request, res: Response) => {
  const data = { stats: { users: 100, active: 72 } };
  return success(res, data, 'Dashboard', 200);
});

export default router;
