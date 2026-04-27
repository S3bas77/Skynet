/**
 * Shared role constants for backend services, validators, and API responses.
 * Keep these values synchronized with Prisma enum `Role` in `backend/prisma/schema.prisma`
 * and the frontend equivalents in `frontend/src/constants/` whenever they change.
 */
export const ROLE_VALUES = ['admin', 'teacher', 'student'] as const;

export type RoleValue = (typeof ROLE_VALUES)[number];

export const ROLE_SET: ReadonlySet<string> = new Set<string>(ROLE_VALUES);

export const isRoleValue = (value: string): value is RoleValue => ROLE_SET.has(value);

// Example: use RoleValue in a DTO
// type CreateUserDTO = { username: string; role: RoleValue };
//
// Example: validate untrusted input against ROLE_SET
// const rawRole = String(req.body.role ?? '');
// if (!ROLE_SET.has(rawRole)) {
//   throw new Error('Invalid role');
// }
// const role: RoleValue = rawRole;
