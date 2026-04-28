/**
 * Authorization middleware
 *
 * Usage:
 * ```ts
 * import { authorize } from './middleware/authorization.middleware';
 *
 * // Protect route for admins only
 * router.post('/users', authMiddleware, authorize('admin'), createUserHandler);
 *
 * // Allow admin and teacher
 * router.get('/dashboard', authMiddleware, authorize('admin','teacher'), dashboardHandler);
 * ```
 *
 * Combine with `auth.middleware` that injects `req.user`.
 */
import { Request, Response, NextFunction } from 'express';
import { error } from '../utils/response';
import type { UserRole } from '../types/entities';

interface AuthRequest extends Request {
  user?: { id?: string; role?: UserRole | string };
}

/**
 * Returns an Express middleware that allows access only to the given roles.
 * Example: `authorize('admin')` or `authorize('admin', 'teacher')`.
 */
export const authorize = (...allowedRoles: UserRole[]) => {
  return (req: AuthRequest, res: Response, next: NextFunction) => {
    if (!req.user) {
      return error(res, 'UNAUTHORIZED', 401);
    }

    const role = req.user.role;
    if (allowedRoles.includes(role as UserRole)) {
      return next();
    }

    // TODO: audit - aquí se registraría en AuditLog los accesos denegados,
    // por ejemplo con prisma: await prisma.auditLog.create({ data: { action: 'FORBIDDEN_ACCESS', actorId: req.user.id, payload: { role, path: req.path } } })

    return error(res, 'FORBIDDEN', 403);
  };
};

export default authorize;
