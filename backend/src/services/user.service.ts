import { Prisma, User as PrismaUser } from '@prisma/client';
import prisma from '../config/database';
import { StatusValue } from '../constants/status';
import { generateTemporaryPassword, hashPassword } from '../utils/password';
import {
  AuditActionEvent,
  CreateUserInput,
  GetUserOptions,
  ListUsersFilter,
  ListUsersPaging,
  ListUsersResult,
  MESSAGES,
  MessageCatalogEntry,
  ResetPasswordResult,
  ServiceContext,
  UpdateUserInput,
  assertDuplicateUniqueness,
  ensureActorRole,
  ensureAnotherActiveAdminExists,
  ensureEmail,
  ensureMinPasswordLength,
  ensurePaging,
  ensureTeacherCreateRestrictions,
  ensureTeacherUpdateRestrictions,
  ensureUserExists,
  ensureUserId,
  fail,
  isActiveAdmin,
  mapPrismaUniqueError,
  parseRole,
  parseStatus,
  sanitizeFullName,
  toUserResponse,
  writeAuditLog,
} from './user.service.shared';

export { ServiceError } from './user.service.shared';
export type {
  CreateUserInput,
  GetUserOptions,
  ListUsersFilter,
  ListUsersPaging,
  ListUsersResult,
  ResetPasswordResult,
  ServiceContext,
  UpdateUserInput,
} from './user.service.shared';

const ensureNotDeletedUser = (user: PrismaUser): void => {
  if (user.deletedAt) {
    fail(409, 'CONFLICT_ERROR', MESSAGES.userAlreadyDeleted);
  }
};

type StatusTransitionConfig = {
  allowedCurrentStatuses: StatusValue[];
  nextStatus: StatusValue;
  invalidTransitionMessage: MessageCatalogEntry;
  invalidTransitionStatusCode: number;
  event: AuditActionEvent;
  allowDeleted?: boolean;
  clearDeactivatedAt?: boolean;
  clearDeletedAt?: boolean;
  protectLastActiveAdmin?: boolean;
};

const transitionUserStatus = async (
  id: string,
  context: ServiceContext | undefined,
  config: StatusTransitionConfig
): Promise<import('../types/entities').User> => {
  const userId = ensureUserId(id);

  return prisma.$transaction(async (tx) => {
    const currentUser = await ensureUserExists(tx, userId);

    if (!config.allowDeleted) {
      ensureNotDeletedUser(currentUser);
    }

    const currentStatus = currentUser.status as StatusValue;
    if (!config.allowedCurrentStatuses.includes(currentStatus)) {
      fail(config.invalidTransitionStatusCode, 'CONFLICT_ERROR', config.invalidTransitionMessage, {
        currentStatus: currentUser.status,
      });
    }

    if (config.protectLastActiveAdmin && isActiveAdmin(currentUser) && config.nextStatus !== 'active') {
      await ensureAnotherActiveAdminExists(tx, currentUser.id);
    }

    const updateData: Prisma.UserUpdateInput = {
      status: config.nextStatus,
      ...(config.clearDeactivatedAt ? { deactivatedAt: null } : {}),
      ...(config.clearDeletedAt ? { deletedAt: null } : {}),
    };

    const updatedUser = await tx.user.update({
      where: { id: userId },
      data: updateData,
    });

    await writeAuditLog(tx, {
      actorUserId: context?.actorUserId,
      targetId: userId,
      actionType: 'UPDATE',
      event: config.event,
      details: {
        previousStatus: currentUser.status,
        newStatus: config.nextStatus,
      },
    });

    return toUserResponse(updatedUser);
  });
};

/**
 * Crea un usuario y registra el evento en audit logs.
 *
 * Input requerido:
 * - username, fullName, email, role, password
 * - isGroupAccount (opcional, por defecto false)
 *
 * Ejemplo desde controlador:
 * createUser(req.body, { actorUserId: req.user?.id, actorRole: req.user?.role })
 */
export async function createUser(input: CreateUserInput, context?: ServiceContext) {
  const actorRole = ensureActorRole(context, ['admin', 'teacher']);
  const email = ensureEmail(input.email);
  const username = input.username.trim().toLowerCase();
  const fullName = sanitizeFullName(input.fullName);
  const role = parseRole(input.role);
  const isGroupAccount = input.isGroupAccount ?? false;

  ensureTeacherCreateRestrictions(actorRole, role);
  ensureMinPasswordLength(input.password);
  await assertDuplicateUniqueness(prisma, email, username);

  const passwordHash = await hashPassword(input.password);

  try {
    const createdUser = await prisma.$transaction(async (tx) => {
      const user = await tx.user.create({
        data: {
          username,
          fullName,
          email,
          role,
          status: 'active',
          passwordHash,
          isGroupAccount,
        },
      });

      await writeAuditLog(tx, {
        actorUserId: context?.actorUserId,
        targetId: user.id,
        actionType: 'CREATE',
        event: 'create_user',
        details: {
          username: user.username,
          email: user.email,
          role: user.role,
          status: user.status,
        },
      });

      return user;
    });

    return toUserResponse(createdUser);
  } catch (error) {
    return mapPrismaUniqueError(error);
  }
}

/**
 * Obtiene el detalle de un usuario por ID.
 */
export async function getUserById(id: string, opts: GetUserOptions = {}) {
  const userId = ensureUserId(id);
  const user = await ensureUserExists(prisma, userId);

  if (!opts.includeDeleted && user.deletedAt) {
    fail(404, 'NOT_FOUND_ERROR', MESSAGES.userNotFound);
  }

  if (opts.actorRole === 'teacher' && user.role === 'admin') {
    fail(403, 'AUTHORIZATION_ERROR', MESSAGES.teacherCannotManageAdmin);
  }

  return toUserResponse(user);
}

/**
 * Lista usuarios con filtros y paginación.
 */
export async function listUsers(
  filter: ListUsersFilter = {},
  paging: ListUsersPaging = {},
  context?: ServiceContext
): Promise<ListUsersResult> {
  const actorRole = context?.actorRole;
  const { page, limit } = ensurePaging(paging);

  const where: Prisma.UserWhereInput = {
    ...(filter.includeDeleted ? {} : { deletedAt: null }),
  };

  if (filter.role) {
    where.role = parseRole(filter.role);
  }

  if (filter.status) {
    where.status = parseStatus(filter.status);
  }

  if (actorRole === 'teacher') {
    where.role = {
      in: ['teacher', 'student'],
    };
  }

  const search = filter.search?.trim();
  if (search) {
    where.OR = [
      { username: { contains: search, mode: 'insensitive' } },
      { email: { contains: search, mode: 'insensitive' } },
      { fullName: { contains: search, mode: 'insensitive' } },
    ];
  }

  const [total, users] = await prisma.$transaction(async (tx) => {
    const userTotal = await tx.user.count({ where });
    const userList = await tx.user.findMany({
      where,
      skip: (page - 1) * limit,
      take: limit,
      orderBy: { createdAt: 'desc' },
    });
    return [userTotal, userList];
  });

  return {
    users: users.map(toUserResponse),
    pagination: {
      page,
      limit,
      total,
      totalPages: Math.max(1, Math.ceil(total / limit)),
    },
  };
}

/**
 * Actualiza un usuario y registra audit log.
 *
 * Teachers solo pueden modificar `fullName` y `email` en usuarios no-admin.
 */
export async function updateUser(id: string, input: UpdateUserInput, context?: ServiceContext) {
  const actorRole = ensureActorRole(context, ['admin', 'teacher']);
  const userId = ensureUserId(id);

  return prisma.$transaction(async (tx) => {
    const currentUser = await ensureUserExists(tx, userId);
    ensureNotDeletedUser(currentUser);
    ensureTeacherUpdateRestrictions(actorRole, currentUser, input);

    const data: Prisma.UserUpdateInput = {};
    const auditChanges: Record<string, unknown> = {};

    if (input.username !== undefined) {
      const username = input.username.trim().toLowerCase();
      if (!username) {
        fail(400, 'VALIDATION_ERROR', MESSAGES.invalidUsername);
      }
      data.username = username;
      auditChanges.username = username;
    }

    if (input.fullName !== undefined) {
      const fullName = sanitizeFullName(input.fullName);
      data.fullName = fullName;
      auditChanges.fullName = fullName;
    }

    if (input.email !== undefined) {
      const email = ensureEmail(input.email);
      data.email = email;
      auditChanges.email = email;
    }

    if (input.role !== undefined) {
      const role = parseRole(input.role);
      if (actorRole === 'teacher' && role === 'admin') {
        fail(403, 'AUTHORIZATION_ERROR', MESSAGES.teacherCannotElevateToAdmin);
      }
      data.role = role;
      auditChanges.role = role;
    }

    if (input.status !== undefined) {
      const status = parseStatus(input.status);
      data.status = status;
      auditChanges.status = status;
    }

    if (input.isGroupAccount !== undefined) {
      data.isGroupAccount = input.isGroupAccount;
      auditChanges.isGroupAccount = input.isGroupAccount;
    }

    if (input.password !== undefined) {
      ensureMinPasswordLength(input.password);
      data.passwordHash = await hashPassword(input.password);
      data.mustChangePassword = false;
      auditChanges.passwordUpdated = true;
    }

    const nextRole = (data.role as PrismaUser['role'] | undefined) ?? currentUser.role;
    const nextStatus = (data.status as PrismaUser['status'] | undefined) ?? currentUser.status;

    if (isActiveAdmin(currentUser) && (nextRole !== 'admin' || nextStatus !== 'active')) {
      await ensureAnotherActiveAdminExists(tx, currentUser.id);
    }

    if (Object.keys(data).length === 0) {
      return toUserResponse(currentUser);
    }

    if (data.email || data.username) {
      await assertDuplicateUniqueness(
        tx,
        (data.email as string | undefined) ?? currentUser.email,
        (data.username as string | undefined) ?? currentUser.username,
        currentUser.id
      );
    }

    const updatedUser = await tx.user
      .update({
        where: { id: userId },
        data,
      })
      .catch((error: unknown) => mapPrismaUniqueError(error));

    await writeAuditLog(tx, {
      actorUserId: context?.actorUserId,
      targetId: userId,
      actionType: 'UPDATE',
      event: 'update_user',
      details: {
        changes: auditChanges,
      },
    });

    return toUserResponse(updatedUser);
  });
}

/**
 * Elimina (soft delete) un usuario.
 *
 * Ejecuta transacción para:
 * 1) limpiar memberships (si existieran),
 * 2) marcar usuario como pendiente de eliminación,
 * 3) registrar audit log.
 */
export async function deleteUser(id: string, context?: ServiceContext) {
  ensureActorRole(context, ['admin']);
  const userId = ensureUserId(id);

  return prisma.$transaction(async (tx) => {
    const currentUser = await ensureUserExists(tx, userId);
    ensureNotDeletedUser(currentUser);

    if (isActiveAdmin(currentUser)) {
      await ensureAnotherActiveAdminExists(tx, currentUser.id);
    }

    const now = new Date();
    await tx.groupMembership.deleteMany({ where: { userId } });

    const updatedUser = await tx.user.update({
      where: { id: userId },
      data: {
        status: 'pending_deletion',
        deactivatedAt: currentUser.deactivatedAt ?? now,
        deletedAt: now,
      },
    });

    await writeAuditLog(tx, {
      actorUserId: context?.actorUserId,
      targetId: userId,
      actionType: 'DELETE',
      event: 'delete_user',
      details: {
        previousStatus: currentUser.status,
        newStatus: 'pending_deletion',
      },
    });

    return toUserResponse(updatedUser);
  });
}

/**
 * Bloquea un usuario activo.
 */
export async function blockUser(id: string, context?: ServiceContext) {
  ensureActorRole(context, ['admin']);
  return transitionUserStatus(id, context, {
    allowedCurrentStatuses: ['active'],
    nextStatus: 'blocked',
    invalidTransitionMessage: MESSAGES.blockedTransitionInvalid,
    invalidTransitionStatusCode: 409,
    event: 'block_user',
    protectLastActiveAdmin: true,
  });
}

/**
 * Desbloquea un usuario bloqueado y lo devuelve a estado activo.
 */
export async function unblockUser(id: string, context?: ServiceContext) {
  ensureActorRole(context, ['admin']);
  return transitionUserStatus(id, context, {
    allowedCurrentStatuses: ['blocked'],
    nextStatus: 'active',
    invalidTransitionMessage: MESSAGES.unblockTransitionInvalid,
    invalidTransitionStatusCode: 409,
    event: 'unblock_user',
  });
}

/**
 * Reactiva un usuario en estado `deactivated` o `pending_deletion`.
 */
export async function reactivateUser(id: string, context?: ServiceContext) {
  ensureActorRole(context, ['admin']);
  return transitionUserStatus(id, context, {
    allowedCurrentStatuses: ['deactivated', 'pending_deletion'],
    nextStatus: 'active',
    invalidTransitionMessage: MESSAGES.reactivateTransitionInvalid,
    invalidTransitionStatusCode: 400,
    event: 'reactivate_user',
    allowDeleted: true,
    clearDeactivatedAt: true,
    clearDeletedAt: true,
  });
}

/**
 * Reinicia la contraseña de un usuario.
 *
 * Requisitos:
 * - Solo admin puede ejecutar esta operación.
 * - Devuelve contraseña temporal únicamente al llamador.
 */
export async function resetPassword(id: string, context?: ServiceContext): Promise<ResetPasswordResult> {
  ensureActorRole(context, ['admin'], MESSAGES.resetPasswordRequiresAdmin);
  const userId = ensureUserId(id);
  const temporaryPassword = generateTemporaryPassword();
  const passwordHash = await hashPassword(temporaryPassword);

  return prisma.$transaction(async (tx) => {
    const currentUser = await ensureUserExists(tx, userId);
    ensureNotDeletedUser(currentUser);

    const updatedUser = await tx.user.update({
      where: { id: userId },
      data: {
        passwordHash,
        mustChangePassword: true,
      },
    });

    await writeAuditLog(tx, {
      actorUserId: context?.actorUserId,
      targetId: userId,
      actionType: 'UPDATE',
      event: 'reset_password',
      details: {
        mustChangePassword: true,
      },
    });

    return {
      user: toUserResponse(updatedUser),
      temporaryPassword,
    };
  });
}

export default {
  createUser,
  getUserById,
  listUsers,
  updateUser,
  deleteUser,
  blockUser,
  unblockUser,
  reactivateUser,
  resetPassword,
};
