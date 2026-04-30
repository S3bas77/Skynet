import { Router } from 'express';
import { login, logout } from '../controllers/auth.controller';

const router = Router();

// POST /auth/login
router.post('/login', login);

// DELETE /auth/logout
router.delete('/logout', logout);

export default router;