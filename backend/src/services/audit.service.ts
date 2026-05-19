import { ActionType, Prisma } from '@prisma/client';
import prisma from '../config/database';
import { formatLocal } from '../utils/timezone';

export type AuditLogsFilter = {
  userId?: string;
  action?: string;
  entityType?: string;
  entity?: string;
  startDate?: Date;
  endDate?: Date;
  limit: number;
  offset: number;
};

export type AuditLogsResult = {
  data: Prisma.AuditLogGetPayload<object>[];
  total: number;
  limit: number;
  offset: number;
};

export const getAuditLogs = async (filter: AuditLogsFilter): Promise<AuditLogsResult> => {
  const where: Prisma.AuditLogWhereInput = {};

  if (filter.userId) {
    where.actorUserId = filter.userId;
  }

  if (filter.action) {
    const normalized = filter.action.trim().toUpperCase();
    if (Object.values(ActionType).includes(normalized as ActionType)) {
      where.actionType = normalized as ActionType;
    }
  }

  if (filter.entityType) {
    where.targetType = filter.entityType;
  }

  if (filter.entity) {
    where.targetId = filter.entity;
  }

  if (filter.startDate || filter.endDate) {
    where.createdAt = {
      ...(filter.startDate ? { gte: filter.startDate } : {}),
      ...(filter.endDate ? { lte: filter.endDate } : {}),
    };
  }

  const [data, total] = await Promise.all([
    prisma.auditLog.findMany({
      where,
      orderBy: { createdAt: 'desc' },
      take: filter.limit,
      skip: filter.offset,
    }),
    prisma.auditLog.count({ where }),
  ]);

  return { data, total, limit: filter.limit, offset: filter.offset };
};

export type AuditLogsFilter = {
  userId?: string;
  action?: string;
  entityType?: string;
  entity?: string;
  startDate?: Date;
  endDate?: Date;
  limit: number;
  offset: number;
};

export type AuditLogsResult = {
  data: Prisma.AuditLogGetPayload<object>[];
  total: number;
  limit: number;
  offset: number;
};

export const getAuditLogs = async (filter: AuditLogsFilter): Promise<AuditLogsResult> => {
  const where: Prisma.AuditLogWhereInput = {};

  if (filter.userId) {
    where.actorUserId = filter.userId;
  }

  if (filter.action) {
    const normalized = filter.action.trim().toUpperCase();
    if (Object.values(ActionType).includes(normalized as ActionType)) {
      where.actionType = normalized as ActionType;
    }
  }

  if (filter.entityType) {
    where.targetType = filter.entityType;
  }

  if (filter.entity) {
    where.targetId = filter.entity;
  }

  if (filter.startDate || filter.endDate) {
    where.createdAt = {
      ...(filter.startDate ? { gte: filter.startDate } : {}),
      ...(filter.endDate ? { lte: filter.endDate } : {}),
    };
  }

  const [data, total] = await Promise.all([
    prisma.auditLog.findMany({
      where,
      orderBy: { createdAt: 'desc' },
      take: filter.limit,
      skip: filter.offset,
    }),
    prisma.auditLog.count({ where }),
  ]);

  return { data, total, limit: filter.limit, offset: filter.offset };
};

export const AUDIT_ACTION_TYPES = {
  CREATE: ActionType.CREATE,
  UPDATE: ActionType.UPDATE,
  DELETE: ActionType.DELETE,
  LOGIN: ActionType.LOGIN,
  LOGOUT: ActionType.LOGOUT,
} as const;

type AuditActionType = (typeof AUDIT_ACTION_TYPES)[keyof typeof AUDIT_ACTION_TYPES];

type AuditActionParams = {
  actorUserId?: string;
  actionType: string;
  targetType?: string;
  targetId?: string;
  details?: Record<string, any>;
};

const SENSITIVE_KEYS = new Set([
  'password',
  'passwordhash',
  'token',
  'accesstoken',
  'refreshtoken',
  'authorization',
  'secret',
  'apikey',
]);

const DEFAULT_TARGET_TYPE = 'unknown';

const isPlainObject = (value: unknown): value is Record<string, any> =>
  typeof value === 'object' && value !== null && !Array.isArray(value);

const sanitizeValue = (value: unknown): unknown => {
  if (value === null) {
    return null;
  }

  if (Array.isArray(value)) {
    return value
      .map((item) => sanitizeValue(item))
      .filter((item) => item !== undefined);
  }

  if (value instanceof Date) {
    return value.toISOString();
  }

  if (typeof value === 'bigint') {
    return value.toString();
  }

  if (typeof value === 'string' || typeof value === 'number' || typeof value === 'boolean') {
    return value;
  }

  if (isPlainObject(value)) {
    const sanitized: Record<string, unknown> = {};

    for (const [key, rawValue] of Object.entries(value)) {
      if (SENSITIVE_KEYS.has(key.toLowerCase())) {
        continue;
      }

      const cleanedValue = sanitizeValue(rawValue);
      if (cleanedValue !== undefined) {
        sanitized[key] = cleanedValue;
      }
    }

    return sanitized;
  }

  // Non-serializable or unsupported values are removed.
  return undefined;
};

const sanitizeDetails = (details?: Record<string, any>): Prisma.JsonValue | undefined => {
  if (details === undefined) {
    return undefined;
  }

  const sanitized = sanitizeValue(details);
  if (sanitized === undefined) {
    return undefined;
  }

  return sanitized as Prisma.JsonValue;
};

const normalizeActionType = (value: string): AuditActionType | undefined => {
  if (typeof value !== 'string') {
    return undefined;
  }

  const normalized = value.trim().toUpperCase();

  if (Object.values(AUDIT_ACTION_TYPES).includes(normalized as AuditActionType)) {
    return normalized as AuditActionType;
  }

  return undefined;
};

/**
 * Servicio de auditoría para trazabilidad en middleware, servicios y controladores.
 * No debe bloquear el flujo principal si falla la persistencia del log.
 */
export const logAction = async (params: AuditActionParams): Promise<void> => {
  const actionType = normalizeActionType(params.actionType);
  if (!actionType) {
    console.error('Audit service: invalid actionType', params.actionType);
    return;
  }

  const safeDetails = sanitizeDetails(params.details);

  try {
    await prisma.auditLog.create({
  data: {
    actorUserId: params.actorUserId ?? null,
    targetType: params.targetType?.trim() || DEFAULT_TARGET_TYPE,
    targetId: params.targetId ?? null,
    actionType,
    detailsJson: {
      timestampLocal: formatLocal(new Date()),
      ...(typeof safeDetails === 'object' && safeDetails !== null ? safeDetails : {}),
    },
  },
});
  } catch (err) {
    console.error('Audit service failed to persist log:', err);
  }
};
