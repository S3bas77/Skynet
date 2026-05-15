import { Request, Response } from 'express';
import * as authService from '../services/auth.service';
import { success, error as respondError } from '../utils/response';
import prisma from '../config/database';
import { ActionType } from '@prisma/client';
import { verifyToken } from '../utils/jwt';
/**
 * Controlador de autenticación
 *
 * Maneja los endpoints de login, registro y otras operaciones de auth.
 */

export const login = async (req: Request, res: Response): Promise<Response> => {
  try {
    const { email, password } = req.body;

    if (!email || !password) {
      return respondError(res, 'El correo electrónico y la contraseña son obligatorios.', 400);
    }

    const result = await authService.login({ email, password });

    const response = {
      token: result.token,
      user: result.user,
      expiresIn: 28800,
    };

    return success(res, response, 'Inicio de sesión exitoso', 200);
  } catch (err) {
    console.error('LOGIN ERROR:', err);
    return respondError(res, err as Error);
  }
};

export const logout = async (req: Request, res: Response): Promise<Response> => {
  const authHeader = req.headers.authorization;

  if (!authHeader || !authHeader.startsWith('Bearer ')) {
    return respondError(res, 'UNAUTHORIZED', 401);
  }

  const token = authHeader.substring(7);
  let decodedToken;

  try {
    decodedToken = verifyToken(token);
  } catch {
    return respondError(res, 'UNAUTHORIZED', 401);
  }

  try {
    await prisma.auditLog.create({
      data: {
        actorUserId: decodedToken.userId,
        targetType: 'auth',
        targetId: decodedToken.userId,
        actionType: ActionType.LOGOUT,
        detailsJson: { event: 'user_logout' },
      },
    });
  } catch {
    // Logout remains successful even if audit persistence fails.
  }

  return success(res, undefined, 'Sesión cerrada exitosamente', 200);
};
