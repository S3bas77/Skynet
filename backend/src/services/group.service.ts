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
import { PrismaClient, Prisma, ActionType } from '@prisma/client';
import {
  AuditTargetType,
  CreateGroupDto,
  UpdateGroupDto,
  PaginationOptions,
  GroupFilters,
  Group,
  GroupMembership,
  GroupWithMembers,
  GroupMemberEntry,
  PaginatedGroups,
} from '../types/group';

// ─── Errores de dominio ───────────────────────────────────────────────────────

export class NotFoundError extends Error {
  readonly statusCode = 404;
  constructor(message: string) {
    super(message);
    this.name = 'NotFoundError';
  }
}

export class ConflictError extends Error {
  readonly statusCode = 409;
  constructor(message: string) {
    super(message);
    this.name = 'ConflictError';
  }
}

export class ValidationError extends Error {
  readonly statusCode = 422;
  constructor(message: string) {
    super(message);
    this.name = 'ValidationError';
  }
}

// ─── Constantes de validación ─────────────────────────────────────────────────

const NAME_MIN = 3;
const NAME_MAX = 100;
const DESC_MAX = 500;

// ─── Código Prisma de violación de unique ─────────────────────────────────────

const PRISMA_UNIQUE_VIOLATION = 'P2002';

// ─── Clase principal ──────────────────────────────────────────────────────────

export class GroupService {
  constructor(private readonly prisma: PrismaClient) {}

  // ─── Helpers privados ───────────────────────────────────────────────────────

  private validateGroupFields(name?: string, description?: string): void {
    if (name !== undefined) {
      if (name.trim().length < NAME_MIN || name.trim().length > NAME_MAX) {
        throw new ValidationError(
          `El nombre del grupo debe tener entre ${NAME_MIN} y ${NAME_MAX} caracteres.`,
        );
      }
    }
    if (description !== undefined && description.length > DESC_MAX) {
      throw new ValidationError(
        `La descripción no puede superar los ${DESC_MAX} caracteres.`,
      );
    }
  }

  private isUniqueViolation(err: unknown): boolean {
    return (
      err instanceof Prisma.PrismaClientKnownRequestError &&
      err.code === PRISMA_UNIQUE_VIOLATION
    );
  }

  /**
   * Construye el payload alineado con el modelo AuditLog del schema:
   * actionType  → enum ActionType de Prisma
   * targetType  → string (VARCHAR 50)
   * actorUserId → id del usuario que ejecuta la acción
   * detailsJson → Json? (usa Prisma.JsonNull cuando no hay datos)
   */
  private buildAuditPayload(
    actionType: ActionType,
    targetType: AuditTargetType,
    targetId: string,
    actorUserId: string,
    detailsJson?: Prisma.InputJsonValue,
  ): Prisma.AuditLogUncheckedCreateInput {
    return {
      actionType,
      targetType,
      targetId,
      actorUserId,
      detailsJson: detailsJson ?? Prisma.JsonNull,
    };
  }

  // ─── Métodos públicos ───────────────────────────────────────────────────────

  /**
   * Crea un grupo nuevo.
   * Registra auditoría dentro de la misma transacción.
   * Lanza ConflictError si el nombre ya existe.
   */
  async createGroup(dto: CreateGroupDto, performedBy: string): Promise<Group> {
    this.validateGroupFields(dto.name, dto.description);

    try {
      const group = await this.prisma.$transaction(async (tx) => {
        const created = await tx.group.create({
          data: {
            name: dto.name.trim(),
            description: dto.description ?? null,
          },
        });

        await tx.auditLog.create({
          data: this.buildAuditPayload(
            ActionType.CREATE,
            AuditTargetType.GROUP,
            created.id,
            performedBy,
            { name: created.name },
          ),
        });

        return created;
      });

      return group as Group;
    } catch (err) {
      if (this.isUniqueViolation(err)) {
        throw new ConflictError(`Ya existe un grupo con el nombre "${dto.name}".`);
      }
      throw err;
    }
  }

  /**
   * Retorna un grupo junto con sus miembros.
   * Estructura de respuesta: { group, members } — NO aplanada.
   * Lanza NotFoundError si el grupo no existe.
   */
  async getGroupById(groupId: string): Promise<GroupWithMembers> {
    const raw = await this.prisma.group.findUnique({
      where: { id: groupId },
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

    if (!raw) {
      throw new NotFoundError(`Grupo con id "${groupId}" no encontrado.`);
    }

    const { memberships, ...groupData } = raw;

    const members: GroupMemberEntry[] = memberships.map((m) => ({
      userId: m.userId,
      role: m.role,
      createdAt: m.createdAt,
    }));

    return {
      group: groupData as Group,
      members,
    };
  }

  /**
   * Lista grupos con paginación y filtro opcional por nombre.
   */
  async getAllGroups(
    pagination?: PaginationOptions,
    filters?: GroupFilters,
  ): Promise<PaginatedGroups> {
    const page = pagination?.page && pagination.page > 0 ? pagination.page : 1;
    const perPage =
      pagination?.perPage && pagination.perPage > 0 ? pagination.perPage : 20;
    const skip = (page - 1) * perPage;

    const where: Prisma.GroupWhereInput = filters?.name
      ? { name: { contains: filters.name, mode: 'insensitive' } }
      : {};

    const [items, total] = await this.prisma.$transaction([
      this.prisma.group.findMany({ where, skip, take: perPage, orderBy: { createdAt: 'desc' } }),
      this.prisma.group.count({ where }),
    ]);

    return { items: items as Group[], total, page, perPage };
  }

  /**
   * Actualiza nombre y/o descripción de un grupo.
   * Registra auditoría dentro de la misma transacción.
   * Lanza NotFoundError si no existe, ConflictError si el nombre ya está tomado.
   */
  async updateGroup(dto: UpdateGroupDto, performedBy: string): Promise<Group> {
    this.validateGroupFields(dto.name, dto.description);

    const existing = await this.prisma.group.findUnique({
      where: { id: dto.groupId },
    });

    if (!existing) {
      throw new NotFoundError(`Grupo con id "${dto.groupId}" no encontrado.`);
    }

    const data: Prisma.GroupUpdateInput = {};
    if (dto.name !== undefined) data.name = dto.name.trim();
    if (dto.description !== undefined) data.description = dto.description;

    try {
      const updated = await this.prisma.$transaction(async (tx) => {
        const group = await tx.group.update({
          where: { id: dto.groupId },
          data,
        });

        await tx.auditLog.create({
          data: this.buildAuditPayload(
            ActionType.UPDATE,
            AuditTargetType.GROUP,
            group.id,
            performedBy,
            {
              changes: {
                groupId: dto.groupId,
                ...(dto.name !== undefined ? { name: dto.name } : {}),
                ...(dto.description !== undefined ? { description: dto.description } : {}),
              },
            },
          ),
        });

        return group;
      });

      return updated as Group;
    } catch (err) {
      if (this.isUniqueViolation(err)) {
        throw new ConflictError(`Ya existe un grupo con el nombre "${dto.name}".`);
      }
      throw err;
    }
  }

  /**
   * Elimina un grupo.
   * Lanza ConflictError si el grupo tiene miembros activos.
   * Registra auditoría dentro de la misma transacción.
   */
  async deleteGroup(groupId: string, performedBy: string): Promise<void> {
    const existing = await this.prisma.group.findUnique({
      where: { id: groupId },
    });

    if (!existing) {
      throw new NotFoundError(`Grupo con id "${groupId}" no encontrado.`);
    }

    const memberCount = await this.prisma.groupMembership.count({
      where: { groupId },
    });

    if (memberCount > 0) {
      throw new ConflictError(
        `No se puede eliminar el grupo "${existing.name}" porque tiene ${memberCount} miembro(s) activo(s).`,
      );
    }

    await this.prisma.$transaction(async (tx) => {
      await tx.group.delete({ where: { id: groupId } });

      await tx.auditLog.create({
        data: this.buildAuditPayload(
          ActionType.DELETE,
          AuditTargetType.GROUP,
          groupId,
          performedBy,
          { name: existing.name },
        ),
      });
    });
  }

  /**
   * Agrega un usuario como miembro de un grupo.
   * Maneja concurrencia: chequeo previo + captura de P2002.
   * Lanza ConflictError si ya es miembro.
   */
  async addMember(
    groupId: string,
    userId: string,
    performedBy: string,
    role?: string,
  ): Promise<GroupMembership> {
    const group = await this.prisma.group.findUnique({ where: { id: groupId } });
    if (!group) {
      throw new NotFoundError(`Grupo con id "${groupId}" no encontrado.`);
    }

    const user = await this.prisma.user.findUnique({ where: { id: userId } });
    if (!user) {
      throw new NotFoundError(`Usuario con id "${userId}" no encontrado.`);
    }

    const alreadyMember = await this.prisma.groupMembership.findUnique({
      where: { groupId_userId: { groupId, userId } },
    });

    if (alreadyMember) {
      throw new ConflictError(
        `El usuario "${userId}" ya es miembro del grupo "${groupId}".`,
      );
    }

    try {
      const membership = await this.prisma.$transaction(async (tx) => {
        const created = await tx.groupMembership.create({
          data: { groupId, userId, role: role ?? null },
        });

        await tx.auditLog.create({
          data: this.buildAuditPayload(
            ActionType.CREATE,
            AuditTargetType.GROUP_MEMBERSHIP,
            created.id,
            performedBy,
            { groupId, userId, ...(role !== undefined ? { role } : {}) },
          ),
        });

        return created;
      });

      return membership as GroupMembership;
    } catch (err) {
      if (this.isUniqueViolation(err)) {
        throw new ConflictError(
          `El usuario "${userId}" ya es miembro del grupo "${groupId}".`,
        );
      }
      throw err;
    }
  }

  /**
   * Elimina un usuario del grupo.
   * Operación idempotente: si la membresía no existe, retorna sin error.
   * Registra auditoría solo si había membresía que eliminar.
   */
  async removeMember(
    groupId: string,
    userId: string,
    performedBy: string,
  ): Promise<void> {
    const membership = await this.prisma.groupMembership.findUnique({
      where: { groupId_userId: { groupId, userId } },
    });

    if (!membership) return;

    await this.prisma.$transaction(async (tx) => {
      await tx.groupMembership.delete({
        where: { groupId_userId: { groupId, userId } },
      });

      await tx.auditLog.create({
        data: this.buildAuditPayload(
          ActionType.DELETE,
          AuditTargetType.GROUP_MEMBERSHIP,
          membership.id,
          performedBy,
          { groupId, userId },
        ),
      });
    });
  }

  /**
   * Retorna la lista de miembros de un grupo.
   * Lanza NotFoundError si el grupo no existe.
   */
  async getGroupMembers(groupId: string): Promise<GroupMemberEntry[]> {
    const group = await this.prisma.group.findUnique({ where: { id: groupId } });
    if (!group) {
      throw new NotFoundError(`Grupo con id "${groupId}" no encontrado.`);
    }

    const memberships = await this.prisma.groupMembership.findMany({
      where: { groupId },
      select: { userId: true, role: true, createdAt: true },
    });

    return memberships.map((m) => ({
      userId: m.userId,
      role: m.role,
      createdAt: m.createdAt,
    }));
  }
}
