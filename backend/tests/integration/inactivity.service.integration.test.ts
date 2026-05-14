import { describe, it, expect, beforeEach, afterEach } from 'vitest';
import prisma from '../../src/config/database';
import {
  evaluateInactiveActiveUsers,
  evaluateDeactivatedUsers,
  evaluateUserInactivity,
  calculateDaysSince,
} from '../../src/services/inactivity.service';

describe('Inactivity Service Integration Tests', () => {
  beforeEach(async () => {
    // Limpiar usuarios de prueba antes de cada test
    await prisma.user.deleteMany({
      where: {
        username: {
          startsWith: 'test-inactivity-',
        },
      },
    });
  });

  afterEach(async () => {
    // Limpiar usuarios de prueba después de cada test
    await prisma.user.deleteMany({
      where: {
        username: {
          startsWith: 'test-inactivity-',
        },
      },
    });
  });

  describe('evaluateInactiveActiveUsers', () => {
    it('cambia usuarios activos inactivos por 90+ días a deactivated', async () => {
      const now = new Date();
      const ninetyOneDaysAgo = new Date(now.getTime() - 91 * 24 * 60 * 60 * 1000);

      // Crear un usuario activo con inactividad de 91 días
      const user = await prisma.user.create({
        data: {
          id: 'test-inactivity-user-1',
          username: 'test-inactivity-active-old',
          fullName: 'Test User Active Old',
          email: 'test-inactivity-active-old@test.com',
          role: 'student',
          status: 'active',
          passwordHash: 'test-hash',
          lastActivityAt: ninetyOneDaysAgo,
        },
      });

      expect(user.status).toBe('active');
      expect(user.deactivatedAt).toBeNull();

      // Ejecutar evaluación
      const result = await evaluateInactiveActiveUsers();

      expect(result.usersDeactivated).toBe(1);
      expect(result.totalUsersEvaluated).toBe(1);

      // Verificar que el usuario fue actualizado
      const updatedUser = await prisma.user.findUnique({
        where: { id: user.id },
      });

      expect(updatedUser?.status).toBe('deactivated');
      expect(updatedUser?.deactivatedAt).not.toBeNull();
    });

    it('no cambia usuarios activos con inactividad menor a 90 días', async () => {
      const now = new Date();
      const eightyNineDaysAgo = new Date(now.getTime() - 89 * 24 * 60 * 60 * 1000);

      // Crear un usuario activo con inactividad de 89 días
      const user = await prisma.user.create({
        data: {
          id: 'test-inactivity-user-2',
          username: 'test-inactivity-active-recent',
          fullName: 'Test User Active Recent',
          email: 'test-inactivity-active-recent@test.com',
          role: 'student',
          status: 'active',
          passwordHash: 'test-hash',
          lastActivityAt: eightyNineDaysAgo,
        },
      });

      // Ejecutar evaluación
      const result = await evaluateInactiveActiveUsers();

      expect(result.usersDeactivated).toBe(0);

      // Verificar que el usuario sigue activo
      const unchangedUser = await prisma.user.findUnique({
        where: { id: user.id },
      });

      expect(unchangedUser?.status).toBe('active');
      expect(unchangedUser?.deactivatedAt).toBeNull();
    });

    it('cambia usuarios activos con last_activity_at null a deactivated después de 90+ días desde createdAt', async () => {
      const now = new Date();
      const ninetyOneDaysAgo = new Date(now.getTime() - 91 * 24 * 60 * 60 * 1000);

      // Crear un usuario activo sin lastActivityAt
      const user = await prisma.user.create({
        data: {
          id: 'test-inactivity-user-3',
          username: 'test-inactivity-no-activity',
          fullName: 'Test User No Activity',
          email: 'test-inactivity-no-activity@test.com',
          role: 'student',
          status: 'active',
          passwordHash: 'test-hash',
          createdAt: ninetyOneDaysAgo,
          lastActivityAt: null,
        },
      });

      expect(user.lastActivityAt).toBeNull();

      // Ejecutar evaluación
      const result = await evaluateInactiveActiveUsers();

      expect(result.usersDeactivated).toBe(1);

      // Verificar que el usuario fue actualizado
      const updatedUser = await prisma.user.findUnique({
        where: { id: user.id },
      });

      expect(updatedUser?.status).toBe('deactivated');
      expect(updatedUser?.deactivatedAt).not.toBeNull();
    });

    it('no modifica last_activity_at durante la deactivación', async () => {
      const now = new Date();
      const ninetyOneDaysAgo = new Date(now.getTime() - 91 * 24 * 60 * 60 * 1000);

      const user = await prisma.user.create({
        data: {
          id: 'test-inactivity-user-4',
          username: 'test-inactivity-preserve-activity',
          fullName: 'Test User Preserve Activity',
          email: 'test-inactivity-preserve-activity@test.com',
          role: 'student',
          status: 'active',
          passwordHash: 'test-hash',
          lastActivityAt: ninetyOneDaysAgo,
        },
      });

      const originalLastActivity = user.lastActivityAt;

      // Ejecutar evaluación
      await evaluateInactiveActiveUsers();

      // Verificar que last_activity_at no fue modificado
      const updatedUser = await prisma.user.findUnique({
        where: { id: user.id },
      });

      expect(updatedUser?.lastActivityAt?.getTime()).toBe(originalLastActivity?.getTime());
    });
  });

  describe('evaluateDeactivatedUsers', () => {
    it('cambia usuarios deactivados por 180+ días a pending_deletion', async () => {
      const now = new Date();
      const oneHundredEightyOneDaysAgo = new Date(
        now.getTime() - 181 * 24 * 60 * 60 * 1000
      );

      // Crear un usuario deactivado hace 181 días
      const user = await prisma.user.create({
        data: {
          id: 'test-inactivity-user-5',
          username: 'test-inactivity-deactivated-old',
          fullName: 'Test User Deactivated Old',
          email: 'test-inactivity-deactivated-old@test.com',
          role: 'student',
          status: 'deactivated',
          passwordHash: 'test-hash',
          deactivatedAt: oneHundredEightyOneDaysAgo,
        },
      });

      expect(user.status).toBe('deactivated');

      // Ejecutar evaluación
      const result = await evaluateDeactivatedUsers();

      expect(result.usersPendingDeletion).toBe(1);
      expect(result.totalUsersEvaluated).toBe(1);

      // Verificar que el usuario fue actualizado
      const updatedUser = await prisma.user.findUnique({
        where: { id: user.id },
      });

      expect(updatedUser?.status).toBe('pending_deletion');
    });

    it('no cambia usuarios deactivados por menos de 180 días', async () => {
      const now = new Date();
      const oneHundredSeventyNineDaysAgo = new Date(
        now.getTime() - 179 * 24 * 60 * 60 * 1000
      );

      // Crear un usuario deactivado hace 179 días
      const user = await prisma.user.create({
        data: {
          id: 'test-inactivity-user-6',
          username: 'test-inactivity-deactivated-recent',
          fullName: 'Test User Deactivated Recent',
          email: 'test-inactivity-deactivated-recent@test.com',
          role: 'student',
          status: 'deactivated',
          passwordHash: 'test-hash',
          deactivatedAt: oneHundredSeventyNineDaysAgo,
        },
      });

      // Ejecutar evaluación
      const result = await evaluateDeactivatedUsers();

      expect(result.usersPendingDeletion).toBe(0);

      // Verificar que el usuario sigue deactivated
      const unchangedUser = await prisma.user.findUnique({
        where: { id: user.id },
      });

      expect(unchangedUser?.status).toBe('deactivated');
    });
  });

  describe('evaluateUserInactivity', () => {
    it('ejecuta ambas evaluaciones en la transacción correcta', async () => {
      const now = new Date();
      const ninetyOneDaysAgo = new Date(now.getTime() - 91 * 24 * 60 * 60 * 1000);
      const oneHundredEightyOneDaysAgo = new Date(
        now.getTime() - 181 * 24 * 60 * 60 * 1000
      );

      // Crear usuario activo inactivo
      const activeUser = await prisma.user.create({
        data: {
          id: 'test-inactivity-user-7',
          username: 'test-inactivity-combined-active',
          fullName: 'Test User Combined Active',
          email: 'test-inactivity-combined-active@test.com',
          role: 'student',
          status: 'active',
          passwordHash: 'test-hash',
          lastActivityAt: ninetyOneDaysAgo,
        },
      });

      // Crear usuario deactivado por mucho tiempo
      const deactivatedUser = await prisma.user.create({
        data: {
          id: 'test-inactivity-user-8',
          username: 'test-inactivity-combined-deactivated',
          fullName: 'Test User Combined Deactivated',
          email: 'test-inactivity-combined-deactivated@test.com',
          role: 'student',
          status: 'deactivated',
          passwordHash: 'test-hash',
          deactivatedAt: oneHundredEightyOneDaysAgo,
        },
      });

      // Ejecutar evaluación combinada
      const result = await evaluateUserInactivity();

      expect(result.activeToDeactivated.usersDeactivated).toBe(1);
      expect(result.deactivatedToPendingDeletion.usersPendingDeletion).toBe(1);

      // Verificar cambios
      const updatedActive = await prisma.user.findUnique({
        where: { id: activeUser.id },
      });

      const updatedDeactivated = await prisma.user.findUnique({
        where: { id: deactivatedUser.id },
      });

      expect(updatedActive?.status).toBe('deactivated');
      expect(updatedDeactivated?.status).toBe('pending_deletion');
    });

    it('es seguro ejecutarse múltiples veces sin cambiar usuarios ya procesados', async () => {
      const now = new Date();
      const ninetyOneDaysAgo = new Date(now.getTime() - 91 * 24 * 60 * 60 * 1000);

      // Crear usuario activo inactivo
      const user = await prisma.user.create({
        data: {
          id: 'test-inactivity-user-9',
          username: 'test-inactivity-idempotent',
          fullName: 'Test User Idempotent',
          email: 'test-inactivity-idempotent@test.com',
          role: 'student',
          status: 'active',
          passwordHash: 'test-hash',
          lastActivityAt: ninetyOneDaysAgo,
        },
      });

      // Primera ejecución
      const result1 = await evaluateUserInactivity();
      expect(result1.activeToDeactivated.usersDeactivated).toBe(1);

      // Segunda ejecución
      const result2 = await evaluateUserInactivity();
      expect(result2.activeToDeactivated.usersDeactivated).toBe(0);

      // Verificar que el usuario sigue deactivated
      const updatedUser = await prisma.user.findUnique({
        where: { id: user.id },
      });

      expect(updatedUser?.status).toBe('deactivated');
    });
  });

  describe('calculateDaysSince integration', () => {
    it('calcula correctamente los días con fechas reales de base de datos', async () => {
      const user = await prisma.user.create({
        data: {
          id: 'test-inactivity-user-10',
          username: 'test-inactivity-days-calc',
          fullName: 'Test User Days Calc',
          email: 'test-inactivity-days-calc@test.com',
          role: 'student',
          status: 'active',
          passwordHash: 'test-hash',
        },
      });

      const days = calculateDaysSince(user.createdAt);

      // Debería ser 0 o muy pequeño (just created)
      expect(days).toBeLessThanOrEqual(1);
    });
  });
});
