import { Request, Response } from 'express';
import prisma from '../config/database';
import * as userService from '../services/user.service';
import { success, error as respondError } from '../utils/response';
import { writeAuditLog } from '../services/user.service.shared';

/**
 * Controlador de usuarios
 *
 * Exporta handlers que delegan la lógica al `user.service`.
 * Cada handler responde con el envelope { success, data?, message?, errors? }
 * Ejemplo de respuesta (200):
 * {
 *   "success": true,
 *   "data": { ... }
 * }
 *
 * Referencia de la tarea: tasks_me/T040.md
 */

const getContextFromReq = (req: Request) => ({
  actorUserId: (req as any).user?.id ?? null,
  actorRole: (req as any).user?.role,
});

export const listUsers = async (req: Request, res: Response): Promise<Response> => {
  try {
    const roleInput = (req.query.role as string | undefined)?.toLowerCase();
    const statusInput = (req.query.status as string | undefined)?.toLowerCase();
    const validRoles: ('admin' | 'teacher' | 'student' | undefined)[] = ['admin', 'teacher', 'student'];
    const validStatuses: ('active' | 'blocked' | 'deactivated' | 'pending_deletion' | undefined)[] = [
      'active',
      'blocked',
      'deactivated',
      'pending_deletion',
    ];
    
    const filter = {
      role: (validRoles.includes(roleInput as any) ? roleInput : undefined) as 'admin' | 'teacher' | 'student' | undefined,
      status: (validStatuses.includes(statusInput as any) ? statusInput : undefined) as 'active' | 'blocked' | 'deactivated' | 'pending_deletion' | undefined,
      search: req.query.search as string | undefined,
      includeDeleted: req.query.includeDeleted === 'true' || req.query.includeDeleted === '1',
    };

    const paging = {
      page: req.query.page ? parseInt(req.query.page as string, 10) : undefined,
      limit: req.query.limit ? parseInt(req.query.limit as string, 10) : undefined,
    };

    const result = await userService.listUsers(filter, paging, getContextFromReq(req));
    return success(res, result);
  } catch (err) {
    return respondError(res, err as Error);
  }
};

export const getUser = async (req: Request, res: Response): Promise<Response> => {
  try {
    const id = req.params.id as string;
    const result = await userService.getUserById(id, { actorRole: (req as any).user?.role });
    return success(res, result);
  } catch (err) {
    return respondError(res, err as Error);
  }
};

export const createUser = async (req: Request, res: Response): Promise<Response> => {
  try {
    const input = req.body;
    const context = getContextFromReq(req);
    const created = await userService.createUser(input, context);

    // Service already writes audit logs for create; optional controller-level audit:
    try {
      await writeAuditLog(prisma, {
        actorUserId: context.actorUserId ?? null,
        targetId: created.id,
        actionType: 'CREATE',
        event: 'create_user',
      });
    } catch (_e) {
      // Do not fail the request if audit log write fails here.
    }

    return success(res, created, 'Usuario creado', 201);
  } catch (err) {
    return respondError(res, err as Error);
  }
};

export const updateUser = async (req: Request, res: Response): Promise<Response> => {
  try {
    const id = req.params.id as string;
    const input = req.body;
    const context = getContextFromReq(req);
    const updated = await userService.updateUser(id, input, context);
    return success(res, updated);
  } catch (err) {
    return respondError(res, err as Error);
  }
};

export const deleteUser = async (req: Request, res: Response): Promise<Response> => {
  try {
    const id = req.params.id as string;
    const context = getContextFromReq(req);
    const deleted = await userService.deleteUser(id, context);
    return success(res, deleted);
  } catch (err) {
    return respondError(res, err as Error);
  }
};

export const blockUser = async (req: Request, res: Response): Promise<Response> => {
  try {
    const id = req.params.id as string;
    const context = getContextFromReq(req);
    const blocked = await userService.blockUser(id, context);
    return success(res, blocked);
  } catch (err) {
    return respondError(res, err as Error);
  }
};

export const unblockUser = async (req: Request, res: Response): Promise<Response> => {
  try {
    const id = req.params.id as string;
    const context = getContextFromReq(req);
    const unblocked = await userService.unblockUser(id, context);
    return success(res, unblocked);
  } catch (err) {
    return respondError(res, err as Error);
  }
};

export const reactivateUser = async (req: Request, res: Response): Promise<Response> => {
  try {
    const id = req.params.id as string;
    const context = getContextFromReq(req);
    const reactivated = await userService.reactivateUser(id, context);
    return success(res, reactivated);
  } catch (err) {
    return respondError(res, err as Error);
  }
};

export const resetPassword = async (req: Request, res: Response): Promise<Response> => {
  try {
    const id = req.params.id as string;
    const context = getContextFromReq(req);
    const result = await userService.resetPassword(id, context);

    // result: { user, temporaryPassword }
    return success(res, { user: result.user, temporaryPassword: result.temporaryPassword }, 'Contraseña temporal generada');
  } catch (err) {
    return respondError(res, err as Error);
  }
};

export default {
  listUsers,
  getUser,
  createUser,
  updateUser,
  deleteUser,
  blockUser,
  unblockUser,
  reactivateUser,
  resetPassword,
};
