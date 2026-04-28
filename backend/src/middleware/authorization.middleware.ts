import { Request, Response, NextFunction } from 'express';
import { error } from '../utils/response';

/**
 * Middleware de autorización por roles.
 *
 * Uso:
 * ```ts
 * import { authorize } from './middleware/authorization.middleware';
 *
 * // Ruta sólo para admin
 * router.post('/users', authMiddleware, authorize('admin'), createUserHandler);
 *
 * // Ruta para admin o teacher
 * router.get('/dashboard', authMiddleware, authorize('admin', 'teacher'), dashboardHandler);
 * ```
 *
 * Este middleware asume que `request.user` fue inyectado previamente por
 * un middleware de autenticación (por ejemplo `auth.middleware`).
 * - Si `request.user` no existe devuelve `401 Unauthorized` (delegar a auth middleware cuando proceda).
 * - Si el rol del usuario no está entre los permitidos devuelve `403 Forbidden` y registra
 *   el intento de acceso denegado en el `AuditLog` (si está disponible).
 */

interface UserRequest extends Request {
  user?: {
    id?: string;
    role?: string;
    [key: string]: any;
  } | null;
}

// actionType could be determined by route/method in a real app. Placeholder values below.
export const authorize = (...allowedRoles: string[]) => {
  return (req: UserRequest, res: Response, next: NextFunction) => {
    if (!req.user) {
      return error(res, 'UNAUTHORIZED', 401);
    }

    const role = req.user.role;

    if (!role || !allowedRoles.includes(role)) {
      // TODO: audit - aquí se registraría el intento en AuditLog.
      // Ejemplo:
      // AuditLog.create({ userId: req.user?.id, action: 'ACCESS_DENIED', resource: req.originalUrl, details: { allowedRoles } })

      return error(res, 'FORBIDDEN', 403);
    }

    return next();
  };
};

export default authorize;
