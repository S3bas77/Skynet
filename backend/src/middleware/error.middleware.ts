import { Request, Response } from 'express';
import { sendError } from '../utils/response';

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

  if (error instanceof Error) {
    return sendError(res, error);
  }

  return sendError(res, message, status);
};