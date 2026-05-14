/**
 * Servicio de detección de inactividad de usuarios
 *
 * Responsabilidades:
 * - Evaluar usuarios con estado 'active' y cambiar a 'deactivated' si tienen 90+ días sin actividad
 * - Evaluar usuarios con estado 'deactivated' y cambiar a 'pending_deletion' si tienen 180+ días adicionales
 * - Establecer deactivated_at al cambiar a 'deactivated'
 * - No modificar last_activity_at (ese campo lo maneja activity.middleware.ts)
 * - Usar fechas consistentes con America/La_Paz timezone
 * - Ser seguro para ejecutar múltiples veces sin generar transiciones inválidas
 */

import prisma from '../config/database';

// Constantes de inactividad (en días)
const INACTIVE_THRESHOLD_DAYS = 90; // Días para pasar de active a deactivated
const DEACTIVATED_THRESHOLD_DAYS = 180; // Días adicionales para pasar de deactivated a pending_deletion

const DAY_IN_MS = 24 * 60 * 60 * 1000;

const createEmptyResult = (): InactivityEvaluationResult => ({
  totalUsersEvaluated: 0,
  usersDeactivated: 0,
  usersPendingDeletion: 0,
  errors: [],
});

/**
 * Calcula la diferencia en días entre dos fechas en la zona horaria America/La_Paz
 *
 * @param fromDate Fecha inicial
 * @param toDate Fecha final (por defecto, ahora)
 * @returns Número de días completos transcurridos
 */
export const calculateDaysSince = (fromDate: Date, toDate: Date = new Date()): number => {
  if (!fromDate) {
    return Infinity; // Si no hay fecha, considerar como infinitamente inactivo
  }

  const diffMs = toDate.getTime() - fromDate.getTime();
  const diffDays = Math.floor(diffMs / DAY_IN_MS);

  return diffDays;
};

/**
 * Tipo de resultado para cada evaluación
 */
export interface InactivityEvaluationResult {
  totalUsersEvaluated: number;
  usersDeactivated: number;
  usersPendingDeletion: number;
  errors?: Array<{
    userId: string;
    error: string;
  }>;
}

/**
 * Evalúa usuarios con estado 'active' que han sido inactivos por 90+ días
 * y cambia su estado a 'deactivated', estableciendo deactivated_at
 *
 * @returns Resultado de la evaluación
 */
export const evaluateInactiveActiveUsers = async (): Promise<InactivityEvaluationResult> => {
  const result = createEmptyResult();

  try {
    const now = new Date();
    const thresholdDate = new Date(now.getTime() - INACTIVE_THRESHOLD_DAYS * DAY_IN_MS);

    // Obtener usuarios activos que han sido inactivos por 90+ días
    // Si last_activity_at es null, considerarlos usando createdAt como fallback
    const inactiveUsers = await prisma.user.findMany({
      where: {
        status: 'active',
        deletedAt: null,
        OR: [
          {
            // last_activity_at menor al threshold
            lastActivityAt: {
              lte: thresholdDate,
            },
          },
          {
            // last_activity_at es null y createdAt es anterior al threshold
            lastActivityAt: null,
            createdAt: {
              lte: thresholdDate,
            },
          },
        ],
      },
      select: {
        id: true,
      },
    });

    result.totalUsersEvaluated = inactiveUsers.length;

    // Cambiar estado a 'deactivated' para cada usuario
    for (const user of inactiveUsers) {
      try {
        const updated = await prisma.user.updateMany({
          where: {
            id: user.id,
            status: 'active',
            deletedAt: null,
            OR: [
              {
                lastActivityAt: {
                  lte: thresholdDate,
                },
              },
              {
                lastActivityAt: null,
                createdAt: {
                  lte: thresholdDate,
                },
              },
            ],
          },
          data: {
            status: 'deactivated',
            deactivatedAt: now,
          },
        });

        if (updated.count > 0) {
          result.usersDeactivated++;
        }
      } catch (error) {
        result.errors?.push({
          userId: user.id,
          error: error instanceof Error ? error.message : 'Error desconocido',
        });
      }
    }
  } catch (error) {
    console.error('Error evaluating inactive active users:', error);
    throw error;
  }

  return result;
};

/**
 * Evalúa usuarios con estado 'deactivated' que han estado inactivos por 180+ días
 * adicionales desde deactivated_at, y cambia su estado a 'pending_deletion'
 *
 * @returns Resultado de la evaluación
 */
export const evaluateDeactivatedUsers = async (): Promise<InactivityEvaluationResult> => {
  const result = createEmptyResult();

  try {
    const now = new Date();
    const thresholdDate = new Date(now.getTime() - DEACTIVATED_THRESHOLD_DAYS * DAY_IN_MS);

    // Obtener usuarios deactivated que han sido deactivados por 180+ días
    const pendingDeletionUsers = await prisma.user.findMany({
      where: {
        status: 'deactivated',
        deletedAt: null,
        deactivatedAt: {
          lte: thresholdDate,
        },
      },
      select: {
        id: true,
      },
    });

    result.totalUsersEvaluated = pendingDeletionUsers.length;

    // Cambiar estado a 'pending_deletion' para cada usuario
    for (const user of pendingDeletionUsers) {
      try {
        const updated = await prisma.user.updateMany({
          where: {
            id: user.id,
            status: 'deactivated',
            deletedAt: null,
            deactivatedAt: {
              lte: thresholdDate,
            },
          },
          data: {
            status: 'pending_deletion',
          },
        });

        if (updated.count > 0) {
          result.usersPendingDeletion++;
        }
      } catch (error) {
        result.errors?.push({
          userId: user.id,
          error: error instanceof Error ? error.message : 'Error desconocido',
        });
      }
    }
  } catch (error) {
    console.error('Error evaluating deactivated users:', error);
    throw error;
  }

  return result;
};

/**
 * Ejecuta ambas evaluaciones de inactividad en secuencia
 * Esta es la función principal que debe llamarse periódicamente (ej: via cron job)
 *
 * @returns Resultado combinado de ambas evaluaciones
 */
export const evaluateUserInactivity = async (): Promise<{
  activeToDeactivated: InactivityEvaluationResult;
  deactivatedToPendingDeletion: InactivityEvaluationResult;
}> => {
  try {
    // Evaluar usuarios activos inactivos
    const activeToDeactivated = await evaluateInactiveActiveUsers();

    // Evaluar usuarios deactivated
    const deactivatedToPendingDeletion = await evaluateDeactivatedUsers();

    return {
      activeToDeactivated,
      deactivatedToPendingDeletion,
    };
  } catch (error) {
    console.error('Error in evaluateUserInactivity:', error);
    throw error;
  }
};

/**
 * Exporta las constantes para uso en pruebas o configuración
 */
export { INACTIVE_THRESHOLD_DAYS, DEACTIVATED_THRESHOLD_DAYS };
