import { Request, Response, NextFunction } from 'express';

/**
 * Middleware base para el manejo de errores global del backend.
 */
export const errorMiddleware = (
  error: any,
  req: Request,
  res: Response,
  next: NextFunction
) => {
  const status = error.status || 500;
  const message = error.message || 'Internal Server Error';

  console.error(`[Error] ${status} - ${message}`);

  res.status(status).json({
    success: false,
    status,
    message,
    // En desarrollo puedes incluir el stack, pero por ahora lo dejamos simple
  });
};