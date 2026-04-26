import request from 'supertest';
import bcrypt from 'bcryptjs';
import { beforeEach, describe, expect, it, vi } from 'vitest';

const { findUniqueMock, createMock } = vi.hoisted(() => ({
  findUniqueMock: vi.fn(),
  createMock: vi.fn(),
}));

vi.mock('../../src/config/database', () => ({
  default: {
    user: {
      findUnique: findUniqueMock,
      create: createMock,
    },
  },
}));

import app from '../../src/app';

describe('POST /api/auth/register', () => {
  beforeEach(() => {
    vi.clearAllMocks();
  });

  it('registra usuario exitosamente y retorna token', async () => {
    findUniqueMock.mockResolvedValue(null);
    createMock.mockImplementation(async ({ data }) => ({
      id: 'user-1',
      email: data.email,
      role: data.role,
      username: data.username,
      fullName: data.fullName,
      passwordHash: data.passwordHash,
      status: 'active',
      mustChangePassword: false,
      isGroupAccount: false,
      createdAt: new Date(),
      updatedAt: new Date(),
      lastLoginAt: null,
      lastActivityAt: null,
      deactivatedAt: null,
      deletedAt: null,
    }));

    const payload = {
      email: 'nuevo@universidad.edu',
      password: 'password123',
      role: 'student',
    };

    const response = await request(app).post('/api/auth/register').send(payload);

    expect(response.status).toBe(201);
    expect(response.body.success).toBe(true);
    expect(response.body.data.id).toBe('user-1');
    expect(response.body.data.email).toBe(payload.email);
    expect(response.body.data.role).toBe(payload.role);
    expect(typeof response.body.data.token).toBe('string');
    expect(response.body.data.password).toBeUndefined();

    const createArg = createMock.mock.calls[0][0].data;
    expect(createArg.passwordHash).not.toBe(payload.password);
    await expect(bcrypt.compare(payload.password, createArg.passwordHash)).resolves.toBe(true);
  });

  it('retorna 400 si el email es invalido', async () => {
    const response = await request(app).post('/api/auth/register').send({
      email: 'correo-invalido',
      password: 'password123',
      role: 'student',
    });

    expect(response.status).toBe(400);
  });

  it('retorna 400 si la password es menor a 8 caracteres', async () => {
    const response = await request(app).post('/api/auth/register').send({
      email: 'nuevo@universidad.edu',
      password: '1234567',
      role: 'student',
    });

    expect(response.status).toBe(400);
  });

  it('retorna 409 cuando el correo ya existe', async () => {
    findUniqueMock.mockResolvedValue({ id: 'existing-user' });

    const response = await request(app).post('/api/auth/register').send({
      email: 'duplicado@universidad.edu',
      password: 'password123',
      role: 'student',
    });

    expect(response.status).toBe(409);
  });
});
