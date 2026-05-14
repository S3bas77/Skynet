import { ActionType, Group, GroupMembership, Prisma } from '@prisma/client';
import prisma from '../config/database';
import {
  AuditActionType,
  AuditTargetType,
  CreateGroupDto,
  GroupMemberEntry,
  GroupWithMembers,
  PaginatedGroups,
  UpdateGroupDto,
} from '../types/group';
import {
  ServiceError as ConflictError,
  ServiceError as NotFoundError,
  ServiceError as ValidationError,
} from './user.service.shared';

const DEFAULT_PAGE = 1;
const DEFAULT_PER_PAGE = 20;
const MAX_NAME_LENGTH = 100;
const MIN_NAME_LENGTH = 3;
const MAX_DESCRIPTION_LENGTH = 500;
const MAX_MEMBER_ROLE_LENGTH = 50;
const AUDIT_ACTION_TO_PRISMA: Record<AuditActionType, ActionType> = {
  [AuditActionType.CREATE]: ActionType.CREATE,
  [AuditActionType.UPDATE]: ActionType.UPDATE,
  [AuditActionType.DELETE]: ActionType.DELETE,
};
const AUDIT_TARGET_TO_DB_VALUE: Record<AuditTargetType, string> = {
  [AuditTargetType.GROUP]: 'GROUP',
  [AuditTargetType.GROUP_MEMBERSHIP]: 'GROUP_MEMBERSHIP',
};

type PaginationInput = {
  page?: number;
  perPage?: number;
};

type GroupFilters = {
  name?: string;
};

type AuditLogPayload = {
  action: AuditActionType;
  targetType: AuditTargetType;
  targetId: string;
  performedBy: string;
  metadata: Prisma.JsonObject;
};

export class GroupService {
  /**
   * Creates a group and records the action in the audit log.
   */
  public async createGroup(dto: CreateGroupDto, performedBy: string): Promise<Group> {
    const name = this.validateName(dto.name);
    const description = this.validateDescription(dto.description);
    const actorId = this.validateRequiredId(performedBy, 'errors.group.actor.invalid', 'El actor es obligatorio.');

    const duplicate = await prisma.group.findUnique({
      where: { name },
      select: { id: true },
    });

    if (duplicate) {
      throw new ConflictError(
        409,
        'CONFLICT_ERROR',
        'errors.group.duplicateName',
        'Ya existe un grupo con ese nombre.',
        { name }
      );
    }

    try {
      return await prisma.$transaction(async (tx) => {
        const createdGroup = await tx.group.create({
          data: {
            name,
            description,
          },
        });

        await this.writeAuditLog(tx, {
          action: AuditActionType.CREATE,
          targetType: AuditTargetType.GROUP,
          targetId: createdGroup.id,
          performedBy: actorId,
          metadata: {
            name: createdGroup.name,
            ...(createdGroup.description ? { description: createdGroup.description } : {}),
          },
        });

        return createdGroup;
      });
    } catch (error) {
      if (this.isUniqueConstraintError(error)) {
        throw new ConflictError(
          409,
          'CONFLICT_ERROR',
          'errors.group.duplicateName',
          'Ya existe un grupo con ese nombre.',
          { name }
        );
      }

      throw error;
    }
  }

  /**
   * Returns one group by id including membership records.
   */
  public async getGroupById(groupId: string): Promise<GroupWithMembers> {
    const normalizedGroupId = this.validateRequiredId(
      groupId,
      'errors.group.invalidId',
      'El identificador de grupo es inválido.'
    );

    const group = await prisma.group.findUnique({
      where: { id: normalizedGroupId },
      include: {
        memberships: {
          select: {
            userId: true,
            role: true,
            createdAt: true,
          },
        },
      },
    });

    if (!group) {
      throw new NotFoundError(
        404,
        'NOT_FOUND_ERROR',
        'errors.group.notFound',
        'No se encontró el grupo solicitado.',
        { groupId: normalizedGroupId }
      );
    }

    const { memberships, ...baseGroup } = group;

    return {
      ...baseGroup,
      members: memberships.map((membership) => ({
        userId: membership.userId,
        ...(membership.role !== null ? { role: membership.role } : {}),
        createdAt: membership.createdAt,
      })),
    };
  }

  /**
   * Returns a paginated list of groups with optional name filtering.
   */
  public async getAllGroups(pagination: PaginationInput = {}, filters: GroupFilters = {}): Promise<PaginatedGroups> {
    const { page, perPage } = this.validatePagination(pagination);
    const nameFilter = filters.name?.trim();

    const where: Prisma.GroupWhereInput = {};

    if (nameFilter) {
      where.name = {
        contains: nameFilter,
        mode: 'insensitive',
      };
    }

    const [items, total] = await prisma.$transaction([
      prisma.group.findMany({
        where,
        orderBy: { createdAt: 'desc' },
        skip: (page - 1) * perPage,
        take: perPage,
      }),
      prisma.group.count({ where }),
    ]);

    return {
      items,
      total,
      page,
      perPage,
    };
  }

  /**
   * Updates a group and records the action in the audit log.
   */
  public async updateGroup(dto: UpdateGroupDto, performedBy: string): Promise<Group> {
    const groupId = this.validateRequiredId(
      dto.groupId,
      'errors.group.invalidId',
      'El identificador de grupo es inválido.'
    );
    const actorId = this.validateRequiredId(performedBy, 'errors.group.actor.invalid', 'El actor es obligatorio.');

    const updateData: Prisma.GroupUpdateInput = {};
    if (dto.name !== undefined) {
      updateData.name = this.validateName(dto.name);
    }
    if (dto.description !== undefined) {
      updateData.description = this.validateDescription(dto.description);
    }

    if (Object.keys(updateData).length === 0) {
      throw new ValidationError(
        400,
        'VALIDATION_ERROR',
        'errors.group.emptyUpdate',
        'Debe enviar al menos un campo para actualizar.',
        { groupId }
      );
    }

    return prisma.$transaction(async (tx) => {
      const currentGroup = await tx.group.findUnique({
        where: { id: groupId },
      });

      if (!currentGroup) {
        throw new NotFoundError(
          404,
          'NOT_FOUND_ERROR',
          'errors.group.notFound',
          'No se encontró el grupo solicitado.',
          { groupId }
        );
      }

      let updatedGroup: Group;

      try {
        updatedGroup = await tx.group.update({
          where: { id: groupId },
          data: updateData,
        });
      } catch (error) {
        if (this.isUniqueConstraintError(error)) {
          throw new ConflictError(
            409,
            'CONFLICT_ERROR',
            'errors.group.duplicateName',
            'Ya existe un grupo con ese nombre.',
            { name: updateData.name }
          );
        }

        throw error;
      }

      await this.writeAuditLog(tx, {
        action: AuditActionType.UPDATE,
        targetType: AuditTargetType.GROUP,
        targetId: updatedGroup.id,
        performedBy: actorId,
        metadata: {
          previousName: currentGroup.name,
          newName: updatedGroup.name,
          previousDescription: currentGroup.description,
          newDescription: updatedGroup.description,
        },
      });

      return updatedGroup;
    });
  }

  /**
   * Deletes a group if it has no members and records the action in the audit log.
   */
  public async deleteGroup(groupId: string, performedBy: string): Promise<void> {
    const normalizedGroupId = this.validateRequiredId(
      groupId,
      'errors.group.invalidId',
      'El identificador de grupo es inválido.'
    );
    const actorId = this.validateRequiredId(performedBy, 'errors.group.actor.invalid', 'El actor es obligatorio.');

    await prisma.$transaction(async (tx) => {
      const group = await tx.group.findUnique({
        where: { id: normalizedGroupId },
      });

      if (!group) {
        throw new NotFoundError(
          404,
          'NOT_FOUND_ERROR',
          'errors.group.notFound',
          'No se encontró el grupo solicitado.',
          { groupId: normalizedGroupId }
        );
      }

      const memberCount = await tx.groupMembership.count({
        where: { groupId: normalizedGroupId },
      });

      if (memberCount > 0) {
        throw new ConflictError(
          409,
          'CONFLICT_ERROR',
          'errors.group.hasMembers',
          'No se puede eliminar un grupo con miembros asignados.',
          { groupId: normalizedGroupId, memberCount }
        );
      }

      await tx.group.delete({
        where: { id: normalizedGroupId },
      });

      await this.writeAuditLog(tx, {
        action: AuditActionType.DELETE,
        targetType: AuditTargetType.GROUP,
        targetId: normalizedGroupId,
        performedBy: actorId,
        metadata: {
          name: group.name,
        },
      });
    });
  }

  /**
   * Adds a user to a group and records the action in the audit log.
   */
  public async addMember(
    groupId: string,
    userId: string,
    performedBy: string,
    role?: string
  ): Promise<GroupMembership> {
    const normalizedGroupId = this.validateRequiredId(
      groupId,
      'errors.group.invalidId',
      'El identificador de grupo es inválido.'
    );
    const normalizedUserId = this.validateRequiredId(
      userId,
      'errors.group.member.invalidUserId',
      'El identificador de usuario es inválido.'
    );
    const actorId = this.validateRequiredId(performedBy, 'errors.group.actor.invalid', 'El actor es obligatorio.');
    const membershipRole = this.validateMemberRole(role);

    return prisma.$transaction(async (tx) => {
      const [group, user] = await Promise.all([
        tx.group.findUnique({ where: { id: normalizedGroupId }, select: { id: true } }),
        tx.user.findUnique({ where: { id: normalizedUserId }, select: { id: true } }),
      ]);

      if (!group) {
        throw new NotFoundError(
          404,
          'NOT_FOUND_ERROR',
          'errors.group.notFound',
          'No se encontró el grupo solicitado.',
          { groupId: normalizedGroupId }
        );
      }

      if (!user) {
        throw new NotFoundError(
          404,
          'NOT_FOUND_ERROR',
          'errors.user.notFound',
          'No se encontró el usuario solicitado.',
          { userId: normalizedUserId }
        );
      }

      const existingMembership = await tx.groupMembership.findUnique({
        where: {
          groupId_userId: {
            groupId: normalizedGroupId,
            userId: normalizedUserId,
          },
        },
        select: { id: true },
      });

      if (existingMembership) {
        throw new ConflictError(
          409,
          'CONFLICT_ERROR',
          'errors.group.member.duplicate',
          'El usuario ya pertenece al grupo.',
          { groupId: normalizedGroupId, userId: normalizedUserId }
        );
      }

      let createdMembership: GroupMembership;

      try {
        createdMembership = await tx.groupMembership.create({
          data: {
            groupId: normalizedGroupId,
            userId: normalizedUserId,
            role: membershipRole,
          },
        });
      } catch (error) {
        if (this.isUniqueConstraintError(error)) {
          throw new ConflictError(
            409,
            'CONFLICT_ERROR',
            'errors.group.member.duplicate',
            'El usuario ya pertenece al grupo.',
            { groupId: normalizedGroupId, userId: normalizedUserId }
          );
        }

        throw error;
      }

      await this.writeAuditLog(tx, {
        action: AuditActionType.CREATE,
        targetType: AuditTargetType.GROUP_MEMBERSHIP,
        targetId: createdMembership.id,
        performedBy: actorId,
          metadata: {
            groupId: normalizedGroupId,
            userId: normalizedUserId,
            ...(createdMembership.role !== null ? { role: createdMembership.role } : {}),
          },
        });

      return createdMembership;
    });
  }

  /**
   * Removes a user from a group. The operation is idempotent.
   */
  public async removeMember(groupId: string, userId: string, performedBy: string): Promise<void> {
    const normalizedGroupId = this.validateRequiredId(
      groupId,
      'errors.group.invalidId',
      'El identificador de grupo es inválido.'
    );
    const normalizedUserId = this.validateRequiredId(
      userId,
      'errors.group.member.invalidUserId',
      'El identificador de usuario es inválido.'
    );
    const actorId = this.validateRequiredId(performedBy, 'errors.group.actor.invalid', 'El actor es obligatorio.');

    await prisma.$transaction(async (tx) => {
      const existingMembership = await tx.groupMembership.findUnique({
        where: {
          groupId_userId: {
            groupId: normalizedGroupId,
            userId: normalizedUserId,
          },
        },
      });

      if (!existingMembership) {
        return;
      }

      await tx.groupMembership.delete({
        where: { id: existingMembership.id },
      });

      await this.writeAuditLog(tx, {
        action: AuditActionType.DELETE,
        targetType: AuditTargetType.GROUP_MEMBERSHIP,
        targetId: existingMembership.id,
        performedBy: actorId,
        metadata: {
          groupId: normalizedGroupId,
          userId: normalizedUserId,
          ...(existingMembership.role !== null ? { role: existingMembership.role } : {}),
        },
      });
    });
  }

  /**
   * Returns all members for a group.
   */
  public async getGroupMembers(groupId: string): Promise<GroupMemberEntry[]> {
    const normalizedGroupId = this.validateRequiredId(
      groupId,
      'errors.group.invalidId',
      'El identificador de grupo es inválido.'
    );

    const group = await prisma.group.findUnique({
      where: { id: normalizedGroupId },
      select: { id: true },
    });

    if (!group) {
      throw new NotFoundError(
        404,
        'NOT_FOUND_ERROR',
        'errors.group.notFound',
        'No se encontró el grupo solicitado.',
        { groupId: normalizedGroupId }
      );
    }

    return prisma.groupMembership.findMany({
      where: { groupId: normalizedGroupId },
      select: {
        userId: true,
        role: true,
        createdAt: true,
      },
      orderBy: { createdAt: 'asc' },
    }).then((memberships) =>
      memberships.map((membership) => ({
        userId: membership.userId,
        ...(membership.role !== null ? { role: membership.role } : {}),
        createdAt: membership.createdAt,
      }))
    );
  }

  private validateRequiredId(rawId: string, messageKey: string, message: string): string {
    const normalizedId = rawId?.trim();

    if (!normalizedId) {
      throw new ValidationError(400, 'VALIDATION_ERROR', messageKey, message);
    }

    return normalizedId;
  }

  private validateName(rawName: string): string {
    if (typeof rawName !== 'string') {
      throw new ValidationError(
        400,
        'VALIDATION_ERROR',
        'errors.group.name.required',
        'El nombre del grupo es obligatorio.'
      );
    }

    const name = rawName.trim();

    if (!name) {
      throw new ValidationError(
        400,
        'VALIDATION_ERROR',
        'errors.group.name.required',
        'El nombre del grupo es obligatorio.'
      );
    }

    if (name.length < MIN_NAME_LENGTH) {
      throw new ValidationError(
        400,
        'VALIDATION_ERROR',
        'errors.group.name.minLength',
        `El nombre del grupo debe tener al menos ${MIN_NAME_LENGTH} caracteres.`,
        { minLength: MIN_NAME_LENGTH }
      );
    }

    if (name.length > MAX_NAME_LENGTH) {
      throw new ValidationError(
        400,
        'VALIDATION_ERROR',
        'errors.group.name.maxLength',
        `El nombre del grupo no puede superar ${MAX_NAME_LENGTH} caracteres.`,
        { maxLength: MAX_NAME_LENGTH }
      );
    }

    return name;
  }

  private validateDescription(rawDescription?: string): string | null | undefined {
    if (rawDescription === undefined) {
      return undefined;
    }

    if (typeof rawDescription !== 'string') {
      throw new ValidationError(
        400,
        'VALIDATION_ERROR',
        'errors.group.description.invalid',
        'La descripción del grupo debe ser texto.'
      );
    }

    const description = rawDescription.trim();

    if (description.length > MAX_DESCRIPTION_LENGTH) {
      throw new ValidationError(
        400,
        'VALIDATION_ERROR',
        'errors.group.description.maxLength',
        `La descripción del grupo no puede superar ${MAX_DESCRIPTION_LENGTH} caracteres.`,
        { maxLength: MAX_DESCRIPTION_LENGTH }
      );
    }

    return description || null;
  }

  private validateMemberRole(rawRole?: string): string | null | undefined {
    if (rawRole === undefined) {
      return undefined;
    }

    if (typeof rawRole !== 'string') {
      throw new ValidationError(
        400,
        'VALIDATION_ERROR',
        'errors.group.member.role.invalid',
        'El rol de membresía debe ser texto.'
      );
    }

    const role = rawRole.trim();

    if (role.length > MAX_MEMBER_ROLE_LENGTH) {
      throw new ValidationError(
        400,
        'VALIDATION_ERROR',
        'errors.group.member.role.maxLength',
        `El rol de membresía no puede superar ${MAX_MEMBER_ROLE_LENGTH} caracteres.`,
        { maxLength: MAX_MEMBER_ROLE_LENGTH }
      );
    }

    return role || null;
  }

  private validatePagination(pagination: PaginationInput): Required<PaginationInput> {
    const page = pagination.page ?? DEFAULT_PAGE;
    const perPage = pagination.perPage ?? DEFAULT_PER_PAGE;

    if (!Number.isInteger(page) || page < 1) {
      throw new ValidationError(
        400,
        'VALIDATION_ERROR',
        'errors.pagination.invalidPage',
        'El parámetro page debe ser un entero mayor o igual a 1.',
        { page }
      );
    }

    if (!Number.isInteger(perPage) || perPage < 1) {
      throw new ValidationError(
        400,
        'VALIDATION_ERROR',
        'errors.pagination.invalidPerPage',
        'El parámetro perPage debe ser un entero mayor o igual a 1.',
        { perPage }
      );
    }

    return { page, perPage };
  }

  private isUniqueConstraintError(error: unknown): boolean {
    return error instanceof Prisma.PrismaClientKnownRequestError && error.code === 'P2002';
  }

  private async writeAuditLog(tx: Prisma.TransactionClient, payload: AuditLogPayload): Promise<void> {
    await tx.auditLog.create({
      data: {
        actionType: AUDIT_ACTION_TO_PRISMA[payload.action],
        targetType: AUDIT_TARGET_TO_DB_VALUE[payload.targetType],
        targetId: payload.targetId,
        actorUserId: payload.performedBy,
        detailsJson: payload.metadata,
      },
    });
  }
}

export default new GroupService();
