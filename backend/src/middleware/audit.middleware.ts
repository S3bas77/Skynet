import { Request, Response, NextFunction } from 'express';
import { logAction as recordAction } from '../services/audit.service';

const SENSITIVE_KEYS = new Set([
  'password',
  'passwordhash',
  'token',
  'accesstoken',
  'refreshtoken',
  'authorization',
  'secret',
  'apikey',
]);

const sanitize = (obj: unknown): unknown => {
  if (obj === null || obj === undefined) return obj;
  if (Array.isArray(obj)) return obj.map(sanitize);
  if (obj instanceof Date) return obj.toISOString();
  if (typeof obj !== 'object') return obj;

  const out: Record<string, unknown> = {};
  for (const [k, v] of Object.entries(obj as Record<string, unknown>)) {
    if (SENSITIVE_KEYS.has(k.toLowerCase())) continue;
    const cleaned = sanitize(v);
    if (cleaned !== undefined) out[k] = cleaned;
  }
  return out;
};

/**
 * Middleware de auditoría que registra acciones críticas de forma asíncrona.
 * No bloquea la respuesta al cliente y atrapa errores internos.
 */
export const auditMiddleware = (req: Request, res: Response, next: NextFunction): void => {
  try {
    const start = Date.now();

    res.on('finish', () => {
      try {
        const actorUserId = (req as any).user?.id ?? null;
        const ip = (req.headers['x-forwarded-for'] as string) || req.ip || req.socket.remoteAddress || null;
        const userAgent = req.get('User-Agent') || null;

        const path = (req.originalUrl || req.url || '').split('?')[0];
        let actionType: string | undefined;
        let targetType: string | undefined;
        let targetId: string | undefined;

        // Auth actions
        if (req.method === 'POST' && /\/auth\/login$/.test(path)) {
          actionType = 'LOGIN';
          targetType = 'auth';
          targetId = actorUserId ?? null;
        } else if (req.method === 'DELETE' && /\/auth\/logout$/.test(path)) {
          actionType = 'LOGOUT';
          targetType = 'auth';
          targetId = actorUserId ?? null;
        }

        // User-related actions
        if (/^\/api\/user/.test(path) || /^\/user/.test(path)) {
          targetType = 'user';
          if (req.method === 'POST' && !/\/reset-password$/.test(path)) {
            actionType = actionType || 'CREATE';
            targetId = (res as any).locals?.createdId ?? req.params.id ?? null;
          }

          if (req.method === 'PUT' || (req.method === 'POST' && /\/reset-password$/.test(path))) {
            actionType = actionType || 'UPDATE';
            targetId = (req.params.id as string) ?? null;
          }

          if (req.method === 'DELETE') {
            actionType = actionType || 'DELETE';
            targetId = (req.params.id as string) ?? null;
          }

          // Status changes endpoints
          if (/\/block$/.test(path) || /\/unblock$/.test(path) || /\/reactivate$/.test(path)) {
            actionType = 'UPDATE';
            targetType = 'user';
            targetId = (req.params.id as string) ?? null;
          }
        }

        // Group-related generic detection (if routes exist)
        if (/^\/api\/group/.test(path) || /^\/group/.test(path) || /\/groups?/.test(path)) {
          targetType = targetType || 'group';
          if (req.method === 'POST') actionType = actionType || 'CREATE';
          if (req.method === 'PUT' || req.method === 'PATCH') actionType = actionType || 'UPDATE';
          if (req.method === 'DELETE') actionType = actionType || 'DELETE';
          targetId = (req.params.id as string) ?? null;
        }

        // Role or status change hints from payload
        const body = sanitize(req.body);
        const details: Record<string, unknown> = {
          method: req.method,
          path,
          params: req.params,
          query: req.query,
          body,
          ip,
          userAgent,
          responseStatus: res.statusCode,
          durationMs: Date.now() - start,
        };

        // If role was changed in payload, include it explicitly
        if (req.body && typeof req.body === 'object' && 'role' in req.body) {
          details.roleChange = { newRole: (req.body as any).role };
        }

        if (req.body && typeof req.body === 'object' && 'status' in req.body) {
          details.statusChange = { newStatus: (req.body as any).status };
        }

        if (!actionType) {
          // Nothing to record for this route
          return;
        }

        // Fire and forget to avoid blocking response
        void recordAction({
          actorUserId: actorUserId ?? undefined,
          actionType,
          targetType,
          targetId: targetId ?? undefined,
          details,
        });
      } catch (err) {
        // Never fail the response flow due to auditing errors
        console.error('Audit middleware failed to record action:', err);
      }
    });
  } catch (err) {
    console.error('Audit middleware initialization error:', err);
  }

  next();
};

export default auditMiddleware;
