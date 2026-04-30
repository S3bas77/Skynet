import type { NextFunction, Request, Response } from 'express';
import prisma from '../config/database';
import type { StatusValue } from '../constants/status';
import { error } from '../utils/response';
import { verifyToken } from '../utils/jwt';

const FORBIDDEN_STATUSES = new Set<StatusValue>(['blocked', 'deactivated', 'pending_deletion']);

const PASSWORD_CHANGE_PATH_PATTERNS = [/\/password-change(?:\/|$)/i, /\/change-password(?:\/|$)/i];

const getBearerToken = (authorizationHeader?: string): string | null => {
  if (!authorizationHeader) {
    return null;
  }

  const match = authorizationHeader.match(/^Bearer\s+(.+)$/i);
  return match?.[1] ?? null;
};

const isPasswordChangeRequest = (path: string): boolean =>
  PASSWORD_CHANGE_PATH_PATTERNS.some((pattern) => pattern.test(path));

const getForbiddenStatusMessage = (status: StatusValue): string => {
  switch (status) {
    case 'blocked':
      return 'Usuario bloqueado';
    case 'deactivated':
      return 'Usuario desactivado';
    case 'pending_deletion':
      return 'Usuario pendiente de eliminación';
    default:
      return 'Usuario sin acceso';
  }
};

export const authenticateToken = async (req: Request, res: Response, next: NextFunction): Promise<void> => {
  const token = getBearerToken(req.headers.authorization);

  if (!token) {
    error(res, 'Token no proporcionado', 401);
    return;
  }

  let decoded;

  try {
    decoded = verifyToken(token);
  } catch (_authError) {
    error(res, 'Token inválido o expirado', 401);
    return;
  }

  const currentUser = await prisma.user.findUnique({
    where: { id: decoded.userId },
    select: {
      id: true,
      username: true,
      email: true,
      role: true,
      status: true,
      mustChangePassword: true,
      deletedAt: true,
    },
  });

  if (!currentUser || currentUser.deletedAt) {
    error(res, 'Usuario no autorizado', 401);
    return;
  }

  if (FORBIDDEN_STATUSES.has(currentUser.status)) {
    error(res, getForbiddenStatusMessage(currentUser.status), 401);
    return;
  }

  if (currentUser.mustChangePassword && !isPasswordChangeRequest(req.originalUrl || req.path)) {
    res.status(403).json({
      success: false,
      message: 'Debe cambiar su contraseña antes de continuar',
      mustChangePassword: true,
      redirectTo: '/password-change',
    });
    return;
  }

  req.user = {
    id: currentUser.id,
    userId: currentUser.id,
    username: currentUser.username,
    email: currentUser.email,
    role: currentUser.role,
    status: currentUser.status,
    mustChangePassword: currentUser.mustChangePassword,
    must_change_password: currentUser.mustChangePassword,
  };

  next();
};

export default authenticateToken;
