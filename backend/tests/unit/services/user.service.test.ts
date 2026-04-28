import { beforeEach, describe, expect, it, jest } from '@jest/globals';

const prismaMock = {
  user: {
    findFirst: jest.fn(),
    findUnique: jest.fn(),
    findMany: jest.fn(),
    count: jest.fn(),
    create: jest.fn(),
    update: jest.fn(),
  },
  auditLog: {
    create: jest.fn(),
  },
  groupMembership: {
    deleteMany: jest.fn(),
  },
  $transaction: jest.fn(),
};

jest.mock('../../../src/config/database', () => ({
  __esModule: true,
  default: prismaMock,
}));

jest.mock('../../../src/utils/password', () => ({
  hashPassword: jest.fn(),
  generateTemporaryPassword: jest.fn(),
}));

import prisma from '../../../src/config/database';
import { generateTemporaryPassword, hashPassword } from '../../../src/utils/password';
import {
  blockUser,
  createUser,
  deleteUser,
  resetPassword,
} from '../../../src/services/user.service';

type MockPrismaUser = {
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

const buildUser = (partial: Partial<MockPrismaUser> = {}): MockPrismaUser => ({
  id: partial.id ?? 'user-1',
  username: partial.username ?? 'student01',
  fullName: partial.fullName ?? 'Student One',
  email: partial.email ?? 'student01@university.edu',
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

describe('user.service (unit)', () => {
  const mockedPrisma = prisma as unknown as typeof prismaMock;
  const mockedHashPassword = hashPassword as jest.MockedFunction<typeof hashPassword>;
  const mockedGenerateTemporaryPassword =
    generateTemporaryPassword as jest.MockedFunction<typeof generateTemporaryPassword>;
  type LooseMock = jest.MockedFunction<(value?: unknown) => Promise<unknown>>;
  const prismaUserMock = mockedPrisma.user as unknown as {
    findFirst: LooseMock;
    findUnique: LooseMock;
    count: LooseMock;
    create: LooseMock;
    update: LooseMock;
  };

  beforeEach(() => {
    jest.clearAllMocks();
    mockedPrisma.$transaction.mockImplementation(async (callback: unknown) => {
      return (callback as (tx: typeof prismaMock) => Promise<unknown>)(mockedPrisma);
    });
  });

  it('createUser crea usuario con password hasheada y sin devolver passwordHash', async () => {
    prismaUserMock.findFirst.mockResolvedValue(null);
    mockedHashPassword.mockResolvedValue('hashed::password123');
    prismaUserMock.create.mockResolvedValue(
      buildUser({
        id: 'user-new',
        username: 'newuser',
        email: 'new@university.edu',
        role: 'student',
        passwordHash: 'hashed::password123',
      })
    );

    const result = await createUser(
      {
        username: ' newuser ',
        fullName: 'New User',
        email: ' NEW@university.edu ',
        role: 'student',
        password: 'password123',
      },
      { actorUserId: 'admin-1', actorRole: 'admin' }
    );

    expect(prismaUserMock.create).toHaveBeenCalledWith(
      expect.objectContaining({
        data: expect.objectContaining({
          username: 'newuser',
          email: 'new@university.edu',
          passwordHash: 'hashed::password123',
        }),
      })
    );
    expect(result.id).toBe('user-new');
    expect(result).not.toHaveProperty('passwordHash');
  });

  it('createUser retorna 409 si email/username ya existe', async () => {
    prismaUserMock.findFirst.mockResolvedValue({
      id: 'existing-user',
      email: 'new@university.edu',
      username: 'newuser',
    });

    await expect(
      createUser(
        {
          username: 'newuser',
          fullName: 'New User',
          email: 'new@university.edu',
          role: 'student',
          password: 'password123',
        },
        { actorUserId: 'admin-1', actorRole: 'admin' }
      )
    ).rejects.toMatchObject({
      status: 409,
      code: 'CONFLICT_ERROR',
    });
  });

  it('resetPassword retorna contraseña temporal y deja mustChangePassword en true', async () => {
    mockedGenerateTemporaryPassword.mockReturnValue('TempPass1234');
    mockedHashPassword.mockResolvedValue('hashed::TempPass1234');
    prismaUserMock.findUnique.mockResolvedValue(buildUser({ id: 'user-target' }));
    prismaUserMock.update.mockResolvedValue(
      buildUser({
        id: 'user-target',
        mustChangePassword: true,
        passwordHash: 'hashed::TempPass1234',
      })
    );

    const result = await resetPassword('user-target', { actorUserId: 'admin-1', actorRole: 'admin' });

    expect(result.temporaryPassword).toBe('TempPass1234');
    expect(result.user.mustChangePassword).toBe(true);
    expect(prismaUserMock.update).toHaveBeenCalledWith(
      expect.objectContaining({
        data: expect.objectContaining({
          passwordHash: 'hashed::TempPass1234',
          mustChangePassword: true,
        }),
      })
    );
  });

  it('blockUser cambia status a blocked', async () => {
    prismaUserMock.findUnique.mockResolvedValue(
      buildUser({
        id: 'user-target',
        role: 'student',
        status: 'active',
      })
    );
    prismaUserMock.update.mockResolvedValue(
      buildUser({
        id: 'user-target',
        role: 'student',
        status: 'blocked',
      })
    );

    const result = await blockUser('user-target', { actorUserId: 'admin-1', actorRole: 'admin' });

    expect(result.status).toBe('blocked');
    expect(prismaUserMock.update).toHaveBeenCalledWith(
      expect.objectContaining({
        data: expect.objectContaining({
          status: 'blocked',
        }),
      })
    );
  });

  it('deleteUser impide eliminar al último admin activo', async () => {
    prismaUserMock.findUnique.mockResolvedValue(
      buildUser({
        id: 'admin-last',
        role: 'admin',
        status: 'active',
      })
    );
    prismaUserMock.count.mockResolvedValue(0);

    await expect(
      deleteUser('admin-last', { actorUserId: 'admin-1', actorRole: 'admin' })
    ).rejects.toMatchObject({
      status: 409,
      code: 'CONFLICT_ERROR',
    });
  });
});
