import { Router } from 'express';
import {
  listUsers,
  getUser,
  createUser,
  updateUser,
  deleteUser,
  blockUser,
  unblockUser,
  reactivateUser,
  resetPassword,
} from '../controllers/user.controller';

const router = Router();

// Middleware hooks (comentados como ejemplo)
// import authMiddleware from '../middleware/auth.middleware';
// import authorizationMiddleware from '../middleware/authorization.middleware';
// import { validateCreateUser, validateUpdateUser } from '../validators/user.validator';

// GET /users
router.get('/users', listUsers);

// GET /users/:id
router.get('/users/:id', getUser);

// POST /users
router.post('/users', createUser);

// PUT /users/:id
router.put('/users/:id', updateUser);

// DELETE /users/:id
router.delete('/users/:id', deleteUser);

// POST /users/:id/block
router.post('/users/:id/block', blockUser);

// POST /users/:id/unblock
router.post('/users/:id/unblock', unblockUser);

// POST /users/:id/reactivate
router.post('/users/:id/reactivate', reactivateUser);

// POST /users/:id/reset-password
router.post('/users/:id/reset-password', resetPassword);

// Ejemplo de montaje: app.use('/api', userRoutes)

export default router;