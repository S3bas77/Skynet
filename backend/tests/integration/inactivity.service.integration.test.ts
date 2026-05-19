import { afterEach, beforeEach, describe, expect, it, jest } from '@jest/globals';

type InMemoryUser = {
  id: string;
  username: string;
  fullName: string;
  email: string;
  role: 'admin' | 'teacher' | 'student';
  status: 'active' | 'blocked' | 'deactivated' | 'pending_deletion';
  passwordHash: string;
  mustChangePassword: boolean;
  isGroupAccount: boolean;
  createdAt: Date;
  updatedAt: Date;
  lastLoginAt: Date | null;
  lastActivityAt: Date | null;
  deactivatedAt: Date | null;
  deletedAt: Date | null;
};

const users: InMemoryUser[] = [];

const buildUser = (partial: Partial<InMemoryUser> = {}): InMemoryUser => ({
  id: partial.id ?? `user-${users.length + 1}`,
  username: partial.username ?? `user${users.length + 1}`,
  fullName: partial.fullName ?? 'User',
  email: partial.email ?? `user${users.length + 1}@university.edu`,
  role: partial.role ?? 'student',
  status: partial.status ?? 'active',
  passwordHash: partial.passwordHash ?? 'hashed-password',
  mustChangePassword: partial.mustChangePassword ?? false,
  isGroupAccount: partial.isGroupAccount ?? false,
  createdAt: partial.createdAt ?? new Date('2026-01-01T00:00:00.000Z'),
  updatedAt: partial.updatedAt ?? new Date('2026-01-01T00:00:00.000Z'),
  lastLoginAt: partial.lastLoginAt ?? null,
  lastActivityAt: partial.lastActivityAt ?? null,
  deactivatedAt: partial.deactivatedAt ?? null,
  deletedAt: partial.deletedAt ?? null,
});

type DateFilter = {
  lte?: Date;
  lt?: Date;
};

type UserWhere = {
  id?: string;
  status?: InMemoryUser['status'];
  deletedAt?: null;
  lastActivityAt?: DateFilter | null;
  createdAt?: DateFilter;
  deactivatedAt?: DateFilter;
  OR?: Array<{
    lastActivityAt?: DateFilter | null;
    createdAt?: DateFilter;
  }>;
};

const matchesDateFilter = (value: Date | null, filter?: DateFilter | null): boolean => {
  if (filter === undefined) {
    return true;
  }

  if (filter === null) {
    return value === null;
  }

  if (value === null) {
    return false;
  }

  if (filter.lte && value.getTime() > filter.lte.getTime()) {
    return false;
  }

  if (filter.lt && value.getTime() >= filter.lt.getTime()) {
    return false;
  }

  return true;
};

const matchesWhere = (user: InMemoryUser, where: UserWhere): boolean => {
  if (where.id && user.id !== where.id) {
    return false;
  }

  if (where.status && user.status !== where.status) {
    return false;
  }

  if (where.deletedAt === null && user.deletedAt !== null) {
    return false;
  }

  if (!matchesDateFilter(user.lastActivityAt, where.lastActivityAt)) {
    return false;
  }

  if (!matchesDateFilter(user.createdAt, where.createdAt)) {
    return false;
  }

  if (!matchesDateFilter(user.deactivatedAt, where.deactivatedAt)) {
    return false;
  }

  if (where.OR && !where.OR.some((entry) => matchesWhere(user, entry))) {
    return false;
  }

  return true;
};

const prismaMock = {
  user: {
    findMany: jest.fn(async ({ where, select }: { where: UserWhere; select?: Record<string, boolean> }) => {
      const matchingUsers = users.filter((user) => matchesWhere(user, where));
      if (!select) {
        return matchingUsers;
      }

      return matchingUsers.map((user) => {
        const selected: Record<string, unknown> = {};
        for (const key of Object.keys(select)) {
          if (select[key]) {
            selected[key] = user[key as keyof InMemoryUser];
          }
        }
        return selected;
      });
    }),
    updateMany: jest.fn(
      async ({ where, data }: { where: UserWhere; data: Partial<InMemoryUser> }) => {
        let count = 0;

        for (let index = 0; index < users.length; index++) {
          const current = users[index];
          if (!matchesWhere(current, where)) {
            continue;
          }

          users[index] = {
            ...current,
            ...data,
            updatedAt: new Date(),
          };
          count++;
        }

        return { count };
      }
    ),
    findUnique: jest.fn(async ({ where }: { where: { id: string } }) => {
      return users.find((user) => user.id === where.id) ?? null;
    }),
  },
};

jest.mock('../../src/config/database', () => ({
  __esModule: true,
  default: prismaMock,
}));

import {
  calculateDaysSince,
  evaluateDeactivatedUsers,
  evaluateInactiveActiveUsers,
  evaluateUserInactivity,
} from '../../src/services/inactivity.service';

describe('inactivity.service (integration/contract)', () => {
  beforeEach(() => {
    users.length = 0;
    jest.clearAllMocks();
    jest.useFakeTimers().setSystemTime(new Date('2026-05-14T12:00:00.000Z'));
  });

  afterEach(() => {
    jest.useRealTimers();
  });

  it('cambia usuarios activos inactivos por 90+ días a deactivated', async () => {
    users.push(
      buildUser({
        id: 'active-90',
        status: 'active',
        lastActivityAt: new Date('2026-02-13T12:00:00.000Z'),
        deactivatedAt: null,
      })
    );

    const result = await evaluateInactiveActiveUsers();

    expect(result.usersDeactivated).toBe(1);
    expect(users[0].status).toBe('deactivated');
    expect(users[0].deactivatedAt?.toISOString()).toBe('2026-05-14T12:00:00.000Z');
  });

  it('usa createdAt como fallback cuando lastActivityAt es null', async () => {
    users.push(
      buildUser({
        id: 'active-fallback',
        status: 'active',
        createdAt: new Date('2026-02-13T12:00:00.000Z'),
        lastActivityAt: null,
      })
    );

    const result = await evaluateInactiveActiveUsers();

    expect(result.usersDeactivated).toBe(1);
    expect(users[0].status).toBe('deactivated');
  });

  it('no cambia usuarios con menos de 90 días de inactividad', async () => {
    users.push(
      buildUser({
        id: 'active-89',
        status: 'active',
        lastActivityAt: new Date('2026-02-14T12:00:00.000Z'),
      })
    );

    const result = await evaluateInactiveActiveUsers();

    expect(result.usersDeactivated).toBe(0);
    expect(users[0].status).toBe('active');
  });

  it('mueve usuarios deactivated por 180+ días a pending_deletion', async () => {
    users.push(
      buildUser({
        id: 'deactivated-180',
        status: 'deactivated',
        deactivatedAt: new Date('2025-11-15T12:00:00.000Z'),
      })
    );

    const result = await evaluateDeactivatedUsers();

    expect(result.usersPendingDeletion).toBe(1);
    expect(users[0].status).toBe('pending_deletion');
  });

  it('es idempotente en ejecuciones repetidas', async () => {
    users.push(
      buildUser({
        id: 'idempotent-user',
        status: 'active',
        lastActivityAt: new Date('2026-02-13T12:00:00.000Z'),
      })
    );

    const firstRun = await evaluateUserInactivity();
    const secondRun = await evaluateUserInactivity();

    expect(firstRun.activeToDeactivated.usersDeactivated).toBe(1);
    expect(secondRun.activeToDeactivated.usersDeactivated).toBe(0);
    expect(users[0].status).toBe('deactivated');
  });

  it('no sobrescribe actividad nueva capturada entre selección y actualización', async () => {
    users.push(
      buildUser({
        id: 'race-user',
        status: 'active',
        lastActivityAt: new Date('2026-02-13T12:00:00.000Z'),
      })
    );

    prismaMock.user.updateMany.mockImplementationOnce(async () => {
      users[0] = {
        ...users[0],
        lastActivityAt: new Date('2026-05-14T11:59:59.000Z'),
      };

      return { count: 0 };
    });

    const result = await evaluateInactiveActiveUsers();

    expect(result.totalUsersEvaluated).toBe(1);
    expect(result.usersDeactivated).toBe(0);
    expect(users[0].status).toBe('active');
  });

  it('calcula correctamente días con fechas reales', () => {
    expect(calculateDaysSince(new Date('2026-05-14T00:00:00.000Z'))).toBeLessThanOrEqual(1);
  });
});
