export enum AuditActionType {
  CREATE = 'CREATE',
  UPDATE = 'UPDATE',
  DELETE = 'DELETE',
}

export enum AuditTargetType {
  GROUP = 'GROUP',
  GROUP_MEMBERSHIP = 'GROUP_MEMBERSHIP',
}

// ─── Modelos base (espejo de los modelos Prisma) ─────────────────────────────

export interface Group {
  id: string;
  name: string;
  description: string | null;
  createdAt: Date;
  updatedAt: Date;
}

export interface GroupMembership {
  id: string;
  groupId: string;
  userId: string;
  role: string | null;
  createdAt: Date;
}

// ─── Tipo compuesto requerido por contrato ────────────────────────────────────


export type GroupMemberUser = {
  id: string;
  name: string;
  email: string;
  status: string;
};

export type GroupMemberEntry = {
  userId: string;
  role?: string | null;
  createdAt: Date;
  user: GroupMemberUser;
};

/**
 * Estructura de respuesta: el grupo se devuelve aplanado con `members` anidado.
 */
export type GroupWithMembers = Group & { members: GroupMemberEntry[] };

// ─── DTOs de entrada ─────────────────────────────────────────────────────────

export interface CreateGroupDto {
  name: string;
  description?: string;
}

export interface UpdateGroupDto {
  groupId: string;
  name?: string;
  description?: string;
}

export interface PaginationOptions {
  page?: number;
  perPage?: number;
}

export interface GroupFilters {
  name?: string;
}

// ─── DTOs de respuesta ────────────────────────────────────────────────────────

export interface PaginatedGroups {
  items: Array<Group & { members: GroupMemberEntry[] }>;
  total: number;
  page: number;
  perPage: number;
}