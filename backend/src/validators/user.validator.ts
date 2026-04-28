/**
 * Reusable validators for User API inputs.
 *
 * This module is intentionally DB-free: any check that requires the database
 * (for example uniqueness checks) must be performed by the service layer
 * where an `executor`/transaction is available (see comments below).
 *
 * Usage examples (in a route/controller):
 *
 * import { validateCreateUser } from '../validators/user.validator';
 *
 * app.post('/users', (req, res) => {
 *   validateCreateUser(req.body);
 *   // At this point input shape/format is validated — call service which
 *   // will perform transactional uniqueness checks, e.g.:
 *   // await userService.createUser(req.body, { executor });
 * });
 */

type Paging = { page?: unknown; limit?: unknown };

export type ServiceErrorPayload = {
  status: number;
  code: string;
  messageKey: string;
  message?: string;
};

export class ServiceError extends Error {
  public status: number;
  public code: string;
  public messageKey: string;

  constructor({ status, code, messageKey, message }: ServiceErrorPayload) {
    super(message || messageKey);
    this.status = status;
    this.code = code;
    this.messageKey = messageKey;
    Object.setPrototypeOf(this, ServiceError.prototype);
  }
}

function fail(payload: ServiceErrorPayload): never {
  throw new ServiceError(payload);
}

const EMAIL_RE = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
const USERNAME_RE = /^[a-zA-Z0-9_.-]{3,30}$/;
const UUID_RE =
  /^[0-9a-fA-F]{8}-[0-9a-fA-F]{4}-[1-5][0-9a-fA-F]{3}-[89abAB][0-9a-fA-F]{3}-[0-9a-fA-F]{12}$/;

const DEFAULT_MIN_PASSWORD = 8;
const MAX_PAGE_LIMIT = 100;

const ALLOWED_ROLES = ['admin', 'teacher', 'user', 'student'];

/** Validate presence and format of a user id (UUID v4 expected). */
export function validateUserId(id: unknown): void {
  if (!id || typeof id !== 'string') {
    fail({ status: 400, code: 'INVALID_ID', messageKey: 'user.invalid_id' });
  }
  if (!UUID_RE.test(id)) {
    fail({ status: 400, code: 'INVALID_ID_FORMAT', messageKey: 'user.invalid_id_format' });
  }
}

/** Validate paging params. Does not access DB. */
export function validatePaging(paging: Paging | undefined): void {
  if (!paging) return;

  const { page, limit } = paging as Paging;

  if (page !== undefined) {
    const p = Number(page);
    if (!Number.isInteger(p) || p < 1) {
      fail({ status: 400, code: 'INVALID_PAGING', messageKey: 'paging.invalid_page' });
    }
  }

  if (limit !== undefined) {
    const l = Number(limit);
    if (!Number.isInteger(l) || l < 1 || l > MAX_PAGE_LIMIT) {
      fail({ status: 400, code: 'INVALID_PAGING', messageKey: 'paging.invalid_limit' });
    }
  }
}

/** Validate create user input. Throws ServiceError on invalid input.
 * Note: Uniqueness must be checked by the service using `assertDuplicateUniqueness`.
 */
export function validateCreateUser(input: any): void {
  if (!input || typeof input !== 'object') {
    fail({ status: 400, code: 'INVALID_PAYLOAD', messageKey: 'user.invalid_payload' });
  }

  const { username, email, password, role, fullName, isGroupAccount } = input;

  if (!username || typeof username !== 'string') {
    fail({ status: 400, code: 'USERNAME_REQUIRED', messageKey: 'user.username_required' });
  }
  if (!USERNAME_RE.test(username)) {
    fail({ status: 400, code: 'INVALID_USERNAME', messageKey: 'user.invalid_username' });
  }

  if (!email || typeof email !== 'string') {
    fail({ status: 400, code: 'EMAIL_REQUIRED', messageKey: 'user.email_required' });
  }
  if (!EMAIL_RE.test(email)) {
    fail({ status: 400, code: 'INVALID_EMAIL', messageKey: 'user.invalid_email' });
  }

  if (!password || typeof password !== 'string') {
    fail({ status: 400, code: 'PASSWORD_REQUIRED', messageKey: 'user.password_required' });
  }
  if (password.length < DEFAULT_MIN_PASSWORD) {
    fail({ status: 400, code: 'WEAK_PASSWORD', messageKey: 'user.password_too_short' });
  }

  if (role !== undefined) {
    if (typeof role !== 'string' || !ALLOWED_ROLES.includes(role)) {
      fail({ status: 400, code: 'INVALID_ROLE', messageKey: 'user.invalid_role' });
    }
  }

  if (fullName !== undefined && typeof fullName !== 'string') {
    fail({ status: 400, code: 'INVALID_FULLNAME', messageKey: 'user.invalid_fullname' });
  }

  if (isGroupAccount !== undefined && typeof isGroupAccount !== 'boolean') {
    fail({ status: 400, code: 'INVALID_GROUP_FLAG', messageKey: 'user.invalid_group_flag' });
  }

  // NOTE: uniqueness (username/email) must be asserted in the service layer
  // where transactional DB access (`executor`) is available. The service should
  // call the shared helper `assertDuplicateUniqueness(executor, {...})`.
}

/**
 * Validate update input. `actorRole` is optional — if provided, enforce role-related
 * restrictions (for example, a `teacher` cannot assign `admin`).
 */
export function validateUpdateUser(input: any, actorRole?: string): void {
  if (!input || typeof input !== 'object') {
    fail({ status: 400, code: 'INVALID_PAYLOAD', messageKey: 'user.invalid_payload' });
  }

  const allowed = new Set(['username', 'email', 'password', 'role', 'fullName', 'isGroupAccount']);

  for (const key of Object.keys(input)) {
    if (!allowed.has(key)) {
      fail({ status: 400, code: 'INVALID_UPDATE_FIELD', messageKey: 'user.invalid_update_field' });
    }
  }

  if (input.username !== undefined) {
    if (typeof input.username !== 'string' || !USERNAME_RE.test(input.username)) {
      fail({ status: 400, code: 'INVALID_USERNAME', messageKey: 'user.invalid_username' });
    }
  }

  if (input.email !== undefined) {
    if (typeof input.email !== 'string' || !EMAIL_RE.test(input.email)) {
      fail({ status: 400, code: 'INVALID_EMAIL', messageKey: 'user.invalid_email' });
    }
  }

  if (input.password !== undefined) {
    if (typeof input.password !== 'string' || input.password.length < DEFAULT_MIN_PASSWORD) {
      fail({ status: 400, code: 'WEAK_PASSWORD', messageKey: 'user.password_too_short' });
    }
  }

  if (input.role !== undefined) {
    if (typeof input.role !== 'string' || !ALLOWED_ROLES.includes(input.role)) {
      fail({ status: 400, code: 'INVALID_ROLE', messageKey: 'user.invalid_role' });
    }

    // Enforce role change restrictions for certain actor roles
    if (actorRole === 'teacher' && input.role === 'admin') {
      fail({
        status: 403,
        code: 'ROLE_ASSIGN_FORBIDDEN',
        messageKey: 'user.role_assign_forbidden',
      });
    }
  }

  if (input.fullName !== undefined && typeof input.fullName !== 'string') {
    fail({ status: 400, code: 'INVALID_FULLNAME', messageKey: 'user.invalid_fullname' });
  }

  if (input.isGroupAccount !== undefined && typeof input.isGroupAccount !== 'boolean') {
    fail({ status: 400, code: 'INVALID_GROUP_FLAG', messageKey: 'user.invalid_group_flag' });
  }

  // Note: If the caller wants uniqueness guarantees, the service must perform
  // a transactional check with `assertDuplicateUniqueness`. Validators only
  // enforce shape and format.
}

/**
 * Validate state transition helpers for `block`/`unblock`/`reactivate` actions.
 * currentStatus is expected to be a string like 'active', 'blocked', 'inactive'.
 */
export function validateStateTransition(
  currentStatus: string,
  action: 'block' | 'unblock' | 'reactivate'
): void {
  if (typeof currentStatus !== 'string') {
    fail({ status: 400, code: 'INVALID_STATUS', messageKey: 'user.invalid_status' });
  }

  const status = currentStatus.toLowerCase();

  if (action === 'block') {
    if (status !== 'active') {
      fail({ status: 400, code: 'CANNOT_BLOCK', messageKey: 'user.cannot_block' });
    }
    return;
  }

  if (action === 'unblock') {
    if (status !== 'blocked') {
      fail({ status: 400, code: 'CANNOT_UNBLOCK', messageKey: 'user.cannot_unblock' });
    }
    return;
  }

  if (action === 'reactivate') {
    if (status === 'active') {
      fail({ status: 400, code: 'ALREADY_ACTIVE', messageKey: 'user.already_active' });
    }
    return;
  }
}

// Export some helpers for tests or other modules that may prefer to use them
export const _internals = {
  EMAIL_RE,
  USERNAME_RE,
  DEFAULT_MIN_PASSWORD,
  ALLOWED_ROLES,
};
