import request from 'supertest';
import jwt from 'jsonwebtoken';
import { beforeAll, beforeEach, afterEach, afterAll, describe, it, expect, vi as jest } from 
'vitest';
import app from '../../src/app';
import prisma from '../../src/config/database';

const JWT_SECRET = process.env.JWT_SECRET ?? 'test-jwt-secret';

type CreatedUser = { id: string; email: string; role: string; passwordHash: string };
type CreatedGroup = { id: string; name: string };

const connectPrisma = async () => {
  try {
    await prisma.$connect();
  } catch (err) {}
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
      role: (overrides.role as any) ?? 'student',
      passwordHash: overrides.passwordHash ?? 'hashed-pass',
    },
  });

  return { id: user.id, email: user.email, role: user.role, passwordHash: user.passwordHash };
};

const createGroup = async (name: string): Promise<CreatedGroup> => {
  const group = await prisma.group.create({
    data: {
      name,
      description: 'Test Description',
    },
  });
  return { id: group.id, name: group.name };
};

const tokenFor = (user: { id: string; email?: string; role?: string }) => {
  return jwt.sign(
    {
      userId: user.id,
      username: user.email ?? user.id,
      email: user.email ?? `${user.id}@example.org`,
      role: user.role ?? 'student',
      must_change_password: false,
    },
    JWT_SECRET,
    { algorithm: 'HS256', expiresIn: '8h' }
  );
};

describe('Groups - Integration', () => {
  let admin: CreatedUser;
  let teacher: CreatedUser;
  let student1: CreatedUser;
  let adminToken: string;
  let teacherToken: string;
  let studentToken: string;

  beforeAll(async () => {
    process.env.JWT_SECRET = JWT_SECRET;
    await connectPrisma();
  });

  beforeEach(async () => {
    await clearDb();
    admin = await createUser({ role: 'admin', email: 'admin@test.local' });
    teacher = await createUser({ role: 'teacher', email: 'teacher@test.local' });
    student1 = await createUser({ role: 'student', email: 'student1@test.local' });

    adminToken = tokenFor(admin);
    teacherToken = tokenFor(teacher);
    studentToken = tokenFor(student1);
  });

  afterEach(async () => {
    await clearDb();
    jest.clearAllTimers && jest.clearAllTimers();
  });

  afterAll(async () => {
    await clearDb();
    await prisma.$disconnect();
  });

  describe('Creación de grupos', () => {
    it('Crea un grupo exitosamente (201 Created)', async () => {
      const payload = { name: 'Grupo A', description: 'Descripción de A' };
      const res = await request(app).post('/api/groups').set('Authorization', `Bearer ${adminToken}`).send(payload);

      expect(res.status).toBe(201);
      expect(res.body.success).toBe(true);
      expect(res.body.data).toHaveProperty('id');
      expect(res.body.data.name).toBe(payload.name);

      const auditLog = await prisma.auditLog.findFirst({
        where: { targetType: 'group', actionType: 'CREATE', actorUserId: admin.id }
      });
      expect(auditLog).toBeDefined();
    });

    it('Rechazo por intentar crear un grupo con el mismo nombre (409 Conflict)', async () => {
      await createGroup('Grupo B');
      const res = await request(app).post('/api/groups').set('Authorization', `Bearer ${adminToken}`).send({
        name: 'Grupo B'
      });

      expect(res.status).toBe(409);
      expect(res.body.error).toHaveProperty('message');
      expect(res.body.error).toHaveProperty('code');
      expect(res.body.error).toHaveProperty('details');
    });

    it('Rechaza creación con payload incompleto/inválido (400 Bad Request)', async () => {
      const res = await request(app).post('/api/groups').set('Authorization', `Bearer ${adminToken}`).send({
        description: 'Falta nombre'
      });

      expect(res.status).toBe(400);
      expect(res.body.error.message).toMatch(/Error(es)? de validación/);
      expect(res.body.error.code).toBe('VALIDATION_ERROR');
      expect(Array.isArray(res.body.error.details)).toBe(true);
    });

    it('Rechaza petición sin autenticación (401 Unauthorized)', async () => {
      const res = await request(app).post('/api/groups').send({ name: 'Grupo C' });
      expect(res.status).toBe(401);
    });
  });

  describe('Obtención de grupos', () => {
    it('Obtención de grupo existente (200 OK)', async () => {
      const group = await createGroup('Grupo D');
      const res = await request(app).get(`/api/groups/${group.id}`).set('Authorization', `Bearer ${adminToken}`);

      expect(res.status).toBe(200);
      expect(res.body.data.name).toBe('Grupo D');
    });
  });

  describe('Actualización de grupos', () => {
    it('Actualización de grupo exitosa (200 OK)', async () => {
      const group = await createGroup('Grupo E');
      const res = await request(app).put(`/api/groups/${group.id}`).set('Authorization', `Bearer ${adminToken}`).send({
        name: 'Grupo E Updated',
        description: 'Updated'
      });

      expect(res.status).toBe(200);
      expect(res.body.data.name).toBe('Grupo E Updated');

      const auditLog = await prisma.auditLog.findFirst({
        where: { targetType: 'group', actionType: 'UPDATE', actorUserId: admin.id, targetId: group.id }
      });
      expect(auditLog).toBeDefined();
    });

    it('Actualización con campos inválidos (400 Bad Request)', async () => {
      const group = await createGroup('Grupo F');
      const res = await request(app).put(`/api/groups/${group.id}`).set('Authorization', `Bearer ${adminToken}`).send({
        name: ''
      });

      expect(res.status).toBe(400);
      expect(res.body.error.message).toBeTruthy();
    });
  });

  describe('Eliminación de grupos', () => {
    it('Eliminación de grupo vacío (200 OK o 204 No Content)', async () => {
      const group = await createGroup('Grupo G');
      const res = await request(app).delete(`/api/groups/${group.id}`).set('Authorization', `Bearer ${adminToken}`);

      expect([200, 204]).toContain(res.status);

      const auditLog = await prisma.auditLog.findFirst({
        where: { targetType: 'group', actionType: 'DELETE', actorUserId: admin.id, targetId: group.id }
      });
      expect(auditLog).toBeDefined();
    });

    it('Rechazo de eliminación de grupo con miembros (409 Conflict)', async () => {
      const group = await createGroup('Grupo H');
      await prisma.groupMembership.create({ data: { groupId: group.id, userId: student1.id } });

      const res = await request(app).delete(`/api/groups/${group.id}`).set('Authorization', `Bearer ${adminToken}`);

      expect(res.status).toBe(409);
      expect(res.body.error.message).toBeTruthy();
    });
  });

  describe('Gestión de miembros', () => {
    let group: CreatedGroup;
    beforeEach(async () => {
      group = await createGroup('Grupo Miembros');
    });

    it('Adición de miembro al grupo (201 Created)', async () => {
      const res = await request(app).post(`/api/groups/${group.id}/members`).set('Authorization', `Bearer ${adminToken}`).send({
        userId: student1.id
      });

      expect(res.status).toBe(201);
      
      const auditLog = await prisma.auditLog.findFirst({
        where: { targetType: 'group', actionType: 'UPDATE', actorUserId: admin.id }
      });
      expect(auditLog).toBeDefined();
      expect(auditLog?.detailsJson).toMatchObject(expect.objectContaining({ action: 'add_member' }));
    });

    it('Rechazo de adición de miembro duplicado (409 Conflict)', async () => {
      await prisma.groupMembership.create({ data: { groupId: group.id, userId: student1.id } });
      const res = await request(app).post(`/api/groups/${group.id}/members`).set('Authorization', `Bearer ${adminToken}`).send({
        userId: student1.id
      });

      expect(res.status).toBe(409);
      expect(res.body.error.message).toBeTruthy();
    });

    it('Remoción de miembro existente (200 OK o 204 No Content)', async () => {
      await prisma.groupMembership.create({ data: { groupId: group.id, userId: student1.id } });
      const res = await request(app).delete(`/api/groups/${group.id}/members/${student1.id}`).set('Authorization', `Bearer ${adminToken}`);

      expect([200, 204]).toContain(res.status);

      const auditLog = await prisma.auditLog.findFirst({
        where: { targetType: 'group', actionType: 'UPDATE', actorUserId: admin.id }
      });
      expect(auditLog).toBeDefined();
      expect(auditLog?.detailsJson).toMatchObject(expect.objectContaining({ action: 'remove_member' }));
    });

    it('Rechazo de remoción de miembro no existente (404 Not Found)', async () => {
      const res = await request(app).delete(`/api/groups/${group.id}/members/${student1.id}`).set('Authorization', `Bearer ${adminToken}`);
      expect(res.status).toBe(404);
    });

    it('Listado de miembros del grupo (200 OK)', async () => {
      await prisma.groupMembership.create({ data: { groupId: group.id, userId: student1.id } });
      const res = await request(app).get(`/api/groups/${group.id}/members`).set('Authorization', `Bearer ${adminToken}`);

      expect(res.status).toBe(200);
      expect(res.body.data.data).toBeInstanceOf(Array);
      expect(res.body.data.data.length).toBeGreaterThan(0);
      expect(res.body.data.data[0].user).toHaveProperty('id');
    });
  });

  describe('Autorización', () => {
    it('Validación de permisos (solo admin puede crear - teacher no)', async () => {
      const res = await request(app).post('/api/groups').set('Authorization', `Bearer ${teacherToken}`).send({
        name: 'Grupo I'
      });
      expect(res.status).toBe(403);
    });

    it('Validación de permisos (solo admin puede actualizar/eliminar - teacher no)', async () => {
      const group = await createGroup('Grupo Auth');
      
      const updateRes = await request(app).put(`/api/groups/${group.id}`).set('Authorization', `Bearer ${teacherToken}`).send({
        name: 'Grupo Modificado'
      });
      expect(updateRes.status).toBe(403);

      const deleteRes = await request(app).delete(`/api/groups/${group.id}`).set('Authorization', `Bearer ${teacherToken}`);
      expect(deleteRes.status).toBe(403);
    });
  });
});
