import { Prisma, PrismaClient, User as PrismaUser } from '@prisma/client';
import { ROLE_SET, RoleValue } from '../constants/roles';
import { STATUS_SET, StatusValue } from '../constants/status';
import type { User } from '../types/entities';
import { formatLocal } from '../utils/timezone';

// Re-export StatusValue for use in other modules
export type { StatusValue } from '../constants/status';

const EMAIL_REGEX = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
const DEFAULT_PAGE = 1;
const DEFAULT_LIMIT = 20;
const MAX_LIMIT = 100;

export type AuditActionEvent =
  | 'create_user'
  | 'update_user'
  | 'delete_user'
  | 'block_user'
  | 'unblock_user'
  | 'reactivate_user'
  | 'reset_password';

export type AuditActionType = 'CREATE' | 'UPDATE' | 'DELETE' | 'LOGIN' | 'LOGOUT';

export type MessageCatalogEntry = {
  key: string;
  defaultMessage: string;
};

export const MESSAGES = {
  invalidUserId: {
    key: 'errors.user.invalidId',
    defaultMessage: 'El identificador de usuario es inválido.',
  },
  invalidEmail: {
    key: 'errors.user.invalidEmail',
    defaultMessage: 'El correo electrónico no tiene un formato válido.',
  },
  invalidUsername: {
    key: 'errors.user.invalidUsername',
    defaultMessage: 'El nombre de usuario es obligatorio.',
  },
  invalidRole: {
    key: 'errors.user.invalidRole',
    defaultMessage: 'El rol de usuario no es válido.',
  },
  invalidStatus: {
    key: 'errors.user.invalidStatus',
    defaultMessage: 'El estado de usuario no es válido.',
  },
  shortPassword: {
    key: 'errors.user.shortPassword',
    defaultMessage: 'La contraseña debe tener al menos 8 caracteres.',
  },
  duplicateEmail: {
    key: 'errors.user.duplicateEmail',
    defaultMessage: 'El correo electrónico ya está registrado.',
  },
  duplicateUsername: {
    key: 'errors.user.duplicateUsername',
    defaultMessage: 'El nombre de usuario ya está registrado.',
  },
  userNotFound: {
    key: 'errors.user.notFound',
    defaultMessage: 'No se encontró el usuario solicitado.',
  },
  userAlreadyDeleted: {
    key: 'errors.user.alreadyDeleted',
    defaultMessage: 'El usuario ya se encuentra eliminado.',
  },
  lastAdminProtected: {
    key: 'errors.user.lastAdminProtected',
    defaultMessage: 'No se puede modificar o eliminar al último administrador activo.',
  },
  teacherCannotManageAdmin: {
    key: 'errors.user.teacherCannotManageAdmin',
    defaultMessage: 'Los docentes no pueden crear o modificar usuarios con rol admin.',
  },
  teacherCannotElevateToAdmin: {
    key: 'errors.user.teacherCannotElevateToAdmin',
    defaultMessage: 'Los docentes no pueden asignar el rol admin.',
  },
  insufficientPermissions: {
    key: 'errors.auth.forbidden',
    defaultMessage: 'No tienes permisos suficientes para esta operación.',
  },
  blockedTransitionInvalid: {
    key: 'errors.user.blockInvalidStatus',
    defaultMessage: 'Solo se puede bloquear un usuario activo.',
  },
  unblockTransitionInvalid: {
    key: 'errors.user.unblockInvalidStatus',
    defaultMessage: 'Solo se puede desbloquear un usuario bloqueado.',
  },
  reactivateTransitionInvalid: {
    key: 'errors.user.reactivateInvalidStatus',
    defaultMessage: 'Solo se puede reactivar un usuario desactivado o pendiente de eliminación.',
  },
  resetPasswordRequiresAdmin: {
    key: 'errors.user.resetPasswordRequiresAdmin',
    defaultMessage: 'Solo un administrador puede reiniciar contraseñas.',
  },
  loginNotAllowed: {
    key: 'errors.auth.loginNotAllowed',
    defaultMessage: 'No puedes iniciar sesión con tu cuenta actual. Contacta al administrador.',
  },
  invalidPagination: {
    key: 'errors.pagination.invalid',
    defaultMessage: 'Los parámetros de paginación no son válidos.',
  },
} as const satisfies Record<string, MessageCatalogEntry>;

export type ServiceContext = {
  actorUserId?: string | null;
  actorRole?: RoleValue;
};

export type CreateUserInput = {
  username: string;
  fullName: string;
  email: string;
  role: RoleValue;
  password: string;
  isGroupAccount?: boolean;
};

export type UpdateUserInput = {
  username?: string;
  fullName?: string;
  email?: string;
  role?: RoleValue;
  status?: StatusValue;
  password?: string;
  isGroupAccount?: boolean;
};

export type GetUserOptions = {
  includeDeleted?: boolean;
  actorRole?: RoleValue;
};

export type ListUsersFilter = {
  role?: RoleValue;
  status?: StatusValue;
  search?: string;
  includeDeleted?: boolean;
};

export type ListUsersPaging = {
  page?: number;
  limit?: number;
};

export type ListUsersResult = {
  users: User[];
  pagination: {
    page: number;
    limit: number;
    total: number;
    totalPages: number;
  };
};

export type ResetPasswordResult = {
  user: User;
  temporaryPassword: string;
};

export class ServiceError extends Error {
  public readonly status: number;
  public readonly code: string;
  public readonly messageKey: string;
  public readonly details?: Record<string, unknown>;

  constructor(
    status: number,
    code: string,
    messageKey: string,
    message: string,
    details?: Record<string, unknown>
  ) {
    super(message);
    this.name = 'ServiceError';
    this.status = status;
    this.code = code;
    this.messageKey = messageKey;
    this.details = details;
  }
}

export type PrismaExecutor = Pick<PrismaClient, 'user' | 'auditLog' | 'groupMembership'>;
export type TransactionExecutor = Prisma.TransactionClient;

export const fail = (
  status: number,
  code: string,
  catalogEntry: MessageCatalogEntry,
  details?: Record<string, unknown>
): never => {
  throw new ServiceError(status, code, catalogEntry.key, catalogEntry.defaultMessage, details);
};

export const parseRole = (role: string, messageEntry = MESSAGES.invalidRole): RoleValue => {
  if (!ROLE_SET.has(role)) {
    fail(400, 'VALIDATION_ERROR', messageEntry, { role });
  }
  return role as RoleValue;
};

export const parseStatus = (status: string, messageEntry = MESSAGES.invalidStatus): StatusValue => {
  if (!STATUS_SET.has(status)) {
    fail(400, 'VALIDATION_ERROR', messageEntry, { status });
  }
  return status as StatusValue;
};

/**
 * Estados que no permiten iniciar sesión
 */
export const BLOCKED_LOGIN_STATUSES: readonly StatusValue[] = ['blocked', 'deactivated', 'pending_deletion'] as const;

export const isLoginAllowed = (status: StatusValue): boolean => {
  return !BLOCKED_LOGIN_STATUSES.includes(status);
};

export const ensureLoginAllowed = (status: StatusValue): void => {
  if (!isLoginAllowed(status)) {
    fail(401, 'UNAUTHORIZED', MESSAGES.loginNotAllowed);
  }
};

export const sanitizeUsername = (username: string): string => username.trim().toLowerCase();
export const sanitizeEmail = (email: string): string => email.trim().toLowerCase();
export const sanitizeFullName = (fullName: string): string => fullName.trim();

export const ensureEmail = (rawEmail: string): string => {
  const email = sanitizeEmail(rawEmail);
  if (!email || !EMAIL_REGEX.test(email)) {
    fail(400, 'VALIDATION_ERROR', MESSAGES.invalidEmail, { email: rawEmail });
  }
  return email;
};

export const ensureUsername = (rawUsername: string): string => {
  const username = sanitizeUsername(rawUsername);
  if (!username) {
    fail(400, 'VALIDATION_ERROR', MESSAGES.invalidUsername);
  }
  return username;
};

export const ensureMinPasswordLength = (password: string): void => {
  if (password.length < 8) {
    fail(400, 'VALIDATION_ERROR', MESSAGES.shortPassword);
  }
};

export const ensureUserId = (id: string): string => {
  const normalizedId = id.trim();
  if (!normalizedId) {
    fail(400, 'VALIDATION_ERROR', MESSAGES.invalidUserId);
  }
  return normalizedId;
};

export const ensurePaging = (paging: ListUsersPaging): Required<ListUsersPaging> => {
  const page = paging.page ?? DEFAULT_PAGE;
  const limit = paging.limit ?? DEFAULT_LIMIT;
  if (!Number.isInteger(page) || !Number.isInteger(limit) || page <= 0 || limit <= 0) {
    fail(400, 'VALIDATION_ERROR', MESSAGES.invalidPagination, { page, limit });
  }
  return {
    page,
    limit: Math.min(limit, MAX_LIMIT),
  };
};

export const isActiveAdmin = (user: PrismaUser): boolean =>
  user.role === 'admin' && user.status === 'active' && user.deletedAt === null;

export const ensureActorRole = (
  context: ServiceContext | undefined,
  allowedRoles: RoleValue[],
  messageEntry: MessageCatalogEntry = MESSAGES.insufficientPermissions
): RoleValue => {
  const actorRole = context?.actorRole;
  if (actorRole === undefined) {
    fail(403, 'AUTHORIZATION_ERROR', messageEntry, { allowedRoles, actorRole: null });
  }
  const resolvedRole = actorRole as RoleValue;
  if (!allowedRoles.includes(resolvedRole)) {
    fail(403, 'AUTHORIZATION_ERROR', messageEntry, { allowedRoles, actorRole: resolvedRole });
  }
  return resolvedRole;
};

export const ensureTeacherCreateRestrictions = (actorRole: RoleValue, role: RoleValue): void => {
  if (actorRole === 'teacher' && role === 'admin') {
    fail(403, 'AUTHORIZATION_ERROR', MESSAGES.teacherCannotElevateToAdmin);
  }
};

export const ensureTeacherUpdateRestrictions = (
  actorRole: RoleValue,
  currentUser: PrismaUser,
  input: UpdateUserInput
): void => {
  if (actorRole !== 'teacher') {
    return;
  }

  if (currentUser.role === 'admin') {
    fail(403, 'AUTHORIZATION_ERROR', MESSAGES.teacherCannotManageAdmin);
  }

  if (input.role === 'admin') {
    fail(403, 'AUTHORIZATION_ERROR', MESSAGES.teacherCannotElevateToAdmin);
  }

  const forbiddenTeacherFields: (keyof UpdateUserInput)[] = [
    'username',
    'role',
    'status',
    'password',
    'isGroupAccount',
  ];

  const touchedForbiddenField = forbiddenTeacherFields.some((field) => input[field] !== undefined);
  if (touchedForbiddenField) {
    fail(403, 'AUTHORIZATION_ERROR', MESSAGES.insufficientPermissions, {
      reason: 'teacher_field_restriction',
      forbiddenTeacherFields,
    });
  }
};

export const ensureAnotherActiveAdminExists = async (
  executor: TransactionExecutor | PrismaExecutor,
  protectedAdminUserId: string
): Promise<void> => {
  const remainingAdmins = await executor.user.count({
    where: {
      role: 'admin',
      status: 'active',
      deletedAt: null,
      id: { not: protectedAdminUserId },
    },
  });

  if (remainingAdmins === 0) {
    fail(409, 'CONFLICT_ERROR', MESSAGES.lastAdminProtected);
  }
};

export const assertDuplicateUniqueness = async (
  executor: TransactionExecutor | PrismaExecutor,
  email: string,
  username: string,
  excludeUserId?: string
): Promise<void> => {
  const duplicateUser = await executor.user.findFirst({
    where: {
      OR: [{ email }, { username }],
      ...(excludeUserId ? { id: { not: excludeUserId } } : {}),
    },
    select: {
      id: true,
      email: true,
      username: true,
    },
  });

  if (!duplicateUser) {
    return;
  }

  if (duplicateUser.email === email) {
    fail(409, 'CONFLICT_ERROR', MESSAGES.duplicateEmail, { email });
  }

  if (duplicateUser.username === username) {
    fail(409, 'CONFLICT_ERROR', MESSAGES.duplicateUsername, { username });
  }
};

export const toUserResponse = (user: PrismaUser): User => ({
  id: user.id,
  username: user.username,
  email: user.email,
  fullName: user.fullName,
  role: user.role,
  status: user.status,
  mustChangePassword: user.mustChangePassword,
  createdAt: user.createdAt.toISOString(),
  updatedAt: user.updatedAt.toISOString(),
  lastActivityAt: user.lastActivityAt?.toISOString() ?? null,
  createdAtLocal: formatLocal(user.createdAt),
  updatedAtLocal: formatLocal(user.updatedAt),
  lastActivityAtLocal: user.lastActivityAt ? formatLocal(user.lastActivityAt) : null,
});

export const writeAuditLog = async (
  executor: TransactionExecutor | PrismaExecutor,
  params: {
    actorUserId?: string | null;
    targetId: string;
    actionType: AuditActionType;
    event: AuditActionEvent;
    details?: Record<string, unknown>;
  }
): Promise<void> => {
  await executor.auditLog.create({
    data: {
      actorUserId: params.actorUserId ?? null,
      targetType: 'User',
      targetId: params.targetId,
      actionType: params.actionType,
      detailsJson: {
        event: params.event,
        ...(params.details ?? {}),
      },
    },
  });
};

export const ensureUserExists = async (
  executor: TransactionExecutor | PrismaExecutor,
  id: string
): Promise<PrismaUser> => {
  const user = await executor.user.findUnique({
    where: { id },
  });

  if (!user) {
    fail(404, 'NOT_FOUND_ERROR', MESSAGES.userNotFound);
  }

  return user!;
};

export const mapPrismaUniqueError = (error: unknown): never => {
  if (error instanceof Prisma.PrismaClientKnownRequestError && error.code === 'P2002') {
    const target = Array.isArray(error.meta?.target) ? error.meta?.target.join(',') : '';

    if (target.includes('email')) {
      fail(409, 'CONFLICT_ERROR', MESSAGES.duplicateEmail);
    }
    if (target.includes('username')) {
      fail(409, 'CONFLICT_ERROR', MESSAGES.duplicateUsername);
    }
    fail(409, 'CONFLICT_ERROR', MESSAGES.duplicateUsername, { target });
  }

  throw error;
};
