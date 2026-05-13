import { Request, Response } from 'express';
import { getDashboardData } from '../services/dashboard.service';
import { success, error as respondError } from '../utils/response';

/**
 * Controlador de dashboard
 *
 * Maneja las solicitudes del endpoint GET /api/dashboard.
 * Delega la lógica de negocio al servicio `dashboard.service`.
 */

export const getDashboard = async (req: Request, res: Response): Promise<Response> => {
  try {
    const dashboardData = await getDashboardData();
    return success(res, dashboardData, 'Datos del dashboard obtenidos correctamente');
  } catch (err) {
    return respondError(res, err as Error);
  }
};
