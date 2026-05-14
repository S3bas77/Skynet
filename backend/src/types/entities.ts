/**
 * API Response DTOs (Data Transfer Objects)
 *
 * Estos tipos se usan para respuestas de la API y no deben incluir secretos
 * ni campos sensibles como passwordHash, tokens o credenciales internas.
 *
 * Convención de fechas: ISO UTC strings.
 */

export type UserRole = 'admin' | 'teacher' | 'student';

export type UserStatus = 'active' | 'blocked' | 'deactivated' | 'pending_deletion';

export type User = {
  id: string;
  username: string;
  email: string;
  fullName?: string | null;
  role: UserRole;
  status: UserStatus;
  mustChangePassword: boolean;
  createdAt: string;
  updatedAt: string;
  lastActivityAt?: string | null;
  // Local (America/La_Paz) formatted timestamps for presentation
  createdAtLocal?: string;
  updatedAtLocal?: string;
  lastActivityAtLocal?: string | null;
};

export type Group = {
  id: string;
  name: string;
  description?: string | null;
  createdAt: string;
  updatedAt: string;
  createdAtLocal?: string;
  updatedAtLocal?: string;
  memberCount?: number;
};

export type GroupMembership = {
  id: string;
  groupId: string;
  userId: string;
  role?: string | null;
  createdAt: string;
  createdAtLocal?: string;
};

export type AuditLog = {
  id: string;
  action: string;
  actorId?: string | null;
  targetType?: string | null;
  targetId?: string | null;
  payload?: Record<string, unknown> | null;
  createdAt: string;
  createdAtLocal?: string;
};

export type ServerSnapshot = {
  server_status: 'healthy' | 'degraded' | 'offline';
  ram_used_percent: number | null;
  swap_used_percent: number | null;
  disk_used_percent: number | null;
  process_count: number | null;
  mounted_filesystems_count: number | null;
  captured_at: string;
  server_time: string;
};

/**
 * Ejemplo de uso:
 *
 * import type { User as PrismaUser } from '@prisma/client';
 *
 * const toUserResponse = (user: PrismaUser): User => ({
 *   id: user.id,
 *   username: user.username,
 *   email: user.email,
 *   fullName: user.fullName,
 *   role: user.role as UserRole,
 *   status: user.status as UserStatus,
 *   mustChangePassword: user.mustChangePassword,
 *   createdAt: user.createdAt.toISOString(),
 *   updatedAt: user.updatedAt.toISOString(),
 *   lastActivityAt: user.lastActivityAt?.toISOString() ?? null,
 * });
 */