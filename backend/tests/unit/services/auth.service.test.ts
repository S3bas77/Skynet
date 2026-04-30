import { beforeEach, describe, expect, it, jest } from '@jest/globals';

const prismaMock = {
  user: {
    findUnique: jest.fn(),
  },
};

jest.mock('../../../src/config/database', () => ({
  __esModule: true,
  default: prismaMock,
}));

jest.mock('../../../src/utils/password', () => ({
  verifyPassword: jest.fn(),
}));

jest.mock('../../../src/utils/jwt', () => ({
  generateToken: jest.fn(() => 'jwt-token'),
}));

import prisma from '../../../src/config/database';
import { verifyPassword } from '../../../src/utils/password';
import { login } from '../../../src/services/auth.service';

describe('auth.service login', () => {
  const mockedPrisma = prisma as unknown as {
    user: {
      findUnique: jest.MockedFunction<(value?: unknown) => Promise<unknown>>;
    };
  };
  const mockedVerifyPassword = verifyPassword as jest.MockedFunction<typeof verifyPassword>;

  beforeEach(() => {
    jest.clearAllMocks();
  });

  it('returns 401 when user does not exist', async () => {
    mockedPrisma.user.findUnique.mockResolvedValue(null);

    await expect(
      login({
        email: 'missing@university.edu',
        password: 'password123',
      })
    ).rejects.toMatchObject({
      status: 401,
      message: 'Credenciales inválidas.',
    });
  });

  it('returns 401 when password is invalid', async () => {
    mockedPrisma.user.findUnique.mockResolvedValue({
      id: 'user-1',
      username: 'student01',
      fullName: 'Student One',
      email: 'student01@university.edu',
      role: 'student',
      status: 'active',
      passwordHash: 'hashed-password',
      mustChangePassword: false,
      createdAt: new Date('2026-01-01T00:00:00.000Z'),
      updatedAt: new Date('2026-01-01T00:00:00.000Z'),
    });
    mockedVerifyPassword.mockResolvedValue(false);

    await expect(
      login({
        email: 'student01@university.edu',
        password: 'wrongpassword',
      })
    ).rejects.toMatchObject({
      status: 401,
      message: 'Credenciales inválidas.',
    });
  });
});
