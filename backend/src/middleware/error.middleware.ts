import { Request, Response } from 'express';

type AppError = {
  status?: number;
  message?: string;
};

/**
 * Middleware base para el manejo de errores global del backend.
 */
export const errorMiddleware = (
  error: AppError,
  req: Request,
  res: Response
) => {
  const status = error.status || 500;
  const message = error.message || 'Internal Server Error';

  console.error(`[Error] ${status} - ${message}`);

  res.status(status).json({
    success: false,
    status,
    message,
  });
};