import { Router } from 'express';
import auth from './auth.route';
import user from './user.routes';
import audit from './audit.routes';

const router = Router();

router.use('/auth', auth);
router.use('/user', user);
router.use('/audit', audit);


export default router;
