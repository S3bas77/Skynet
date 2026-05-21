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
          include: {
            user: {
              select: {
                id: true,
                fullName: true,
                email: true,
                status: true,
              },
            },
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
      user: {
        id: m.user.id,
        name: m.user.fullName,
        email: m.user.email,
        status: m.user.status,
      },
    }));

    return {
      ...(groupData as Group),
      members,
    } as unknown as GroupWithMembers;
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
      this.prisma.group.findMany({
        where,
        skip,
        take: perPage,
        orderBy: { createdAt: 'desc' },
        include: {
          memberships: {
            include: {
              user: {
                select: {
                  id: true,
                  fullName: true,
                  email: true,
                  status: true,
                },
              },
            },
          },
        },
      }),
      this.prisma.group.count({ where }),
    ]);

    const formattedItems = (items as any[]).map((group) => ({
      ...group,
      members: (group.memberships || []).map((m: any) => ({
        userId: m.userId,
        role: m.role,
        createdAt: m.createdAt,
        user: {
          id: m.user.id,
          name: m.user.fullName,
          email: m.user.email,
          status: m.user.status,
        },
      })),
    }));

    return {
      items: formattedItems,
      total,
      page,
      perPage,
    };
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
  ): Promise<boolean> {
    const membership = await this.prisma.groupMembership.findUnique({
      where: { groupId_userId: { groupId, userId } },
    });

    if (!membership) {
      return false;
    }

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

    return true;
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
  select: {
    userId: true,
    role: true,
    createdAt: true,
    user: {
      select: {
        id: true,
        fullName: true,
        email: true,
        status: true,
      },
    },
  },
});

    return memberships.map((m) => ({
      userId: m.userId,
      role: m.role,
      createdAt: m.createdAt,
      user: {
        id: m.user.id,
        name: m.user.fullName,
        email: m.user.email,
        status: m.user.status,
      },
    }));
  }
}
