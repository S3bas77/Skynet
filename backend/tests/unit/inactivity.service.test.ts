import { beforeEach, describe, expect, it, vi } from 'vitest';
import {
  calculateDaysSince,
  evaluateInactiveActiveUsers,
  evaluateDeactivatedUsers,
  evaluateUserInactivity,
  INACTIVE_THRESHOLD_DAYS,
  DEACTIVATED_THRESHOLD_DAYS,
} from '../../src/services/inactivity.service';

const { findManyMock: findManyMockActive, updateMock: updateMockActive } = vi.hoisted(() => ({
  findManyMock: vi.fn(),
  updateMock: vi.fn(),
}));

const { findManyMock: findManyMockDeactivated, updateMock: updateMockDeactivated } = vi.hoisted(
  () => ({
    findManyMock: vi.fn(),
    updateMock: vi.fn(),
  })
);

vi.mock('../../src/config/database', () => {
  let activeUserFindManyCount = 0;
  let deactivatedUserFindManyCount = 0;

  return {
    default: {
      user: {
        findMany: vi.fn(async () => {
          // Alterna entre los dos mocks
          if (activeUserFindManyCount === deactivatedUserFindManyCount) {
            activeUserFindManyCount++;
            return findManyMockActive();
          } else {
            deactivatedUserFindManyCount++;
            return findManyMockDeactivated();
          }
        }),
        update: vi.fn(async ({ where, data }) => {
          if (data.status === 'deactivated') {
            return updateMockActive({ where, data });
          } else if (data.status === 'pending_deletion') {
            return updateMockDeactivated({ where, data });
          }
        }),
      },
    },
  };
});

describe('Inactivity Service Unit Tests', () => {
  beforeEach(() => {
    vi.clearAllMocks();
  });

  describe('calculateDaysSince', () => {
    it('calcula correctamente los días entre dos fechas', () => {
      const now = new Date('2026-05-14');
      const pastDate = new Date('2026-05-10');

      const days = calculateDaysSince(pastDate, now);

      expect(days).toBe(4);
    });

    it('retorna 0 si las fechas son iguales', () => {
      const now = new Date('2026-05-14');
      const days = calculateDaysSince(now, now);

      expect(days).toBe(0);
    });

    it('calcula correctamente 90 días', () => {
      const now = new Date('2026-05-14');
      const pastDate = new Date('2026-02-14');

      const days = calculateDaysSince(pastDate, now);

      expect(days).toBe(90);
    });

    it('calcula correctamente 180 días', () => {
      const now = new Date('2026-05-14');
      const pastDate = new Date('2025-11-15');

      const days = calculateDaysSince(pastDate, now);

      expect(days).toBe(181);
    });

    it('retorna Infinity si la fecha es null o undefined', () => {
      const now = new Date('2026-05-14');

      // @ts-ignore para propósitos de test
      const days = calculateDaysSince(null, now);

      expect(days).toBe(Infinity);
    });

    it('retorna Infinity si la fecha es undefined', () => {
      const now = new Date('2026-05-14');

      // @ts-ignore para propósitos de test
      const days = calculateDaysSince(undefined, now);

      expect(days).toBe(Infinity);
    });
  });

  describe('evaluateInactiveActiveUsers', () => {
    it('devuelve 0 usuarios deactivados si no hay usuarios inactivos', async () => {
      findManyMockActive.mockResolvedValue([]);

      const result = await evaluateInactiveActiveUsers();

      expect(result.usersDeactivated).toBe(0);
      expect(result.totalUsersEvaluated).toBe(0);
    });

    it('devuelve el conteo correcto de usuarios evaluados y deactivados', async () => {
      const mockUsers = [
        {
          id: 'user-1',
          username: 'usuario1',
          lastActivityAt: new Date('2025-10-14'),
          createdAt: new Date('2025-10-14'),
        },
        {
          id: 'user-2',
          username: 'usuario2',
          lastActivityAt: new Date('2025-10-15'),
          createdAt: new Date('2025-10-15'),
        },
      ];

      findManyMockActive.mockResolvedValue(mockUsers);
      updateMockActive.mockImplementation(async ({ where, data }) => ({
        id: where.id,
        status: data.status,
        deactivatedAt: data.deactivatedAt,
      }));

      const result = await evaluateInactiveActiveUsers();

      expect(result.totalUsersEvaluated).toBe(2);
      expect(result.usersDeactivated).toBe(2);
      expect(result.errors).toHaveLength(0);
    });

    it('maneja errores individuales sin fallar toda la evaluación', async () => {
      const mockUsers = [
        {
          id: 'user-1',
          username: 'usuario1',
          lastActivityAt: new Date('2025-10-14'),
          createdAt: new Date('2025-10-14'),
        },
      ];

      findManyMockActive.mockResolvedValue(mockUsers);
      updateMockActive.mockRejectedValueOnce(new Error('Database error'));

      const result = await evaluateInactiveActiveUsers();

      expect(result.totalUsersEvaluated).toBe(1);
      expect(result.usersDeactivated).toBe(0);
      expect(result.errors).toHaveLength(1);
      expect(result.errors?.[0].error).toContain('Database error');
    });
  });

  describe('evaluateDeactivatedUsers', () => {
    it('devuelve 0 usuarios pendiente_eliminar si no hay usuarios deactivados por 180+ días', async () => {
      findManyMockDeactivated.mockResolvedValue([]);

      const result = await evaluateDeactivatedUsers();

      expect(result.usersPendingDeletion).toBe(0);
      expect(result.totalUsersEvaluated).toBe(0);
    });

    it('devuelve el conteo correcto de usuarios evaluados y cambiados a pending_deletion', async () => {
      const mockUsers = [
        {
          id: 'user-1',
          username: 'usuario1',
          deactivatedAt: new Date('2025-11-14'),
        },
      ];

      findManyMockDeactivated.mockResolvedValue(mockUsers);
      updateMockDeactivated.mockImplementation(async ({ where, data }) => ({
        id: where.id,
        status: data.status,
      }));

      const result = await evaluateDeactivatedUsers();

      expect(result.totalUsersEvaluated).toBe(1);
      expect(result.usersPendingDeletion).toBe(1);
      expect(result.errors).toHaveLength(0);
    });
  });

  describe('evaluateUserInactivity', () => {
    it('ejecuta ambas evaluaciones y retorna resultados combinados', async () => {
      findManyMockActive.mockResolvedValue([
        {
          id: 'user-1',
          username: 'usuario1',
          lastActivityAt: new Date('2025-10-14'),
          createdAt: new Date('2025-10-14'),
        },
      ]);

      findManyMockDeactivated.mockResolvedValue([
        {
          id: 'user-2',
          username: 'usuario2',
          deactivatedAt: new Date('2025-11-14'),
        },
      ]);

      updateMockActive.mockImplementation(async ({ where, data }) => ({
        id: where.id,
        status: data.status,
      }));

      updateMockDeactivated.mockImplementation(async ({ where, data }) => ({
        id: where.id,
        status: data.status,
      }));

      const result = await evaluateUserInactivity();

      expect(result.activeToDeactivated.usersDeactivated).toBe(1);
      expect(result.deactivatedToPendingDeletion.usersPendingDeletion).toBe(1);
    });
  });

  describe('constantes de inactividad', () => {
    it('INACTIVE_THRESHOLD_DAYS es 90', () => {
      expect(INACTIVE_THRESHOLD_DAYS).toBe(90);
    });

    it('DEACTIVATED_THRESHOLD_DAYS es 180', () => {
      expect(DEACTIVATED_THRESHOLD_DAYS).toBe(180);
    });
  });
});
