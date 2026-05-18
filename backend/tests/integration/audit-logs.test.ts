import request from 'supertest';
import jwt from 'jsonwebtoken';
import { beforeAll, beforeEach, afterEach, afterAll, describe, it, expect } from '@jest/globals';
import app from '../../../src/app';
import prisma from '../../../src/config/database';
import { logAction } from '../../../src/services/audit.service';

// NOTE: This integration test suite uses a real test database. Configure
// `DATABASE_URL` in your environment to point to a dedicated test database
// and set `JWT_SECRET` before running the suite.

const JWT_SECRET = process.env.JWT_SECRET ?? 'test-jwt-secret';

type CreatedUser = { id: string; email: string; role: string; passwordHash: string };

const connectPrisma = async () => {
  try {
    await prisma.$connect();
  } catch (err) {
    // ignore if already connected
  }
};

const clearDb = async () => {
  await prisma.auditLog.deleteMany();
  await prisma.groupMembership.deleteMany();
  await prisma.group.deleteMany();
  await prisma.user.deleteMany();
};

const createUser = async (overrides: Partial<CreatedUser> = {}): Promise<CreatedUser> => {
  const user = await prisma.user.create({
    data: {
      username: overrides.id ?? `u_${Math.random().toString(36).slice(2, 8)}`,
      fullName: 'Test User',
      email: overrides.email ?? `test+${Math.random().toString(36).slice(2, 8)}@example.org`,
      role: (overrides.role as any) ?? 'teacher',
      passwordHash: overrides.passwordHash ?? 'hashed-pass',
    },
  });

  return { id: user.id, email: user.email, role: user.role, passwordHash: user.passwordHash };
};

const tokenFor = (user: { id: string; email?: string; role?: string }) => {
  return jwt.sign(
    {
      userId: user.id,
      username: user.email ?? user.id,
      email: user.email ?? `${user.id}@example.org`,
      role: user.role ?? 'teacher',
      must_change_password: false,
    },
    JWT_SECRET,
    { algorithm: 'HS256', expiresIn: '8h' }
  );
};

describe('Audit Logs - Integration', () => {
  let admin: CreatedUser;
  let teacher: CreatedUser;
  let other: CreatedUser;

  beforeAll(async () => {
    process.env.JWT_SECRET = JWT_SECRET;
    await connectPrisma();
  });

  beforeEach(async () => {
    await clearDb();
    admin = await createUser({ role: 'admin', email: 'admin@test.local' });
    teacher = await createUser({ role: 'teacher', email: 'teacher@test.local' });
    other = await createUser({ role: 'teacher', email: 'other@test.local' });

    // create deterministic audit logs with fixed timestamps
    const base = new Date('2026-01-01T10:00:00.000Z');

    await prisma.auditLog.createMany({
      data: [
        {
          actor_user_id: admin.id,
          target_type: 'user',
          target_id: other.id,
          action_type: 'CREATE',
          details_json: { event: 'user_create' },
          created_at: new Date(base.getTime() + 1000),
        } as any,
        {
          actor_user_id: teacher.id,
          target_type: 'user',
          target_id: teacher.id,
          action_type: 'LOGIN',
          details_json: { event: 'user_login' },
          created_at: new Date(base.getTime() + 2000),
        } as any,
        {
          actor_user_id: teacher.id,
          target_type: 'group',
          target_id: 'group-1',
          action_type: 'UPDATE',
          details_json: { event: 'group_update' },
          created_at: new Date(base.getTime() + 3000),
        } as any,
        {
          actor_user_id: admin.id,
          target_type: 'user',
          target_id: teacher.id,
          action_type: 'DELETE',
          details_json: { event: 'user_delete' },
          created_at: new Date(base.getTime() + 4000),
        } as any,
      ],
    });
  });

  afterEach(async () => {
    await clearDb();
    jest.clearAllTimers && jest.clearAllTimers();
  });

  afterAll(async () => {
    await clearDb();
    await prisma.$disconnect();
  });

  it('admin can access all audit logs (200 OK)', async () => {
    const token = tokenFor(admin);

    const res = await request(app).get('/api/audit-logs').set('Authorization', `Bearer ${token}`);

    expect(res.status).toBe(200);
    expect(res.body.success).toBe(true);
    expect(res.body.data).toBeDefined();
    expect(res.body.data.total).toBeGreaterThanOrEqual(4);
    expect(Array.isArray(res.body.data.data)).toBe(true);
  });

  it('teacher can access only their own logs', async () => {
    const token = tokenFor(teacher);

    const res = await request(app).get('/api/audit-logs').set('Authorization', `Bearer ${token}`);

    expect(res.status).toBe(200);
    expect(res.body.success).toBe(true);
    const rows = res.body.data.data as Array<Record<string, any>>;
    expect(rows.every((r) => r.actorUserId === teacher.id)).toBe(true);
  });

  it('teacher requesting other user logs does not return other user logs', async () => {
    const token = tokenFor(teacher);

    const res = await request(app)
      .get('/api/audit-logs')
      .query({ userId: other.id })
      .set('Authorization', `Bearer ${token}`);

    // The API forces teachers to their own id; assert they cannot see other user logs
    expect(res.status).toBe(200);
    const rows = res.body.data.data as Array<Record<string, any>>;
    expect(rows.every((r) => r.actorUserId === teacher.id)).toBe(true);
  });

  it('rejects unauthenticated access (401 Unauthorized)', async () => {
    const res = await request(app).get('/api/audit-logs');
    expect(res.status).toBe(401);
    expect(res.body.success).toBe(false);
  });

  it('filters by date range (startDate, endDate)', async () => {
    const token = tokenFor(admin);
    const start = new Date('2026-01-01T10:00:00.000Z').toISOString();
    const end = new Date('2026-01-01T10:00:00.002Z').toISOString();

    const res = await request(app)
      .get('/api/audit-logs')
      .query({ startDate: start, endDate: end })
      .set('Authorization', `Bearer ${token}`);

    expect(res.status).toBe(200);
    const rows = res.body.data.data as Array<Record<string, any>>;
    // should include logs created at +1000 and +2000 ms
    expect(rows.every((r) => new Date(r.createdAt) >= new Date(start) && new Date(r.createdAt) <= new Date(end))).toBe(true);
  });

  it('filters by action type', async () => {
    const token = tokenFor(admin);

    const res = await request(app)
      .get('/api/audit-logs')
      .query({ action: 'LOGIN' })
      .set('Authorization', `Bearer ${token}`);

    expect(res.status).toBe(200);
    const rows = res.body.data.data as Array<Record<string, any>>;
    expect(rows.every((r) => r.actionType === 'LOGIN')).toBe(true);
  });

  it('filters by entity (target_type and target_id)', async () => {
    const token = tokenFor(admin);

    const res = await request(app)
      .get('/api/audit-logs')
      .query({ entityType: 'group', entity: 'group-1' })
      .set('Authorization', `Bearer ${token}`);

    expect(res.status).toBe(200);
    const rows = res.body.data.data as Array<Record<string, any>>;
    expect(rows.every((r) => r.targetType === 'group' && r.targetId === 'group-1')).toBe(true);
  });

  it('paginates correctly (limit, offset) and returns metadata', async () => {
    const token = tokenFor(admin);

    // create extra logs to ensure pagination
    for (let i = 0; i < 15; i++) {
      await prisma.auditLog.create({
        data: {
          actorUserId: admin.id,
          targetType: 'user',
          targetId: `u-${i}`,
          actionType: 'UPDATE',
          detailsJson: { idx: i },
        },
      });
    }

    const res = await request(app)
      .get('/api/audit-logs')
      .query({ limit: 5, offset: 3 })
      .set('Authorization', `Bearer ${token}`);

    expect(res.status).toBe(200);
    expect(res.body.data.limit).toBe(5);
    expect(res.body.data.offset).toBe(3);
    expect(typeof res.body.data.total).toBe('number');
    expect(Array.isArray(res.body.data.data)).toBe(true);
    expect(res.body.data.data.length).toBeLessThanOrEqual(5);
  });

  it('returns records in descending order by timestamp', async () => {
    const token = tokenFor(admin);

    const res = await request(app).get('/api/audit-logs').set('Authorization', `Bearer ${token}`);
    expect(res.status).toBe(200);
    const rows = res.body.data.data as Array<Record<string, any>>;
    for (let i = 1; i < rows.length; i++) {
      const prev = new Date(rows[i - 1].createdAt).getTime();
      const cur = new Date(rows[i].createdAt).getTime();
      expect(prev).toBeGreaterThanOrEqual(cur);
    }
  });

  it('preserves audit logs after target user deletion and keeps actor_user_id', async () => {
    const token = tokenFor(admin);

    // create a target user and a log referencing them
    const target = await createUser({ role: 'student', email: 'target@test.local' });
    await prisma.auditLog.create({
      data: {
        actorUserId: admin.id,
        targetType: 'user',
        targetId: target.id,
        actionType: 'DELETE',
        detailsJson: { event: 'user_delete_preserve' },
      },
    });

    // delete the target user
    await prisma.user.delete({ where: { id: target.id } });

    const res = await request(app).get('/api/audit-logs').set('Authorization', `Bearer ${token}`);
    expect(res.status).toBe(200);
    const found = (res.body.data.data as Array<Record<string, any>>).find((r) => r.targetId === target.id);
    expect(found).toBeDefined();
    expect(found!.actorUserId).toBe(admin.id);
  });

  it('validates response structure (success, data, message, timestamp)', async () => {
    const token = tokenFor(admin);

    const res = await request(app).get('/api/audit-logs').set('Authorization', `Bearer ${token}`);
    expect(res.status).toBe(200);
    expect(res.body).toHaveProperty('success');
    expect(res.body).toHaveProperty('data');
    expect(res.body).toHaveProperty('message');
    expect(res.body).toHaveProperty('timestamp');
  });
});
