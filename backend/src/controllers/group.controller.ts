import { Request, Response } from 'express';
import prisma from '../config/database';
import { GroupService } from '../services/group.service';
import { success, error as respondError } from '../utils/response';
import {
  validateGroupCreation,
  validateGroupUpdate,
  validateGroupDeletion,
  validateAddMember,
  validateRemoveMember,
} from '../validators/group.validator';
import type {
  CreateGroupDto,
  UpdateGroupDto,
  PaginationOptions,
  GroupFilters,
} from '../types/group';

const groupService = new GroupService(prisma);

const isNonEmptyString = (value: unknown): value is string =>
  typeof value === 'string' && value.trim().length > 0;

const isValidDescription = (value: unknown): value is string =>
  typeof value === 'string' && value.length <= 500;

const isValidRole = (value: unknown): value is string =>
  typeof value === 'string' && value.trim().length > 0 && value.length <= 50;

const parsePositiveInteger = (value: unknown, defaultValue: number): number => {
  if (value === undefined || value === null || value === '') {
    return defaultValue;
  }

  if (typeof value !== 'string' || !/^\d+$/.test(value) || parseInt(value, 10) <= 0) {
    throw new Error('El valor debe ser un entero positivo.');
  }

  return parseInt(value, 10);
};

const ensureAdmin = (req: Request): boolean => req.user?.role === 'admin';

export class GroupController {
  public async createGroup(req: Request, res: Response): Promise<Response> {
    try {
      if (!ensureAdmin(req)) {
        return respondError(res, 'Permisos insuficientes', 403);
      }

      const body = req.body as CreateGroupDto | undefined;
      await validateGroupCreation(prisma, body ?? {});

      const name = (body?.name as string).trim();
      const description = body?.description as string | undefined;

      const created = await groupService.createGroup({ name, description }, req.user!.id);

      return success(res, created, 'Grupo creado', 201);
    } catch (err) {
      return respondError(res, err as Error);
    }
  }

  public async getGroupById(req: Request, res: Response): Promise<Response> {
    try {
      const groupId = req.params.id as string;

      if (!isNonEmptyString(groupId)) {
        return respondError(res, 'El identificador del grupo es obligatorio.', 400);
      }

      const result = await groupService.getGroupById(groupId);
      return success(res, result, 'Grupo obtenido');
    } catch (err) {
      return respondError(res, err as Error);
    }
  }

  public async getAllGroups(req: Request, res: Response): Promise<Response> {
    try {
      const page = parsePositiveInteger(req.query.page, 1);
      const perPage = parsePositiveInteger(req.query.perPage, 20);
      const name = typeof req.query.name === 'string' ? req.query.name.trim() : undefined;

      const filters: GroupFilters = {
        name: name && name.length > 0 ? name : undefined,
      };

      const pagination: PaginationOptions = {
        page,
        perPage,
      };

      const result = await groupService.getAllGroups(pagination, filters);
      return success(res, result, 'Grupos obtenidos');
    } catch (err) {
      return respondError(res, 'Parámetros inválidos', 400);
    }
  }

  public async updateGroup(req: Request, res: Response): Promise<Response> {
    try {
      if (!ensureAdmin(req)) {
        return respondError(res, 'Permisos insuficientes', 403);
      }

      const groupId = req.params.id as string;
      if (!isNonEmptyString(groupId)) {
        return respondError(res, 'El identificador del grupo es obligatorio.', 400);
      }
      const body = req.body as Partial<UpdateGroupDto> | undefined;
      await validateGroupUpdate(prisma, groupId, body ?? {});

      const name = body?.name !== undefined ? (body.name as string).trim() : undefined;
      const description = body?.description as string | undefined;

      const updated = await groupService.updateGroup({ groupId, name, description }, req.user!.id);

      return success(res, updated, 'Grupo actualizado');
    } catch (err) {
      return respondError(res, err as Error);
    }
  }

  public async deleteGroup(req: Request, res: Response): Promise<Response> {
    try {
      if (!ensureAdmin(req)) {
        return respondError(res, 'Permisos insuficientes', 403);
      }

      const groupId = req.params.id as string;
      if (!isNonEmptyString(groupId)) {
        return respondError(res, 'El identificador del grupo es obligatorio.', 400);
      }

      await validateGroupDeletion(prisma, groupId);
      await groupService.deleteGroup(groupId, req.user!.id);
      return success(res, undefined, 'Grupo eliminado', 204);
    } catch (err) {
      return respondError(res, err as Error);
    }
  }

  public async addMember(req: Request, res: Response): Promise<Response> {
    try {
      if (!ensureAdmin(req)) {
        return respondError(res, 'Permisos insuficientes', 403);
      }

      const groupId = req.params.id as string;
      if (!isNonEmptyString(groupId)) {
        return respondError(res, 'El identificador del grupo es obligatorio.', 400);
      }

      const body = req.body as { userId?: unknown; role?: unknown } | undefined;
      const userId = body?.userId;
      const role = body?.role;
      if (!isNonEmptyString(userId)) {
        return respondError(res, 'El userId es obligatorio y debe ser una cadena.', 400);
      }
      if (role !== undefined && !isValidRole(role)) {
        return respondError(res, 'El rol debe ser una cadena válida de máximo 50 caracteres.', 400);
      }

      await validateAddMember(prisma, groupId, (userId as string).trim());

      const membership = await groupService.addMember(groupId, (userId as string).trim(), req.user!.id, role?.trim());

      return success(res, membership, 'Miembro agregado', 201);
    } catch (err) {
      return respondError(res, err as Error);
    }
  }

  public async removeMember(req: Request, res: Response): Promise<Response> {
    try {
      if (!ensureAdmin(req)) {
        return respondError(res, 'Permisos insuficientes', 403);
      }

      const groupId = req.params.id as string;
      const userId = req.params.userId as string;

      if (!isNonEmptyString(groupId)) {
        return respondError(res, 'El identificador del grupo es obligatorio.', 400);
      }
      if (!isNonEmptyString(userId)) {
        return respondError(res, 'El identificador del usuario es obligatorio.', 400);
      }

      await validateRemoveMember(prisma, groupId, userId);

      const removed = await groupService.removeMember(groupId, userId, req.user!.id);

      if (removed) {
        return success(res, undefined, 'Miembro removido', 204);
      }

      return success(res, undefined, 'El usuario no era miembro del grupo', 200);
    } catch (err) {
      return respondError(res, err as Error);
    }
  }

  public async getGroupMembers(req: Request, res: Response): Promise<Response> {
    try {
      const groupId = req.params.id as string;

      if (!isNonEmptyString(groupId)) {
        return respondError(res, 'El identificador del grupo es obligatorio.', 400);
      }

      const members = await groupService.getGroupMembers(groupId);
      return success(res, members, 'Miembros del grupo obtenidos');
    } catch (err) {
      return respondError(res, err as Error);
    }
  }
}

export default new GroupController();
