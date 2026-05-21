import type { PrismaClient } from '@prisma/client';
import { HttpStatusCode } from '../utils/response';

export type ValidatorError = {
  status: number;
  code?: string;
  message: string;
  details?: unknown;
};

export type ValidationResult = { isValid: true } | { isValid: false; error: ValidatorError };

class ValidationException extends Error {
  public status: number;
  public code?: string;
  public details?: unknown;

  constructor(err: ValidatorError) {
    super(err.message);
    this.name = 'ValidationException';
    this.status = err.status;
    this.code = err.code;
    this.details = err.details;
  }
}

const minName = 3;
const maxName = 100; // alineado con schema.prisma @db.VarChar(100)
const maxDescription = 500; // alineado con schema.prisma @db.VarChar(500)

const makeError = (status: number, message: string, code?: string, details?: unknown): ValidatorError => ({
  status,
  code,
  message,
  details,
});

/**
 * Valida creación de grupo.
 * - `name`: requerido, string no vacío, max 255
 * - `description`: opcional, string, max 1000
 * - nombre único (case-insensitive)
 *
 * Lanza `ValidationException` o retorna `ValidationResult` dependiendo del flujo.
 * Uso desde controllers: llamar y capturar la excepción para responder apropiadamente.
 */
export async function validateGroupCreation(
  prisma: PrismaClient,
  payload: { name?: unknown; description?: unknown },
): Promise<ValidationResult> {
  const name = payload?.name;
  const description = payload?.description;

  if (typeof name !== 'string' || name.trim().length === 0) {
    throw new ValidationException(makeError(HttpStatusCode.BAD_REQUEST, 'El nombre del grupo es obligatorio y debe ser una cadena no vacía.'));
  }

  const trimmed = name.trim();
  if (trimmed.length < minName || trimmed.length > maxName) {
    throw new ValidationException(makeError(HttpStatusCode.BAD_REQUEST, `El nombre del grupo debe tener entre ${minName} y ${maxName} caracteres.`));
  }

  if (description !== undefined && typeof description !== 'string') {
    throw new ValidationException(makeError(HttpStatusCode.BAD_REQUEST, 'La descripción debe ser una cadena cuando se provee.'));
  }

  if (typeof description === 'string' && description.length > maxDescription) {
    throw new ValidationException(makeError(HttpStatusCode.BAD_REQUEST, `La descripción no puede superar ${maxDescription} caracteres.`));
  }

  // Unicidad (case-insensitive)
  const existing = await prisma.group.findFirst({ where: { name: { equals: trimmed, mode: 'insensitive' } } });
  if (existing) {
    throw new ValidationException(makeError(HttpStatusCode.CONFLICT, `Ya existe un grupo con el nombre "${trimmed}".`, 'DUPLICATE_GROUP_NAME'));
  }

  return { isValid: true };
}

export async function validateGroupUpdate(
  prisma: PrismaClient,
  groupId: string,
  payload: { name?: unknown; description?: unknown },
): Promise<ValidationResult> {
  const name = payload?.name;
  const description = payload?.description;

  if (name !== undefined) {
    if (typeof name !== 'string' || name.trim().length === 0) {
      throw new ValidationException(makeError(HttpStatusCode.BAD_REQUEST, 'El nombre del grupo debe ser una cadena no vacía.'));
    }

    const trimmed = name.trim();
    if (trimmed.length < minName || trimmed.length > maxName) {
      throw new ValidationException(makeError(HttpStatusCode.BAD_REQUEST, `El nombre del grupo debe tener entre ${minName} y ${maxName} caracteres.`));
    }

    // Verificar unicidad excluyendo el propio grupo
    const existing = await prisma.group.findFirst({
      where: { name: { equals: trimmed, mode: 'insensitive' }, NOT: { id: groupId } },
    });
    if (existing) {
      throw new ValidationException(makeError(HttpStatusCode.CONFLICT, `Ya existe un grupo con el nombre "${trimmed}".`, 'DUPLICATE_GROUP_NAME'));
    }
  }

  if (description !== undefined && typeof description !== 'string') {
    throw new ValidationException(makeError(HttpStatusCode.BAD_REQUEST, 'La descripción debe ser una cadena cuando se provee.'));
  }

  if (typeof description === 'string' && description.length > maxDescription) {
    throw new ValidationException(makeError(HttpStatusCode.BAD_REQUEST, `La descripción no puede superar ${maxDescription} caracteres.`));
  }

  return { isValid: true };
}

export async function validateGroupDeletion(prisma: PrismaClient, groupId: string): Promise<ValidationResult> {
  const group = await prisma.group.findUnique({ where: { id: groupId } });
  if (!group) {
    throw new ValidationException(makeError(HttpStatusCode.NOT_FOUND, `Grupo con id "${groupId}" no encontrado.`, 'GROUP_NOT_FOUND'));
  }

  const memberCount = await prisma.groupMembership.count({ where: { groupId } });
  if (memberCount > 0) {
    throw new ValidationException(makeError(HttpStatusCode.CONFLICT, `No se puede eliminar el grupo "${group.name}" porque tiene ${memberCount} miembro(s) activo(s).`, 'CANNOT_DELETE_GROUP_WITH_MEMBERS'));
  }

  return { isValid: true };
}

export async function validateAddMember(prisma: PrismaClient, groupId: string, userId: string): Promise<ValidationResult> {
  const group = await prisma.group.findUnique({ where: { id: groupId } });
  if (!group) {
    throw new ValidationException(makeError(HttpStatusCode.NOT_FOUND, `Grupo con id "${groupId}" no encontrado.`, 'GROUP_NOT_FOUND'));
  }

  const user = await prisma.user.findUnique({ where: { id: userId } });
  if (!user) {
    throw new ValidationException(makeError(HttpStatusCode.NOT_FOUND, `Usuario con id "${userId}" no encontrado.`, 'USER_NOT_FOUND'));
  }

  const alreadyMember = await prisma.groupMembership.findUnique({ where: { groupId_userId: { groupId, userId } } });
  if (alreadyMember) {
    throw new ValidationException(makeError(HttpStatusCode.CONFLICT, `El usuario "${userId}" ya es miembro del grupo "${groupId}".`, 'MEMBER_ALREADY_IN_GROUP'));
  }

  // Restricciones para cuentas de grupo
  if ((user as any).isGroupAccount === true) {
    // No permitir pertenecer a múltiples grupos
    const existingMembership = await prisma.groupMembership.findFirst({ where: { userId } });
    if (existingMembership && existingMembership.groupId !== groupId) {
      throw new ValidationException(makeError(HttpStatusCode.UNPROCESSABLE_ENTITY, 'La cuenta grupal ya pertenece a otro grupo y no puede ser asignada a múltiples grupos.', 'GROUP_ACCOUNT_CONFLICT', { currentGroupId: existingMembership.groupId }));
    }
  }

  return { isValid: true };
}

export async function validateRemoveMember(prisma: PrismaClient, groupId: string, userId: string): Promise<ValidationResult> {
  const group = await prisma.group.findUnique({ where: { id: groupId } });
  if (!group) {
    throw new ValidationException(makeError(HttpStatusCode.NOT_FOUND, `Grupo con id "${groupId}" no encontrado.`, 'GROUP_NOT_FOUND'));
  }

  const user = await prisma.user.findUnique({ where: { id: userId } });
  if (!user) {
    throw new ValidationException(makeError(HttpStatusCode.NOT_FOUND, `Usuario con id "${userId}" no encontrado.`, 'USER_NOT_FOUND'));
  }

  const membership = await prisma.groupMembership.findUnique({ where: { groupId_userId: { groupId, userId } } });
  if (!membership) {
    throw new ValidationException(makeError(HttpStatusCode.NOT_FOUND, `El usuario "${userId}" no es miembro del grupo "${groupId}".`, 'MEMBERSHIP_NOT_FOUND'));
  }

  return { isValid: true };
}

export { ValidationException };

/**
 * Ejemplos de uso (desde `GroupController`):
 *
 * import { validateGroupCreation } from '../validators/group.validator';
 *
 * try {
 *   await validateGroupCreation(prisma, req.body);
 * } catch (err) {
 *   return respondError(res, err as Error);
 * }
 */
