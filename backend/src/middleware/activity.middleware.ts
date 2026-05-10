import { Request, Response, NextFunction } from 'express';
import prisma from '../config/database';

/**
 * Middleware to update the last activity of the authenticated user.
 * Runs asynchronously without blocking the request.
 */
export const updateActivity = async (req: Request, res: Response, next: NextFunction): Promise<void> => {
  // Check if user is authenticated
  if (!req.user) {
    return next();
  }

  // Exclude sensitive auth routes
  const excludedPaths = ['/api/auth/login', '/api/auth/logout'];
  if (excludedPaths.includes(req.path)) {
    return next();
  }

  // Check for password reset route
  if (req.path.startsWith('/api/user/') && req.path.endsWith('/reset-password')) {
    return next();
  }

  const userId = (req.user as any).id; // Assuming req.user has id

  // Update asynchronously without awaiting
  prisma.user
    .update({
      where: { id: userId },
      data: { lastActivityAt: new Date() },
    })
    .catch((error) => {
      // Log error but do not fail the request
      console.error('Failed to update user activity:', error);
    });

  next();
};