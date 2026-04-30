import { Request, Response } from 'express';
import * as authService from '../services/auth.service';
import { success, error as respondError } from '../utils/response';

/**
 * Controlador de autenticación
 *
 * Maneja los endpoints de login, registro y otras operaciones de auth.
 */

export const login = async (req: Request, res: Response): Promise<Response> => {
  try {
    const { email, password } = req.body;

    if (!email || !password) {
      return respondError(res, new Error('El correo electrónico y la contraseña son obligatorios.'));
    }

    const result = await authService.login({ email, password });
    return success(res, result, 'Login exitoso');
  } catch (err) {
    return respondError(res, err as Error);
  }
};