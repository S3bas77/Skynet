import { Request, Response, NextFunction } from 'express';
import prisma from '../config/database';

const EXCLUDED_PATH_PATTERNS = [
  /\/auth\/login(?:\/|$)/i,
  /\/auth\/logout(?:\/|$)/i,
  /\/reset-password(?:\/|$)/i,
  /\/password-change(?:\/|$)/i,
  /\/change-password(?:\/|$)/i,
];

const isExcludedPath = (path: string): boolean => EXCLUDED_PATH_PATTERNS.some((pattern) => pattern.test(path));

/**
 * Middleware to update the last activity of the authenticated user.
 * Runs asynchronously without blocking the request.
 */
export const updateActivity = async (req: Request, res: Response, next: NextFunction): Promise<void> => {
  if (!req.user) {
    return next();
  }

  const requestPath = req.originalUrl || req.path;
  if (isExcludedPath(requestPath)) {
    return next();
  }

  const userId = req.user.id;

  res.on('finish', () => {
    if (res.statusCode < 200 || res.statusCode >= 300) {
      return;
    }

    prisma.user
      .update({
        where: { id: userId },
        data: { lastActivityAt: new Date() },
      })
      .catch((error) => {
        console.error('Failed to update user activity:', error);
      });
  });

  next();
};
