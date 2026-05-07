import { Router } from 'express';
import { getAuditLogs } from '../controllers/audit.controller';
import authenticateToken from '../middleware/auth.middleware';
import { authorize } from '../middleware/authorization.middleware';

const router = Router();

router.get('/', authenticateToken, authorize('admin', 'teacher'), getAuditLogs);

export default router;
