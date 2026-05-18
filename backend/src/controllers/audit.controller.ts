import { Request, Response } from 'express';
import { getAuditLogs as getAuditLogsService } from '../services/audit.service';
import { success, error as respondError } from '../utils/response';

const isValidISODate = (value: string): boolean => !isNaN(new Date(value).getTime());

const isPositiveInteger = (value: string): boolean =>
  /^\d+$/.test(value) && parseInt(value, 10) > 0;

const isNonNegativeInteger = (value: string): boolean => /^\d+$/.test(value);

export const getAuditLogs = async (req: Request, res: Response): Promise<Response> => {
  try {
    const actorUserId = req.user!.id;
    const actorRole = req.user!.role;

    let userId = req.query.userId as string | undefined;
    const action = req.query.action as string | undefined;
    const entity = req.query.entity as string | undefined;
    const entityType = req.query.entityType as string | undefined;
    const startDate = req.query.startDate as string | undefined;
    const endDate = req.query.endDate as string | undefined;
    const rawLimit = req.query.limit as string | undefined;
    const rawOffset = req.query.offset as string | undefined;

    if (actorRole === 'teacher') {
      // Teachers may only request their own audit logs. If they attempt to
      // filter by another user's id explicitly, reject with 403 Forbidden.
      if (req.query.userId !== undefined && req.query.userId !== actorUserId) {
        return respondError(res, 'FORBIDDEN', 403);
      }
      userId = actorUserId;
    }

    if (startDate !== undefined && !isValidISODate(startDate)) {
      return respondError(res, 'La fecha de inicio no es una fecha ISO válida', 400);
    }
    if (endDate !== undefined && !isValidISODate(endDate)) {
      return respondError(res, 'La fecha de fin no es una fecha ISO válida', 400);
    }

    let limit = 20;
    let offset = 0;

    if (rawLimit !== undefined) {
      if (!isPositiveInteger(rawLimit)) {
        return respondError(res, 'El parámetro "limit" debe ser un número entero positivo', 400);
      }
      limit = parseInt(rawLimit, 10);
    }

    if (rawOffset !== undefined) {
      if (!isNonNegativeInteger(rawOffset)) {
        return respondError(
          res,
          'El parámetro "offset" debe ser un número entero no negativo',
          400
        );
      }
      offset = parseInt(rawOffset, 10);
    }

    const result = await getAuditLogsService({
      userId,
      action,
      entity,
      entityType,
      startDate: startDate ? new Date(startDate) : undefined,
      endDate: endDate ? new Date(endDate) : undefined,
      limit,
      offset,
    });

    return success(res, result);
  } catch (err) {
    console.error('AuditController.getAuditLogs error:', err);
    return respondError(res, 'Error interno del servidor', 500);
  }
};

export default { getAuditLogs };
