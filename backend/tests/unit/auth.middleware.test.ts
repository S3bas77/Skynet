import type { NextFunction, Request, Response } from 'express';
import { authenticateToken } from '../../src/middleware/auth.middleware';
import prisma from '../../src/config/database';
import { verifyToken } from '../../src/utils/jwt';

jest.mock('../../src/config/database', () => ({
  __esModule: true,
  default: {
    user: {
      findUnique: jest.fn(),
    },
  },
}));

jest.mock('../../src/utils/jwt', () => ({
  __esModule: true,
  verifyToken: jest.fn(),
}));

const prismaMock = prisma as jest.Mocked<typeof prisma>;
const verifyTokenMock = verifyToken as jest.MockedFunction<typeof verifyToken>;
const findUniqueMock = prismaMock.user.findUnique as unknown as jest.Mock;

const createResponse = (): Response => {
  const json = jest.fn();
  const status = jest.fn().mockReturnValue({ json });
  return { status } as unknown as Response;
};

describe('auth middleware', () => {
  beforeEach(() => {
    jest.clearAllMocks();
  });

  test('returns 401 when bearer token is missing', async () => {
    const req = { headers: {}, originalUrl: '/api/dashboard', path: '/api/dashboard' } as Request;
    const res = createResponse();
    const next = jest.fn() as NextFunction;

    await authenticateToken(req, res, next);

    expect((res.status as jest.Mock)).toHaveBeenCalledWith(401);
    expect(next).not.toHaveBeenCalled();
    expect(verifyTokenMock).not.toHaveBeenCalled();
  });

  test('returns 401 when token verification fails', async () => {
    const req = {
      headers: { authorization: 'Bearer invalid-token' },
      originalUrl: '/api/dashboard',
      path: '/api/dashboard',
    } as Request;
    const res = createResponse();
    const next = jest.fn() as NextFunction;

    verifyTokenMock.mockImplementation(() => {
      throw new Error('invalid token');
    });

    await authenticateToken(req, res, next);

    expect((res.status as jest.Mock)).toHaveBeenCalledWith(401);
    expect(next).not.toHaveBeenCalled();
    expect(findUniqueMock).not.toHaveBeenCalled();
  });

  test('returns 401 when user is blocked in database', async () => {
    const req = {
      headers: { authorization: 'Bearer valid-token' },
      originalUrl: '/api/dashboard',
      path: '/api/dashboard',
    } as Request;
    const res = createResponse();
    const next = jest.fn() as NextFunction;

    verifyTokenMock.mockReturnValue({
      userId: 'user-1',
      username: 'admin',
      email: 'admin@example.com',
      role: 'admin',
      must_change_password: false,
      iat: 1,
      exp: 2,
    });
    findUniqueMock.mockResolvedValue({
      id: 'user-1',
      username: 'admin',
      email: 'admin@example.com',
      role: 'admin',
      status: 'blocked',
      mustChangePassword: false,
      deletedAt: null,
    } as never);

    await authenticateToken(req, res, next);

    expect((res.status as jest.Mock)).toHaveBeenCalledWith(401);
    expect(next).not.toHaveBeenCalled();
  });

  test('returns 403 with password change hint when password rotation is required', async () => {
    const req = {
      headers: { authorization: 'Bearer valid-token' },
      originalUrl: '/api/dashboard',
      path: '/api/dashboard',
    } as Request;
    const res = createResponse();
    const next = jest.fn() as NextFunction;

    verifyTokenMock.mockReturnValue({
      userId: 'user-1',
      username: 'admin',
      email: 'admin@example.com',
      role: 'admin',
      must_change_password: true,
      iat: 1,
      exp: 2,
    });
    findUniqueMock.mockResolvedValue({
      id: 'user-1',
      username: 'admin',
      email: 'admin@example.com',
      role: 'admin',
      status: 'active',
      mustChangePassword: true,
      deletedAt: null,
    } as never);

    await authenticateToken(req, res, next);

    expect((res.status as jest.Mock)).toHaveBeenCalledWith(403);
    expect(((res.status as jest.Mock).mock.results[0].value.json as jest.Mock)).toHaveBeenCalledWith(
      expect.objectContaining({
        success: false,
        mustChangePassword: true,
        redirectTo: '/password-change',
      })
    );
    expect(next).not.toHaveBeenCalled();
  });

  test('attaches authenticated user to request when token and account are valid', async () => {
    const req = {
      headers: { authorization: 'Bearer valid-token' },
      originalUrl: '/api/dashboard',
      path: '/api/dashboard',
    } as Request;
    const res = createResponse();
    const next = jest.fn() as NextFunction;

    verifyTokenMock.mockReturnValue({
      userId: 'user-1',
      username: 'admin',
      email: 'admin@example.com',
      role: 'admin',
      must_change_password: false,
      iat: 1,
      exp: 2,
    });
    findUniqueMock.mockResolvedValue({
      id: 'user-1',
      username: 'admin',
      email: 'admin@example.com',
      role: 'admin',
      status: 'active',
      mustChangePassword: false,
      deletedAt: null,
    } as never);

    await authenticateToken(req, res, next);

    expect(req.user).toEqual(
      expect.objectContaining({
        id: 'user-1',
        userId: 'user-1',
        role: 'admin',
        status: 'active',
        mustChangePassword: false,
      })
    );
    expect(next).toHaveBeenCalledTimes(1);
  });
});
