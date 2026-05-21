import { Router } from 'express';
import auth from './auth.route';
import user from './user.routes';
import audit from './audit.routes';
import dashboard from './dashboard.route';
<<<<<<< HEAD
=======
import groups from './group.routes';

>>>>>>> develop
const router = Router();

router.use('/auth', auth);
router.use('/user', user);
router.use('/audit-logs', audit);
router.use('/dashboard', dashboard);
router.use('/groups', groups);

export default router;
