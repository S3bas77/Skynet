/**
 * Shared status constants for backend services, validators, and API responses.
 * Keep these values synchronized with Prisma enum `Status` in `backend/prisma/schema.prisma`
 * and the frontend equivalents in `frontend/src/constants/` whenever they change.
 */
export const STATUS_VALUES = ['active', 'blocked', 'deactivated', 'pending_deletion'] as const;

export type StatusValue = (typeof STATUS_VALUES)[number];

export const STATUS_SET: ReadonlySet<string> = new Set<string>(STATUS_VALUES);

export const isStatusValue = (value: string): value is StatusValue => STATUS_SET.has(value);

// Example: use StatusValue in a DTO
// type UpdateUserStatusDTO = { userId: string; status: StatusValue };
//
// Example: validate untrusted input against STATUS_SET
// const rawStatus = String(req.body.status ?? '');
// if (!STATUS_SET.has(rawStatus)) {
//   throw new Error('Invalid status');
// }
// const status: StatusValue = rawStatus;
