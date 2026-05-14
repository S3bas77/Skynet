import { afterEach, beforeEach, describe, expect, it, jest } from '@jest/globals';

const prismaMock = {
  user: {
    findMany: jest.fn(),
    updateMany: jest.fn(),
  },
};

jest.mock('../../src/config/database', () => ({
  __esModule: true,
  default: prismaMock,
}));

import {
  DEACTIVATED_THRESHOLD_DAYS,
  INACTIVE_THRESHOLD_DAYS,
  calculateDaysSince,
  evaluateDeactivatedUsers,
  evaluateInactiveActiveUsers,
  evaluateUserInactivity,
} from '../../src/services/inactivity.service';

describe('inactivity.service (unit)', () => {
  const findManyMock = prismaMock.user.findMany as any;
  const updateManyMock = prismaMock.user.updateMany as any;

  beforeEach(() => {
    jest.clearAllMocks();
    jest.useFakeTimers().setSystemTime(new Date('2026-05-14T12:00:00.000Z'));
  });

  afterEach(() => {
    jest.useRealTimers();
  });

  describe('calculateDaysSince', () => {
    it('calcula correctamente los días entre dos fechas', () => {
      const now = new Date('2026-05-14T00:00:00.000Z');
      const pastDate = new Date('2026-05-10T00:00:00.000Z');

      expect(calculateDaysSince(pastDate, now)).toBe(4);
    });

    it('retorna 0 si las fechas son iguales', () => {
      const now = new Date('2026-05-14T00:00:00.000Z');

      expect(calculateDaysSince(now, now)).toBe(0);
    });

    it('retorna Infinity si la fecha es null o undefined', () => {
      const now = new Date('2026-05-14T00:00:00.000Z');

      expect(calculateDaysSince(null as unknown as Date, now)).toBe(Infinity);
      expect(calculateDaysSince(undefined as unknown as Date, now)).toBe(Infinity);
    });
  });

  describe('evaluateInactiveActiveUsers', () => {
    it('deactiva usuarios exactamente en el umbral de 90 días', async () => {
      findManyMock.mockResolvedValue([{ id: 'user-1' }]);
      updateManyMock.mockResolvedValue({ count: 1 });

      const result = await evaluateInactiveActiveUsers();

      expect(result.totalUsersEvaluated).toBe(1);
      expect(result.usersDeactivated).toBe(1);
      expect(findManyMock).toHaveBeenCalledWith({
        where: {
          status: 'active',
          deletedAt: null,
          OR: [
            {
              lastActivityAt: {
                lte: new Date('2026-02-13T12:00:00.000Z'),
              },
            },
            {
              lastActivityAt: null,
              createdAt: {
                lte: new Date('2026-02-13T12:00:00.000Z'),
              },
            },
          ],
        },
        select: {
          id: true,
        },
      });
      expect(updateManyMock).toHaveBeenCalledWith({
        where: {
          id: 'user-1',
          status: 'active',
          deletedAt: null,
          OR: [
            {
              lastActivityAt: {
                lte: new Date('2026-02-13T12:00:00.000Z'),
              },
            },
            {
              lastActivityAt: null,
              createdAt: {
                lte: new Date('2026-02-13T12:00:00.000Z'),
              },
            },
          ],
        },
        data: {
          status: 'deactivated',
          deactivatedAt: new Date('2026-05-14T12:00:00.000Z'),
        },
      });
    });

    it('no cuenta usuarios si updateMany no actualiza por cambio concurrente', async () => {
      findManyMock.mockResolvedValue([{ id: 'user-1' }]);
      updateManyMock.mockResolvedValue({ count: 0 });

      const result = await evaluateInactiveActiveUsers();

      expect(result.totalUsersEvaluated).toBe(1);
      expect(result.usersDeactivated).toBe(0);
      expect(result.errors).toEqual([]);
    });

    it('maneja errores individuales sin fallar toda la evaluación', async () => {
      findManyMock.mockResolvedValue([{ id: 'user-1' }, { id: 'user-2' }]);
      updateManyMock
        .mockRejectedValueOnce(new Error('Database error'))
        .mockResolvedValueOnce({ count: 1 });

      const result = await evaluateInactiveActiveUsers();

      expect(result.totalUsersEvaluated).toBe(2);
      expect(result.usersDeactivated).toBe(1);
      expect(result.errors).toHaveLength(1);
      expect(result.errors?.[0]).toMatchObject({
        userId: 'user-1',
        error: 'Database error',
      });
    });
  });

  describe('evaluateDeactivatedUsers', () => {
    it('mueve usuarios exactamente en el umbral de 180 días a pending_deletion', async () => {
      findManyMock.mockResolvedValue([{ id: 'user-9' }]);
      updateManyMock.mockResolvedValue({ count: 1 });

      const result = await evaluateDeactivatedUsers();

      expect(result.totalUsersEvaluated).toBe(1);
      expect(result.usersPendingDeletion).toBe(1);
      expect(findManyMock).toHaveBeenCalledWith({
        where: {
          status: 'deactivated',
          deletedAt: null,
          deactivatedAt: {
            lte: new Date('2025-11-15T12:00:00.000Z'),
          },
        },
        select: {
          id: true,
        },
      });
      expect(updateManyMock).toHaveBeenCalledWith({
        where: {
          id: 'user-9',
          status: 'deactivated',
          deletedAt: null,
          deactivatedAt: {
            lte: new Date('2025-11-15T12:00:00.000Z'),
          },
        },
        data: {
          status: 'pending_deletion',
        },
      });
    });
  });

  describe('evaluateUserInactivity', () => {
    it('ejecuta ambas evaluaciones y retorna resultados combinados', async () => {
      findManyMock
        .mockResolvedValueOnce([{ id: 'active-user' }])
        .mockResolvedValueOnce([{ id: 'deactivated-user' }]);
      updateManyMock
        .mockResolvedValueOnce({ count: 1 })
        .mockResolvedValueOnce({ count: 1 });

      const result = await evaluateUserInactivity();

      expect(result.activeToDeactivated.usersDeactivated).toBe(1);
      expect(result.deactivatedToPendingDeletion.usersPendingDeletion).toBe(1);
    });
  });

  describe('constantes de inactividad', () => {
    it('mantiene las constantes de negocio esperadas', () => {
      expect(INACTIVE_THRESHOLD_DAYS).toBe(90);
      expect(DEACTIVATED_THRESHOLD_DAYS).toBe(180);
    });
  });
});
