import { Router } from 'express';
import users from './users.route';
import dashboard from './dashboard.route';

const router = Router();

router.use(users);
router.use(dashboard);

export default router;
