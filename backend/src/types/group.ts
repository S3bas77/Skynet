import type { Group } from '@prisma/client';

export enum AuditActionType {
  CREATE,
  UPDATE,
  DELETE,
}

export enum AuditTargetType {
  GROUP,
  GROUP_MEMBERSHIP,
}

export type CreateGroupDto = {
  name: string;
  description?: string;
};

export type UpdateGroupDto = {
  groupId: string;
  name?: string;
  description?: string;
};

export type GroupMemberEntry = {
  userId: string;
  role?: string;
  createdAt: Date;
};

export type GroupWithMembers = Group & {
  members: GroupMemberEntry[];
};

export type PaginatedGroups = {
  items: Group[];
  total: number;
  page: number;
  perPage: number;
<<<<<<< HEAD
}
=======
};
>>>>>>> c73326d (feature/t060a_ group service with CRUD operations)
