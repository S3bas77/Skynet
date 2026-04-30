import { Router } from 'express';
import users from './users.route';
import dashboard from './dashboard.route';
import auth from './auth.route';

const router = Router();

router.use('/auth', auth);
router.use(users);
router.use(dashboard);

export default router;
