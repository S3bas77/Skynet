import { Request, Response } from 'express';
import { registerUser, ServiceError } from '../services/userService';

export async function register(req: Request, res: Response): Promise<void> {
  try {
    const result = await registerUser(req.body || {});

    res.status(201).json({
      success: true,
      data: {
        ...result.user,
        token: result.token,
      },
      message: 'Usuario registrado correctamente',
    });
  } catch (error) {
    if (error instanceof ServiceError) {
      res.status(error.statusCode).json({
        success: false,
        error: {
          message: error.message,
        },
      });
      return;
    }

    res.status(500).json({
      success: false,
      error: {
        message: 'Error interno del servidor',
      },
    });
  }
}
