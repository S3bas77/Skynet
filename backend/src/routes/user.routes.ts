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
router.get('/', listUsers);

// GET /users/:id
router.get('/:id', getUser);

// POST /users
router.post('/', createUser);

// PUT /users/:id
router.put('/:id', updateUser);

// DELETE /users/:id
router.delete('/:id', deleteUser);

// POST /users/:id/block
router.post('/:id/block', blockUser);

// POST /users/:id/unblock
router.post('/:id/unblock', unblockUser);

// POST /users/:id/reactivate
router.post('/:id/reactivate', reactivateUser);

// POST /users/:id/reset-password
router.post('/:id/reset-password', resetPassword);

// Ejemplo de montaje: app.use('/api', userRoutes)

export default router;