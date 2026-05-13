import { Router } from 'express';
import { getDashboard } from '../controllers/dashboard.controller';
import authenticateToken from '../middleware/auth.middleware';
import { authorize } from '../middleware/authorization.middleware';

const router = Router();

// GET /api/dashboard - Obtener datos del dashboard (solo admin y teacher)
router.get('/', authenticateToken, authorize('admin', 'teacher'), getDashboard);

export default router;
