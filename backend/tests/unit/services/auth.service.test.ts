import { beforeEach, describe, expect, it, jest } from '@jest/globals';

const prismaMock = {
  user: {
    findFirst: jest.fn(),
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
import { generateToken } from '../../../src/utils/jwt';
import { verifyPassword } from '../../../src/utils/password';
import { login } from '../../../src/services/auth.service';

describe('auth.service login', () => {
  const mockedPrisma = prisma as unknown as {
    user: {
      findFirst: jest.MockedFunction<(value?: unknown) => Promise<unknown>>;
    };
  };
  const mockedVerifyPassword = verifyPassword as jest.MockedFunction<typeof verifyPassword>;
  const mockedGenerateToken = generateToken as jest.MockedFunction<typeof generateToken>;

  beforeEach(() => {
    jest.clearAllMocks();
  });

  it('returns 401 when user does not exist', async () => {
    mockedPrisma.user.findFirst.mockResolvedValue(null);

    await expect(
      login({
        email: 'missing@university.edu',
        password: 'password123',
      })
    ).rejects.toMatchObject({
      status: 401,
      message: 'Credenciales inválidas.',
    });

    expect(mockedPrisma.user.findFirst).toHaveBeenCalledWith({
      where: {
        OR: [{ email: 'missing@university.edu' }, { username: 'missing@university.edu' }],
      },
      select: {
        id: true,
        username: true,
        email: true,
        role: true,
        status: true,
        passwordHash: true,
        mustChangePassword: true,
      },
    });
  });

  it('returns 401 when password is invalid', async () => {
    mockedPrisma.user.findFirst.mockResolvedValue({
      id: 'user-1',
      username: 'student01',
      email: 'student01@university.edu',
      role: 'student',
      status: 'active',
      passwordHash: 'hashed-password',
      mustChangePassword: false,
    });
    mockedVerifyPassword.mockResolvedValue(false);

    await expect(
      login({
        email: 'student01',
        password: 'wrongpassword',
      })
    ).rejects.toMatchObject({
      status: 401,
      message: 'Credenciales inválidas.',
    });

    expect(mockedPrisma.user.findFirst).toHaveBeenCalledWith({
      where: {
        OR: [{ email: 'student01' }, { username: 'student01' }],
      },
      select: {
        id: true,
        username: true,
        email: true,
        role: true,
        status: true,
        passwordHash: true,
        mustChangePassword: true,
      },
    });
  });

  it('returns token, sanitized user, and expiresIn when credentials are valid', async () => {
    mockedPrisma.user.findFirst.mockResolvedValue({
      id: 'user-1',
      username: 'student01',
      email: 'student01@university.edu',
      role: 'student',
      status: 'active',
      passwordHash: 'hashed-password',
      mustChangePassword: true,
    });
    mockedVerifyPassword.mockResolvedValue(true);

    await expect(
      login({
        email: ' Student01 ',
        password: 'correct-password',
      })
    ).resolves.toEqual({
      token: 'jwt-token',
      user: {
        id: 'user-1',
        username: 'student01',
        email: 'student01@university.edu',
        role: 'student',
        must_change_password: true,
      },
      expiresIn: 28800,
    });

    expect(mockedGenerateToken).toHaveBeenCalledWith({
      userId: 'user-1',
      username: 'student01',
      email: 'student01@university.edu',
      role: 'student',
      must_change_password: true,
    });
  });
});
