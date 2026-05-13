import { Router } from 'express';
import auth from './auth.route';
import user from './user.routes';
import dashboard from './dashboard.route';
const router = Router();

router.use('/auth', auth);
router.use('/user', user);
router.use('/dashboard', dashboard);


export default router;
