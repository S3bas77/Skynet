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

export type GroupMemberEntry = {
  userId: string;
  role?: string | null;
  createdAt: Date;
};

/**
 * Estructura de respuesta exacta requerida por el contrato de API.
 * getGroupById retorna este tipo, NO un objeto aplanado.
 */
export type GroupWithMembers = {
  group: Group;
  members: GroupMemberEntry[];
};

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
  items: Group[];
  total: number;
  page: number;
  perPage: number;
}