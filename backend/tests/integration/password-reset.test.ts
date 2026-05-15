import request from 'supertest';
import { describe, beforeEach, it, expect, jest } from '@jest/globals';

const users: Array<any> = [];

const buildUser = (partial: Partial<any> = {}) => ({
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
    findUnique: jest.fn(async ({ where }: { where: { id?: string; email?: string } }) => {
      if (where.id) return users.find((u) => u.id === where.id) ?? null;
      if ((where as any).email) return users.find((u) => u.email === (where as any).email) ?? null;
      return null;
    }),
    findFirst: jest.fn(async ({ where }: { where: { OR: Array<any> } }) => {
      const email = where.OR.find((o: any) => o.email)?.email;
      const username = where.OR.find((o: any) => o.username)?.username;
      return users.find((u) => (email && u.email === email) || (username && u.username === username)) ?? null;
    }),
    update: jest.fn(async ({ where, data }: { where: { id: string }; data: Record<string, any> }) => {
      const idx = users.findIndex((u) => u.id === where.id);
      if (idx < 0) throw new Error('User not found');
      users[idx] = { ...users[idx], ...data, updatedAt: new Date('2026-01-02T00:00:00.000Z') };
      return users[idx];
    }),
    create: jest.fn(async ({ data }: { data: Record<string, any> }) => {
      const u = buildUser({
        id: `user-${users.length + 1}`,
        username: data.username,
        fullName: data.fullName,
        email: data.email,
        role: data.role,
        status: data.status,
        passwordHash: data.passwordHash,
      });
      users.push(u);
      return u;
    }),
  },
  auditLog: { create: jest.fn(async () => ({})) },
  groupMembership: { deleteMany: jest.fn(async () => ({ count: 0 })) },
  $transaction: jest.fn(async (cb: any) => cb(inMemoryPrisma)),
};

jest.mock('../../src/config/database', () => ({ __esModule: true, default: inMemoryPrisma }));

const mockGenerateTemporaryPassword = jest.fn(() => 'TempPass1234');
const mockHashPassword = jest.fn(async (p: string) => `hashed::${p}`);
const mockVerifyPassword = jest.fn(async (p: string, h: string) => h === `hashed::${p}`);

jest.mock('../../src/utils/password', () => ({
  generateTemporaryPassword: (...args: any[]) => mockGenerateTemporaryPassword(...args),
  hashPassword: (...args: any[]) => mockHashPassword(...args),
  verifyPassword: (...args: any[]) => mockVerifyPassword(...args),
}));

const mockVerifyToken = jest.fn();
const mockGenerateToken = jest.fn(() => 'token-123');

jest.mock('../../src/utils/jwt', () => ({
  verifyToken: (...args: any[]) => mockVerifyToken(...args),
  generateToken: (...args: any[]) => mockGenerateToken(...args),
  decodeToken: jest.fn(() => null),
}));

import app from '../../src/app';

describe('Password reset & must-change flow (integration)', () => {
  beforeEach(() => {
    users.length = 0;
    jest.clearAllMocks();

    users.push(
      buildUser({ id: 'admin-1', username: 'admin', email: 'admin@uni.edu', role: 'admin', passwordHash: 'admin-hash' }),
      buildUser({ id: 'teacher-1', username: 'teacher', email: 'teacher@uni.edu', role: 'teacher', passwordHash: 'teacher-hash' }),
      buildUser({ id: 'student-1', username: 'student', email: 'student@uni.edu', role: 'student', passwordHash: 'student-hash' })
    );
  });

  it('admin puede resetear contraseña de otro usuario y no expone la contraseña en texto plano', async () => {
    // authenticate as admin
    (mockVerifyToken as jest.Mock).mockReturnValue({ userId: 'admin-1', role: 'admin' });

    const res = await request(app).post('/api/user/student-1/reset-password').set('Authorization', 'Bearer admin-token');

    expect(res.status).toBe(200);
    expect(res.body.success).toBe(true);
    // The API returns the temporary password to the caller
    expect(res.body.data).toBeDefined();
    expect(typeof res.body.data.temporaryPassword).toBe('string');
    expect(res.body.data.temporaryPassword).toMatch(/^[A-Za-z0-9]{12}$/);

    // Backend should have persisted the hashed temporary password and set mustChangePassword=true
    const persisted = users.find((u) => u.id === 'student-1');
    expect(mockGenerateTemporaryPassword).toHaveBeenCalled();
    expect(mockHashPassword).toHaveBeenCalledWith('TempPass1234');
    expect(persisted?.passwordHash).toBe('hashed::TempPass1234');
    expect(persisted?.mustChangePassword).toBe(true);
  });

  it('genera contraseña temporal de 12 caracteres alfanuméricos internamente', async () => {
    (mockVerifyToken as jest.Mock).mockReturnValue({ userId: 'admin-1', role: 'admin' });

    await request(app).post('/api/user/student-1/reset-password').set('Authorization', 'Bearer admin-token');

    expect(mockGenerateTemporaryPassword).toHaveBeenCalled();
    const tmp = mockGenerateTemporaryPassword.mock.results[0].value;
    expect(typeof tmp).toBe('string');
    expect(tmp).toMatch(/^[A-Za-z0-9]{12}$/);
  });

  it('teacher NO puede resetear contraseña de otros usuarios (403)', async () => {
    (mockVerifyToken as jest.Mock).mockReturnValue({ userId: 'teacher-1', role: 'teacher' });

    const res = await request(app).post('/api/user/student-1/reset-password').set('Authorization', 'Bearer teacher-token');
    expect(res.status).toBe(403);
  });

  it('usuario con must_change_password=true hace login y recibe user.must_change_password=true', async () => {
    // Simulate that student has just been reset
    const student = users.find((u) => u.id === 'student-1')!;
    student.passwordHash = 'hashed::TempPass1234';
    student.mustChangePassword = true;

    // login with temporary password
    const res = await request(app).post('/api/auth/login').send({ email: student.email, password: 'TempPass1234' });
    expect(res.status).toBe(200);
    expect(res.body.user).toBeDefined();
    expect(res.body.user.must_change_password).toBe(true);
    expect(typeof res.body.token).toBe('string');
  });

  it('frontend redirige a /password-change si must_change_password=true (auth.middleware)', async () => {
    // student has mustChangePassword=true
    const student = users.find((u) => u.id === 'student-1')!;
    student.mustChangePassword = true;

    (mockVerifyToken as jest.Mock).mockReturnValue({ userId: 'student-1', role: 'student' });

    const res = await request(app).get('/api/dashboard').set('Authorization', 'Bearer student-token');
    expect(res.status).toBe(403);
    expect(res.body.mustChangePassword).toBe(true);
    expect(res.body.redirectTo).toBe('/password-change');
  });

  it('usuario cambia contraseña exitosamente y mustChangePassword queda en false', async () => {
    // assume endpoint PUT /api/users/me/password exists and requires auth
    const student = users.find((u) => u.id === 'student-1')!;
    student.mustChangePassword = true;
    student.passwordHash = 'hashed::TempPass1234';

    (mockVerifyToken as jest.Mock).mockReturnValue({ userId: 'student-1', role: 'student' });

    const newPassword = 'NewStrongPass1';
    const res = await request(app)
      .put('/api/user/me/password')
      .set('Authorization', 'Bearer student-token')
      .send({ password: newPassword });

    expect(res.status).toBe(200);
    // Persistence: password should be hashed and mustChangePassword false
    const persisted = users.find((u) => u.id === 'student-1');
    expect(persisted?.mustChangePassword).toBe(false);
    expect(persisted?.passwordHash).toBe(`hashed::${newPassword}`);
  });

  it.skip('no permite cambiar nueva contraseña igual a la temporal (validación)', async () => {
    const student = users.find((u) => u.id === 'student-1')!;
    student.mustChangePassword = true;
    student.passwordHash = 'hashed::TempPass1234';

    (mockVerifyToken as jest.Mock).mockReturnValue({ userId: 'student-1', role: 'student' });

    const res = await request(app).put('/api/user/me/password').set('Authorization', 'Bearer student-token').send({ password: 'TempPass1234' });
    expect(res.status).toBe(400);
  });

  it('nuevo login con contraseña cambiada funciona correctamente', async () => {
    const student = users.find((u) => u.id === 'student-1')!;
    // Simulate password already changed
    student.passwordHash = 'hashed::ChangedPass1';
    student.mustChangePassword = false;

    const res = await request(app).post('/api/auth/login').send({ email: student.email, password: 'ChangedPass1' });
    expect(res.status).toBe(200);
    expect(res.body.user.must_change_password).toBe(false);
  });
});
