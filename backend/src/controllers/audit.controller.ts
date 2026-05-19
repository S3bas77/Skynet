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
    const rawPage = req.query.page as string | undefined;
    const rawLimit = req.query.limit as string | undefined;
    const rawOffset = req.query.offset as string | undefined;

    if (actorRole === 'teacher') {
      userId = actorUserId;
    }

    if (startDate !== undefined && !isValidISODate(startDate)) {
      return respondError(res, 'La fecha de inicio no es una fecha ISO válida', 400);
    }
    if (endDate !== undefined && !isValidISODate(endDate)) {
      return respondError(res, 'La fecha de fin no es una fecha ISO válida', 400);
    }

    let limit = 20;

    if (rawLimit !== undefined) {
      if (!isPositiveInteger(rawLimit)) {
        return respondError(res, 'El parámetro "limit" debe ser un número entero positivo', 400);
      }
      limit = parseInt(rawLimit, 10);
    }

    let offset = 0;

    if (rawPage !== undefined) {
      if (!isPositiveInteger(rawPage)) {
        return respondError(
          res,
          'El parámetro "page" debe ser un número entero positivo',
          400
        );
      }
      offset = (parseInt(rawPage, 10) - 1) * limit;
    } else if (rawOffset !== undefined) {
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
