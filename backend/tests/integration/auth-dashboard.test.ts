import request from 'supertest';
import jwt from 'jsonwebtoken';
import bcrypt from 'bcrypt';
import { ActionType } from '@prisma/client';
import { jest, describe, it, expect, beforeAll, beforeEach } from '@jest/globals';


jest.mock('../../src/config/database', () => ({
  __esModule: true,
  default: {
    user: {
      findFirst: jest.fn(),
      findUnique: jest.fn(),
      count: jest.fn(),
      update: jest.fn(),
    },
    group: {
      count: jest.fn(),
    },
    auditLog: {
      create: jest.fn(),
    },
  },
}));

jest.mock('../../src/services/metrics.service', () => ({
  __esModule: true,
  collectMetrics: jest.fn().mockReturnValue({
    server_status: 'healthy',
    ram_used_percent: 32,
    swap_used_percent: 5,
    disk_used_percent: 40,
    process_count: 121,
    mounted_filesystems_count: 3,
    captured_at: new Date().toISOString(),
    server_time: new Date().toISOString(),
  }),
}));

import app from '../../src/app';
import prisma from '../../src/config/database';

const prismaMock = prisma as jest.Mocked<typeof prisma>;
const findFirstMock = prismaMock.user.findFirst as jest.MockedFunction<(...args: any[]) => Promise<any>>;
const findUniqueMock = prismaMock.user.findUnique as jest.MockedFunction<(...args: any[]) => Promise<any>>;
const countMock = prismaMock.user.count as jest.MockedFunction<(...args: any[]) => Promise<number>>;
const updateMock = prismaMock.user.update as jest.MockedFunction<(...args: any[]) => Promise<any>>;
const groupCountMock = prismaMock.group.count as jest.MockedFunction<(...args: any[]) => Promise<number>>;
const auditCreateMock = prismaMock.auditLog.create as jest.MockedFunction<(...args: any[]) => Promise<any>>;

const jwtSecret = 'test-jwt-secret';
const adminUser = {
  id: 'admin-1',
  username: 'admin',
  email: 'admin@universidad.edu',
  role: 'admin',
  status: 'active',
  passwordHash: '',
  mustChangePassword: false,
  deletedAt: null,
};

beforeAll(() => {
  process.env.JWT_SECRET = jwtSecret;
});

beforeEach(() => {
  jest.clearAllMocks();
  countMock.mockImplementation(async (params: { where?: Record<string, unknown> } = {}) => {
    if (params.where && params.where.status === 'active') {
      return 2;
    }
    return 3;
  });
  groupCountMock.mockResolvedValue(1);
  updateMock.mockResolvedValue({ lastActivityAt: new Date() });
});

const buildAuthToken = (overrides: Record<string, unknown> = {}) => {
  return jwt.sign(
    {
      userId: adminUser.id,
      username: adminUser.username,
      email: adminUser.email,
      role: adminUser.role,
      must_change_password: adminUser.mustChangePassword,
      ...overrides,
    },
    jwtSecret,
    {
      algorithm: 'HS256',
      expiresIn: '8h',
    }
  );
};

describe('Auth y Dashboard Integration', () => {
  it('login exitoso retorna JWT válido y formato esperado', async () => {
    const password = 'Password123!';
    const passwordHash = await bcrypt.hash(password, 10);

    findFirstMock.mockResolvedValue({
      ...adminUser,
      passwordHash,
    });

    const response = await request(app)
      .post('/api/auth/login')
      .send({ email: adminUser.email, password });

    expect(response.status).toBe(200);
    expect(typeof response.body.token).toBe('string');
    expect(response.body.token.split('.')).toHaveLength(3);
    expect(response.body.user).toEqual(
      expect.objectContaining({
        id: adminUser.id,
        email: adminUser.email,
        role: adminUser.role,
        must_change_password: adminUser.mustChangePassword,
      })
    );
    expect(response.body.expiresIn).toBe(28800);

    const decoded = jwt.verify(response.body.token, jwtSecret) as Record<string, unknown>;
    expect(decoded.userId).toBe(adminUser.id);
    expect(decoded.email).toBe(adminUser.email);
    expect(decoded.role).toBe(adminUser.role);
    expect(typeof decoded.iat).toBe('number');
    expect(typeof decoded.exp).toBe('number');
  });

  it('ruta protegida responde 200 OK con token válido', async () => {
    const token = buildAuthToken();

    findUniqueMock.mockResolvedValue({
      ...adminUser,
      mustChangePassword: false,
    });

    const response = await request(app)
      .get('/api/dashboard')
      .set('Authorization', `Bearer ${token}`);

    expect(response.status).toBe(200);
    expect(response.body.success).toBe(true);
    expect(response.body.data).toBeDefined();
  });

  it('ruta protegida responde 401 Unauthorized con token expirado', async () => {
    const expiredToken = jwt.sign(
      {
        userId: adminUser.id,
        username: adminUser.username,
        email: adminUser.email,
        role: adminUser.role,
        must_change_password: adminUser.mustChangePassword,
      },
      jwtSecret,
      {
        algorithm: 'HS256',
        expiresIn: '-1s',
      }
    );

    const response = await request(app)
      .get('/api/dashboard')
      .set('Authorization', `Bearer ${expiredToken}`);

    expect(response.status).toBe(401);
    expect(response.body.success).toBe(false);
  });

  it('ruta protegida responde 401 Unauthorized con firma de token inválida', async () => {
    const invalidToken = jwt.sign(
      {
        userId: adminUser.id,
        username: adminUser.username,
        email: adminUser.email,
        role: adminUser.role,
        must_change_password: adminUser.mustChangePassword,
      },
      'wrong-secret',
      {
        algorithm: 'HS256',
        expiresIn: '8h',
      }
    );

    const response = await request(app)
      .get('/api/dashboard')
      .set('Authorization', `Bearer ${invalidToken}`);

    expect(response.status).toBe(401);
    expect(response.body.success).toBe(false);
  });

  it('logout genera registro de auditoría correctamente', async () => {
    const token = buildAuthToken();

    const response = await request(app)
      .delete('/api/auth/logout')
      .set('Authorization', `Bearer ${token}`);

    expect(response.status).toBe(200);
    expect(response.body.success).toBe(true);
    expect(auditCreateMock).toHaveBeenCalled();
    const hasLogoutAudit = auditCreateMock.mock.calls.some((call) => {
      const payload = call[0] as { data?: Record<string, any> } | undefined;
      return (
        payload?.data?.actorUserId === adminUser.id &&
        payload?.data?.targetType === 'auth' &&
        payload?.data?.targetId === adminUser.id &&
        payload?.data?.actionType === ActionType.LOGOUT &&
        payload?.data?.detailsJson?.event === 'user_logout'
      );
    });
    expect(hasLogoutAudit).toBe(true);
  });

  it('endpoint /api/dashboard responde con métricas esperadas', async () => {
    const token = buildAuthToken();

    findUniqueMock.mockResolvedValue({
      ...adminUser,
      mustChangePassword: false,
    });

    const response = await request(app)
      .get('/api/dashboard')
      .set('Authorization', `Bearer ${token}`);

    expect(response.status).toBe(200);
    expect(response.body.success).toBe(true);
    expect(response.body.data).toEqual(
      expect.objectContaining({
        server_status: 'healthy',
        ram_used_percent: 32,
        swap_used_percent: 5,
        disk_used_percent: 40,
        process_count: 121,
        mounted_filesystems_count: 3,
        total_users: 3,
        active_users: 2,
        total_groups: 1,
        server_time: expect.any(String),
        captured_at: expect.any(String),
      })
    );
  });
});
