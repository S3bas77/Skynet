import { beforeEach, describe, expect, it, jest } from '@jest/globals';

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

type InMemoryAuditLog = {
  actorUserId: string | null;
  targetType: string;
  targetId: string;
  actionType: string;
  detailsJson?: Record<string, unknown>;
};

const users: InMemoryUser[] = [];
const auditLogs: InMemoryAuditLog[] = [];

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

const inMemoryPrisma = {
  user: {
    findFirst: jest.fn(async ({ where }: { where: { OR: Array<{ email?: string; username?: string }> } }) => {
      const email = where.OR.find((item) => item.email)?.email;
      const username = where.OR.find((item) => item.username)?.username;
      return (
        users.find((user) => {
          const emailMatch = email ? user.email === email : false;
          const usernameMatch = username ? user.username === username : false;
          return emailMatch || usernameMatch;
        }) ?? null
      );
    }),
    findUnique: jest.fn(async ({ where }: { where: { id: string } }) => {
      return users.find((user) => user.id === where.id) ?? null;
    }),
    findMany: jest.fn(async () => users),
    count: jest.fn(async ({ where }: { where?: { role?: string; status?: string; deletedAt?: null; id?: { not: string } } }) => {
      if (!where) {
        return users.length;
      }

      return users.filter((user) => {
        if (where.role && user.role !== where.role) {
          return false;
        }
        if (where.status && user.status !== where.status) {
          return false;
        }
        if (where.deletedAt === null && user.deletedAt !== null) {
          return false;
        }
        if (where.id?.not && user.id === where.id.not) {
          return false;
        }
        return true;
      }).length;
    }),
    create: jest.fn(async ({ data }: { data: Record<string, unknown> }) => {
      const user = buildUser({
        id: `user-${users.length + 1}`,
        username: data.username as string,
        fullName: data.fullName as string,
        email: data.email as string,
        role: data.role as InMemoryUser['role'],
        status: data.status as InMemoryUser['status'],
        passwordHash: data.passwordHash as string,
        isGroupAccount: (data.isGroupAccount as boolean) ?? false,
      });
      users.push(user);
      return user;
    }),
    update: jest.fn(async ({ where, data }: { where: { id: string }; data: Record<string, unknown> }) => {
      const index = users.findIndex((user) => user.id === where.id);
      if (index < 0) {
        throw new Error('User not found');
      }

      const current = users[index];
      const updated: InMemoryUser = {
        ...current,
        ...data,
        updatedAt: new Date('2026-01-02T00:00:00.000Z'),
      } as InMemoryUser;
      users[index] = updated;
      return updated;
    }),
  },
  auditLog: {
    create: jest.fn(async ({ data }: { data: InMemoryAuditLog }) => {
      auditLogs.push(data);
      return data;
    }),
  },
  groupMembership: {
    deleteMany: jest.fn(async () => ({ count: 0 })),
  },
  $transaction: jest.fn(async (callback: unknown) => {
    return (callback as (tx: typeof inMemoryPrisma) => Promise<unknown>)(inMemoryPrisma);
  }),
};

jest.mock('../../src/config/database', () => ({
  __esModule: true,
  default: inMemoryPrisma,
}));

jest.mock('../../src/utils/password', () => ({
  hashPassword: jest.fn(async (raw: string) => `hashed::${raw}`),
  generateTemporaryPassword: jest.fn(() => 'TempPass1234'),
}));

import {
  blockUser,
  createUser,
  deleteUser,
  resetPassword,
} from '../../src/services/user.service';

describe('user.service (integration/contract)', () => {
  beforeEach(() => {
    users.length = 0;
    auditLogs.length = 0;
    jest.clearAllMocks();
    users.push(
      buildUser({
        id: 'admin-1',
        username: 'admin',
        fullName: 'Admin One',
        email: 'admin@university.edu',
        role: 'admin',
      })
    );
  });

  it('crea usuario, evita duplicados y registra auditoría', async () => {
    const created = await createUser(
      {
        username: 'student1',
        fullName: 'Student One',
        email: 'student1@university.edu',
        role: 'student',
        password: 'password123',
      },
      { actorUserId: 'admin-1', actorRole: 'admin' }
    );

    expect(created.username).toBe('student1');
    expect(auditLogs).toHaveLength(1);
    expect(auditLogs[0].actionType).toBe('CREATE');

    await expect(
      createUser(
        {
          username: 'student1',
          fullName: 'Student Duplicate',
          email: 'student1@university.edu',
          role: 'student',
          password: 'password123',
        },
        { actorUserId: 'admin-1', actorRole: 'admin' }
      )
    ).rejects.toMatchObject({
      status: 409,
    });
  });

  it('resetPassword devuelve temporal, persiste hash y marca mustChangePassword=true', async () => {
    users.push(
      buildUser({
        id: 'student-1',
        username: 'student1',
        email: 'student1@university.edu',
        role: 'student',
      })
    );

    const response = await resetPassword('student-1', {
      actorUserId: 'admin-1',
      actorRole: 'admin',
    });

    const persisted = users.find((user) => user.id === 'student-1');
    expect(response.temporaryPassword).toBe('TempPass1234');
    expect(response.user.mustChangePassword).toBe(true);
    expect(persisted?.passwordHash).toBe('hashed::TempPass1234');
    expect(persisted?.mustChangePassword).toBe(true);
  });

  it('blockUser marca estado blocked y deleteUser protege al último admin', async () => {
    users.push(
      buildUser({
        id: 'student-1',
        username: 'student1',
        email: 'student1@university.edu',
        role: 'student',
      })
    );

    const blocked = await blockUser('student-1', {
      actorUserId: 'admin-1',
      actorRole: 'admin',
    });
    expect(blocked.status).toBe('blocked');

    await expect(
      deleteUser('admin-1', {
        actorUserId: 'admin-1',
        actorRole: 'admin',
      })
    ).rejects.toMatchObject({
      status: 409,
    });
  });
});
