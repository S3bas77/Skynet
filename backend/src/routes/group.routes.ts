import { Router } from 'express';
import groupController from '../controllers/group.controller';
import authenticateToken from '../middleware/auth.middleware';
import { updateActivity } from '../middleware/activity.middleware';
import { authorize } from '../middleware/authorization.middleware';

const router = Router();

router.use(authenticateToken, updateActivity);

// GET /api/groups — lista paginada (admin y teacher)
router.get('/', authorize('admin', 'teacher'), groupController.getAllGroups.bind(groupController));

// GET /api/groups/:id — detalle de grupo (admin y teacher)
router.get('/:id', authorize('admin', 'teacher'), groupController.getGroupById.bind(groupController));

// GET /api/groups/:id/members — miembros del grupo (admin y teacher)
router.get('/:id/members', authorize('admin', 'teacher'), groupController.getGroupMembers.bind(groupController));

// POST /api/groups — crear grupo (solo admin)
router.post('/', authorize('admin'), groupController.createGroup.bind(groupController));

// PUT /api/groups/:id — actualizar grupo (solo admin)
router.put('/:id', authorize('admin'), groupController.updateGroup.bind(groupController));

// DELETE /api/groups/:id — eliminar grupo (solo admin)
router.delete('/:id', authorize('admin'), groupController.deleteGroup.bind(groupController));

// POST /api/groups/:id/members — agregar miembro (solo admin)
router.post('/:id/members', authorize('admin'), groupController.addMember.bind(groupController));

// DELETE /api/groups/:id/members/:userId — remover miembro (solo admin)
router.delete('/:id/members/:userId', authorize('admin'), groupController.removeMember.bind(groupController));

export default router;
