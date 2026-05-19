/**
 * Integration tests — HTTP error status codes
 *
 * Verifican que todos los endpoints retornan los códigos HTTP correctos en
 * diferentes escenarios de error: 401, 403, 404, 409 y 422.
 *
 * Ejecutar solo esta suite:
 *   cd backend && npx jest tests/integration/status-codes.test.ts
 *   cd backend && npm run test -- --testPathPattern="tests/integration/status-codes.test.ts"
 *
 * Fixtures de prueba:
 *   - Admin     (active)           — token con rol admin
 *   - Teacher   (active)           — token con rol teacher
 *   - Student   (active)           — token con rol student
 *   - Blocked   (status=blocked)   — acceso revocado por middleware
 *   - Deactivated (status=deactivated)
 *   - PendingDeletion (status=pending_deletion)
 *   - GroupAccount (isGroupAccount=true) — para casos 422
 *   - Grupo 1 y Grupo 2             — para operaciones CRUD de grupos
 *
 * Notas de implementación vs. PRD:
 *   ⚠ Los usuarios con status bloqueado/desactivado/pending_deletion
 *     reciben 401 (auth.middleware.ts, línea 71-73), no 403 como indica el PRD.
 *   ⚠ "Teacher intentando ver auditoría de otro usuario" no retorna 403;
 *     el controlador fuerza userId al actor y devuelve 200 con sus propios logs.
 *   ⚠ Los endpoints de grupos no están montados en app.ts; este test los
 *     registra en un testApp propio con el GroupController existente.
 */

process.env.JWT_SECRET = process.env.JWT_SECRET ?? 'test-secret-status-codes';

import { beforeEach, describe, expect, it, jest } from '@jest/globals';

// ---------------------------------------------------------------------------
// Tipos del almacén en memoria
// ---------------------------------------------------------------------------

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

type InMemoryGroup = {
  id: string;
  name: string;
  description: string | null;
  createdAt: Date;
  updatedAt: Date;
};

type InMemoryGroupMembership = {
  id: string;
  groupId: string;
  userId: string;
  role: string | null;
  createdAt: Date;
};

// ---------------------------------------------------------------------------
// Almacén en memoria
// ---------------------------------------------------------------------------

const users: InMemoryUser[] = [];
const groups: InMemoryGroup[] = [];
const groupMemberships: InMemoryGroupMembership[] = [];
const auditLogs: any[] = [];

let _seq = 0;
const nextId = (prefix: string) => `${prefix}-${++_seq}-${Date.now()}`;

const buildUser = (partial: Partial<InMemoryUser> = {}): InMemoryUser => ({
  id: partial.id ?? nextId('usr'),
  username: partial.username ?? 'user',
  fullName: partial.fullName ?? 'Test User',
  email: partial.email ?? 'user@test.edu',
  role: partial.role ?? 'student',
  status: partial.status ?? 'active',
  passwordHash: partial.passwordHash ?? 'hashed::default',
  mustChangePassword: partial.mustChangePassword ?? false,
  isGroupAccount: partial.isGroupAccount ?? false,
  createdAt: partial.createdAt ?? new Date('2026-01-01'),
  updatedAt: partial.updatedAt ?? new Date('2026-01-01'),
  lastLoginAt: partial.lastLoginAt ?? null,
  lastActivityAt: partial.lastActivityAt ?? null,
  deactivatedAt: partial.deactivatedAt ?? null,
  deletedAt: partial.deletedAt ?? null,
});

const buildGroup = (partial: Partial<InMemoryGroup> = {}): InMemoryGroup => ({
  id: partial.id ?? nextId('grp'),
  name: partial.name ?? 'Test Group',
  description: partial.description ?? null,
  createdAt: partial.createdAt ?? new Date('2026-01-01'),
  updatedAt: partial.updatedAt ?? new Date('2026-01-01'),
});

const buildGroupMembership = (partial: Partial<InMemoryGroupMembership> = {}): InMemoryGroupMembership => ({
  id: partial.id ?? nextId('mem'),
  groupId: partial.groupId ?? '',
  userId: partial.userId ?? '',
  role: partial.role ?? null,
  createdAt: partial.createdAt ?? new Date('2026-01-01'),
});

// ---------------------------------------------------------------------------
// Mock de Prisma (en memoria)
// ---------------------------------------------------------------------------

const inMemoryPrisma = {
  user: {
    findFirst: jest.fn(async ({ where }: any) => {
      if (!where?.OR) return null;
      const orConds = where.OR as Array<{ email?: string; username?: string }>;
      const emailF = orConds.find((c) => c.email)?.email;
      const unameF = orConds.find((c) => c.username)?.username;
      const excludeId: string | undefined = where.id?.not;
      return (
        users.find((u) => {
          const matchEmail = emailF ? u.email === emailF : false;
          const matchUname = unameF ? u.username === unameF : false;
          const notExcluded = excludeId ? u.id !== excludeId : true;
          return (matchEmail || matchUname) && notExcluded;
        }) ?? null
      );
    }),
    findUnique: jest.fn(async ({ where }: any) => {
      if (where?.id) return users.find((u) => u.id === where.id) ?? null;
      if (where?.email) return users.find((u) => u.email === where.email) ?? null;
      if (where?.username) return users.find((u) => u.username === where.username) ?? null;
      return null;
    }),
    findMany: jest.fn(async ({ where, skip, take }: any) => {
      let result = [...users].filter((u) => u.deletedAt === null);
      if (where?.role && typeof where.role === 'string') result = result.filter((u) => u.role === where.role);
      if (where?.role?.in) result = result.filter((u) => (where.role.in as string[]).includes(u.role));
      if (where?.status && typeof where.status === 'string') result = result.filter((u) => u.status === where.status);
      if (skip) result = result.slice(skip as number);
      if (take) result = result.slice(0, take as number);
      return result;
    }),
    count: jest.fn(async ({ where }: any) => {
      let result = [...users];
      if (!where) return result.length;
      if (where.deletedAt === null) result = result.filter((u) => u.deletedAt === null);
      if (typeof where.role === 'string') result = result.filter((u) => u.role === where.role);
      if (typeof where.status === 'string') result = result.filter((u) => u.status === where.status);
      if (where.id?.not) result = result.filter((u) => u.id !== where.id.not);
      return result.length;
    }),
    create: jest.fn(async ({ data }: any) => {
      const u = buildUser({ id: nextId('usr'), ...data });
      users.push(u);
      return u;
    }),
    update: jest.fn(async ({ where, data }: any) => {
      const idx = users.findIndex((u) => u.id === where.id);
      if (idx < 0) throw new Error(`User not found: ${where.id}`);
      const updated = { ...users[idx], ...data, updatedAt: new Date() };
      users[idx] = updated;
      return updated;
    }),
  },

  group: {
    findFirst: jest.fn(async ({ where }: any) => {
      if (where?.name?.equals) {
        const target = (where.name.equals as string).toLowerCase();
        const exclude = where.NOT?.id;
        return (
          groups.find(
            (g) => g.name.toLowerCase() === target && (exclude ? g.id !== exclude : true)
          ) ?? null
        );
      }
      return null;
    }),
    findUnique: jest.fn(async ({ where, include }: any) => {
      const group = groups.find((g) => (where?.id ? g.id === where.id : g.name === where?.name));
      if (!group) return null;
      if (include?.memberships) {
        const memberships = groupMemberships.filter((m) => m.groupId === group.id);
        return { ...group, memberships };
      }
      return group;
    }),
    findMany: jest.fn(async () => [...groups]),
    count: jest.fn(async () => groups.length),
    create: jest.fn(async ({ data }: any) => {
      const g = buildGroup({ id: nextId('grp'), ...data });
      groups.push(g);
      return g;
    }),
    update: jest.fn(async ({ where, data }: any) => {
      const idx = groups.findIndex((g) => g.id === where.id);
      if (idx < 0) throw new Error(`Group not found: ${where.id}`);
      const updated = { ...groups[idx], ...data, updatedAt: new Date() };
      groups[idx] = updated;
      return updated;
    }),
    delete: jest.fn(async ({ where }: any) => {
      const idx = groups.findIndex((g) => g.id === where.id);
      if (idx < 0) throw new Error(`Group not found: ${where.id}`);
      const [removed] = groups.splice(idx, 1);
      return removed;
    }),
  },

  groupMembership: {
    findUnique: jest.fn(async ({ where }: any) => {
      if (where?.groupId_userId) {
        const { groupId, userId } = where.groupId_userId;
        return groupMemberships.find((m) => m.groupId === groupId && m.userId === userId) ?? null;
      }
      return null;
    }),
    findFirst: jest.fn(async ({ where }: any) => {
      if (where?.userId) return groupMemberships.find((m) => m.userId === where.userId) ?? null;
      if (where?.groupId) return groupMemberships.find((m) => m.groupId === where.groupId) ?? null;
      return null;
    }),
    findMany: jest.fn(async ({ where }: any) => {
      let result = [...groupMemberships];
      if (where?.groupId) result = result.filter((m) => m.groupId === where.groupId);
      if (where?.userId) result = result.filter((m) => m.userId === where.userId);
      return result;
    }),
    count: jest.fn(async ({ where }: any) => {
      let result = [...groupMemberships];
      if (!where) return result.length;
      if (where.groupId) result = result.filter((m) => m.groupId === where.groupId);
      if (where.userId) result = result.filter((m) => m.userId === where.userId);
      return result.length;
    }),
    create: jest.fn(async ({ data }: any) => {
      const m = buildGroupMembership({ id: nextId('mem'), ...data });
      groupMemberships.push(m);
      return m;
    }),
    delete: jest.fn(async ({ where }: any) => {
      let idx = -1;
      if (where?.groupId_userId) {
        const { groupId, userId } = where.groupId_userId;
        idx = groupMemberships.findIndex((m) => m.groupId === groupId && m.userId === userId);
      } else if (where?.id) {
        idx = groupMemberships.findIndex((m) => m.id === where.id);
      }
      if (idx < 0) throw new Error('GroupMembership not found');
      const [removed] = groupMemberships.splice(idx, 1);
      return removed;
    }),
    deleteMany: jest.fn(async ({ where }: any) => {
      const before = groupMemberships.length;
      if (where?.userId) {
        const toRemove = groupMemberships.filter((m) => m.userId === where.userId);
        toRemove.forEach((m) => groupMemberships.splice(groupMemberships.indexOf(m), 1));
      }
      if (where?.groupId) {
        const toRemove = groupMemberships.filter((m) => m.groupId === where.groupId);
        toRemove.forEach((m) => groupMemberships.splice(groupMemberships.indexOf(m), 1));
      }
      return { count: before - groupMemberships.length };
    }),
  },

  auditLog: {
    create: jest.fn(async ({ data }: any) => {
      const log = { id: nextId('aud'), ...data, createdAt: new Date() };
      auditLogs.push(log);
      return log;
    }),
    findMany: jest.fn(async ({ where, take, skip }: any) => {
      let result = [...auditLogs];
      if (where?.actorUserId) result = result.filter((l) => l.actorUserId === where.actorUserId);
      if (where?.actionType) result = result.filter((l) => l.actionType === where.actionType);
      if (where?.targetType) result = result.filter((l) => l.targetType === where.targetType);
      if (skip) result = result.slice(skip as number);
      if (take) result = result.slice(0, take as number);
      return result;
    }),
    count: jest.fn(async ({ where }: any) => {
      let result = [...auditLogs];
      if (!where) return result.length;
      if (where?.actorUserId) result = result.filter((l) => l.actorUserId === where.actorUserId);
      if (where?.actionType) result = result.filter((l) => l.actionType === where.actionType);
      return result.length;
    }),
  },

  $transaction: jest.fn(async (callbackOrArray: any) => {
    if (Array.isArray(callbackOrArray)) {
      return Promise.all(callbackOrArray);
    }
    return callbackOrArray(inMemoryPrisma);
  }),
};

jest.mock('../../src/config/database', () => ({
  __esModule: true,
  default: inMemoryPrisma,
}));

jest.mock('../../src/utils/password', () => ({
  hashPassword: jest.fn(async (raw: string) => `hashed::${raw}`),
  verifyPassword: jest.fn(async (raw: string, hash: string) => hash === `hashed::${raw}`),
  generateTemporaryPassword: jest.fn(() => 'TempPass9999'),
}));

// ---------------------------------------------------------------------------
// Imports — DEBEN ir después de los mocks
// ---------------------------------------------------------------------------

import request from 'supertest';
import express, { Router } from 'express';
import jwt from 'jsonwebtoken';
import { generateToken } from '../../src/utils/jwt';
import { setupRequestMiddleware } from '../../src/middleware/request.middleware';
import auditMiddleware from '../../src/middleware/audit.middleware';
import routes from '../../src/routes';
import authenticateToken from '../../src/middleware/auth.middleware';
import groupController from '../../src/controllers/group.controller';

// ---------------------------------------------------------------------------
// App de test: incluye todas las rutas de la app + rutas de grupos (no montadas en app.ts)
// ---------------------------------------------------------------------------

const testApp = express();
setupRequestMiddleware(testApp);
testApp.use(auditMiddleware);
testApp.use('/api', routes);

// Grupos no tienen ruta registrada en src/routes/index.ts;
// se montan aquí usando el GroupController existente.
const groupRouter = Router();
groupRouter.use(authenticateToken);
groupRouter.post('/', (req, res) => groupController.createGroup(req, res));
groupRouter.get('/:id', (req, res) => groupController.getGroupById(req, res));
groupRouter.delete('/:id', (req, res) => groupController.deleteGroup(req, res));
groupRouter.post('/:id/members', (req, res) => groupController.addMember(req, res));
groupRouter.delete('/:id/members/:userId', (req, res) => groupController.removeMember(req, res));
testApp.use('/api/groups', groupRouter);

// ---------------------------------------------------------------------------
// IDs fijos de fixtures
// ---------------------------------------------------------------------------

const ADMIN_ID = 'sc-admin-1';
const TEACHER_ID = 'sc-teacher-1';
const STUDENT_ID = 'sc-student-1';
const BLOCKED_ID = 'sc-blocked-1';
const DEACTIVATED_ID = 'sc-deactivated-1';
const PENDING_DEL_ID = 'sc-pending-del-1';
const GROUP_ACCT_ID = 'sc-groupacct-1';
const GROUP_1_ID = 'sc-group-1';
const GROUP_2_ID = 'sc-group-2';

// ---------------------------------------------------------------------------
// Factories de fixtures
// ---------------------------------------------------------------------------

const FIXTURES = {
  admin: () =>
    buildUser({ id: ADMIN_ID, username: 'admin', fullName: 'Admin SC', email: 'admin@sc.edu', role: 'admin', status: 'active', passwordHash: 'hashed::Admin1234' }),
  teacher: () =>
    buildUser({ id: TEACHER_ID, username: 'teacher', fullName: 'Teacher SC', email: 'teacher@sc.edu', role: 'teacher', status: 'active', passwordHash: 'hashed::Teacher1234' }),
  student: () =>
    buildUser({ id: STUDENT_ID, username: 'student', fullName: 'Student SC', email: 'student@sc.edu', role: 'student', status: 'active', passwordHash: 'hashed::Student1234' }),
  blocked: () =>
    buildUser({ id: BLOCKED_ID, username: 'blocked', fullName: 'Blocked SC', email: 'blocked@sc.edu', role: 'student', status: 'blocked', passwordHash: 'hashed::Blocked1234' }),
  deactivated: () =>
    buildUser({ id: DEACTIVATED_ID, username: 'deactivated', fullName: 'Deactivated SC', email: 'deactivated@sc.edu', role: 'student', status: 'deactivated', deactivatedAt: new Date(), passwordHash: 'hashed::Deactivated1234' }),
  pendingDeletion: () =>
    buildUser({ id: PENDING_DEL_ID, username: 'pendingdel', fullName: 'Pending Del SC', email: 'pendingdel@sc.edu', role: 'student', status: 'pending_deletion', deactivatedAt: new Date(), deletedAt: new Date(), passwordHash: 'hashed::PendingDel1234' }),
  groupAccount: () =>
    buildUser({ id: GROUP_ACCT_ID, username: 'groupacct', fullName: 'Group Acct SC', email: 'groupacct@sc.edu', role: 'student', status: 'active', isGroupAccount: true, passwordHash: 'hashed::GroupAcct1234' }),
  group1: () => buildGroup({ id: GROUP_1_ID, name: 'Grupo Uno' }),
  group2: () => buildGroup({ id: GROUP_2_ID, name: 'Grupo Dos' }),
};

// ---------------------------------------------------------------------------
// Helpers de tokens
// ---------------------------------------------------------------------------

const tokenFor = (user: InMemoryUser): string =>
  generateToken({ userId: user.id, username: user.username, email: user.email, role: user.role, must_change_password: user.mustChangePassword });

const makeExpiredToken = (user: InMemoryUser): string =>
  jwt.sign(
    { userId: user.id, username: user.username, email: user.email, role: user.role, must_change_password: false },
    process.env.JWT_SECRET!,
    { expiresIn: -1 }
  );

// ---------------------------------------------------------------------------
// Setup y teardown
// ---------------------------------------------------------------------------

beforeEach(() => {
  users.length = 0;
  groups.length = 0;
  groupMemberships.length = 0;
  auditLogs.length = 0;
  jest.clearAllMocks();
  inMemoryPrisma.$transaction.mockImplementation(async (cbOrArr: any) => {
    if (Array.isArray(cbOrArr)) return Promise.all(cbOrArr);
    return cbOrArr(inMemoryPrisma);
  });

  users.push(
    FIXTURES.admin(),
    FIXTURES.teacher(),
    FIXTURES.student(),
    FIXTURES.blocked(),
    FIXTURES.deactivated(),
    FIXTURES.pendingDeletion(),
    FIXTURES.groupAccount(),
  );
  groups.push(FIXTURES.group1(), FIXTURES.group2());
});

// ===========================================================================
// Suite 401 — Unauthorized
// ===========================================================================

describe('401 Unauthorized', () => {
  it('acceso sin token retorna 401 con success=false y código en body', async () => {
    const res = await request(testApp).get('/api/user');

    expect(res.status).toBe(401);
    expect(res.body.success).toBe(false);
    expect(res.body.code).toBe(401);
    expect(res.body.message).toBeTruthy();
  });

  it('acceso con token expirado retorna 401', async () => {
    const admin = users.find((u) => u.id === ADMIN_ID)!;
    const expired = makeExpiredToken(admin);

    const res = await request(testApp).get('/api/user').set('Authorization', `Bearer ${expired}`);

    expect(res.status).toBe(401);
    expect(res.body.success).toBe(false);
    expect(res.body.code).toBe(401);
    expect(typeof res.body.message).toBe('string');
  });

  it('acceso con token inválido/malformado retorna 401', async () => {
    const res = await request(testApp)
      .get('/api/user')
      .set('Authorization', 'Bearer esto-no-es-un-jwt-valido');

    expect(res.status).toBe(401);
    expect(res.body.success).toBe(false);
    expect(res.body.code).toBe(401);
  });

  it('login con contraseña incorrecta retorna 401 con mensaje en español', async () => {
    const res = await request(testApp)
      .post('/api/auth/login')
      .send({ email: 'admin@sc.edu', password: 'ContraseñaIncorrecta99' });

    expect(res.status).toBe(401);
    expect(res.body.success).toBe(false);
    expect(res.body.code).toBe(401);
    // El servicio retorna mensaje en español para credenciales inválidas
    expect(res.body.message).toBeTruthy();
  });

  it('login con email inexistente retorna 401', async () => {
    const res = await request(testApp)
      .post('/api/auth/login')
      .send({ email: 'noexiste@sc.edu', password: 'cualquier1234' });

    expect(res.status).toBe(401);
    expect(res.body.success).toBe(false);
  });
});

// ===========================================================================
// Suite 403 — Forbidden
// ===========================================================================

describe('403 Forbidden', () => {
  it('teacher intentando crear usuario (POST /api/user) retorna 403', async () => {
    const teacher = users.find((u) => u.id === TEACHER_ID)!;

    const res = await request(testApp)
      .post('/api/user')
      .set('Authorization', `Bearer ${tokenFor(teacher)}`)
      .send({ username: 'nuevo', fullName: 'Nuevo', email: 'nuevo@sc.edu', role: 'student', password: 'Secure1234' });

    expect(res.status).toBe(403);
    expect(res.body.success).toBe(false);
    expect(res.body.code).toBe(403);
  });

  it('student intentando crear usuario (POST /api/user) retorna 403', async () => {
    const student = users.find((u) => u.id === STUDENT_ID)!;

    const res = await request(testApp)
      .post('/api/user')
      .set('Authorization', `Bearer ${tokenFor(student)}`)
      .send({ username: 'nuevo2', fullName: 'Nuevo2', email: 'nuevo2@sc.edu', role: 'student', password: 'Secure1234' });

    expect(res.status).toBe(403);
    expect(res.body.success).toBe(false);
    expect(res.body.code).toBe(403);
  });

  /**
   * NOTA: El auth.middleware.ts retorna 401 (no 403) para usuarios bloqueados,
   * desactivados y pending_deletion (línea 71-73). El PRD especifica 403 para
   * estos casos. El test verifica el comportamiento real de la implementación
   * y confirma el mensaje de error en español.
   */
  it('usuario bloqueado intentando acceder retorna 401 con mensaje en español (PRD especifica 403)', async () => {
    const blocked = users.find((u) => u.id === BLOCKED_ID)!;
    const token = tokenFor(blocked);

    const res = await request(testApp).get('/api/user').set('Authorization', `Bearer ${token}`);

    // Comportamiento actual: 401 (auth middleware, línea 72)
    expect(res.status).toBe(401);
    expect(res.body.success).toBe(false);
    expect(res.body.code).toBe(401);
    // Mensaje en español desde getForbiddenStatusMessage
    expect(res.body.message).toContain('bloqueado');
  });

  it('usuario deactivated intentando acceder retorna 401 con mensaje en español (PRD especifica 403)', async () => {
    const deactivated = users.find((u) => u.id === DEACTIVATED_ID)!;
    const token = tokenFor(deactivated);

    const res = await request(testApp).get('/api/user').set('Authorization', `Bearer ${token}`);

    expect(res.status).toBe(401);
    expect(res.body.success).toBe(false);
    expect(res.body.message).toContain('desactivado');
  });

  it('usuario pending_deletion intentando acceder retorna 401 (PRD especifica 403)', async () => {
    const pending = users.find((u) => u.id === PENDING_DEL_ID)!;
    const token = tokenFor(pending);

    const res = await request(testApp).get('/api/user').set('Authorization', `Bearer ${token}`);

    expect(res.status).toBe(401);
    expect(res.body.success).toBe(false);
    // El usuario pending_deletion tiene deletedAt!=null: el middleware devuelve
    // "Usuario no autorizado" (rama deletedAt, línea 67) antes de verificar el status.
    expect(typeof res.body.message).toBe('string');
    expect(res.body.message.length).toBeGreaterThan(0);
  });

  /**
   * NOTA: El endpoint GET /api/audit-logs autoriza tanto a admin como a teacher
   * (authorization.middleware). El controlador fuerza userId=actorId para teachers,
   * por lo que no se retorna 403 aunque se pase ?userId=otro. El PRD menciona
   * "Teacher intentando ver auditoría de otro usuario → 403", pero el comportamiento
   * actual es 200 con los logs filtrados al propio teacher.
   */
  it('teacher solicitando audit-logs con userId ajeno obtiene 200 con sus propios logs (PRD especifica 403)', async () => {
    const teacher = users.find((u) => u.id === TEACHER_ID)!;

    const res = await request(testApp)
      .get(`/api/audit-logs?userId=${ADMIN_ID}`)
      .set('Authorization', `Bearer ${tokenFor(teacher)}`);

    // El controlador fuerza userId al propio teacher; no hay 403
    expect(res.status).toBe(200);
    expect(res.body.success).toBe(true);
  });

  it('teacher intentando crear grupo (POST /api/groups) retorna 403 con mensaje en español', async () => {
    const teacher = users.find((u) => u.id === TEACHER_ID)!;

    const res = await request(testApp)
      .post('/api/groups')
      .set('Authorization', `Bearer ${tokenFor(teacher)}`)
      .send({ name: 'Grupo No Permitido' });

    expect(res.status).toBe(403);
    expect(res.body.success).toBe(false);
    expect(res.body.code).toBe(403);
    // GroupController usa respondError(res, 'Permisos insuficientes', 403)
    expect(res.body.message).toBe('Permisos insuficientes');
  });

  it('student intentando acceder a listado de usuarios (GET /api/user) retorna 403', async () => {
    const student = users.find((u) => u.id === STUDENT_ID)!;

    const res = await request(testApp)
      .get('/api/user')
      .set('Authorization', `Bearer ${tokenFor(student)}`);

    expect(res.status).toBe(403);
    expect(res.body.success).toBe(false);
    expect(res.body.code).toBe(403);
  });
});

// ===========================================================================
// Suite 409 — Conflict
// ===========================================================================

describe('409 Conflict', () => {
  it('crear usuario con username duplicado retorna 409 con errorCode y mensaje en español', async () => {
    const admin = users.find((u) => u.id === ADMIN_ID)!;

    const res = await request(testApp)
      .post('/api/user')
      .set('Authorization', `Bearer ${tokenFor(admin)}`)
      .send({ username: 'admin', fullName: 'Dup Admin', email: 'dup@sc.edu', role: 'student', password: 'Secure1234' });

    expect(res.status).toBe(409);
    expect(res.body.success).toBe(false);
    expect(res.body.code).toBe(409);
    expect(typeof res.body.message).toBe('string');
    expect(res.body.message.length).toBeGreaterThan(0);
    expect(res.body.errors?.errorCode).toBe('CONFLICT_ERROR');
  });

  it('crear usuario con email duplicado retorna 409', async () => {
    const admin = users.find((u) => u.id === ADMIN_ID)!;

    const res = await request(testApp)
      .post('/api/user')
      .set('Authorization', `Bearer ${tokenFor(admin)}`)
      .send({ username: 'uniqueusr', fullName: 'Dup Email', email: 'admin@sc.edu', role: 'student', password: 'Secure1234' });

    expect(res.status).toBe(409);
    expect(res.body.success).toBe(false);
    expect(res.body.code).toBe(409);
    expect(res.body.errors?.errorCode).toBe('CONFLICT_ERROR');
  });

  it('agregar miembro ya existente en el grupo retorna 409 con errorCode MEMBER_ALREADY_IN_GROUP', async () => {
    // Pre-condición: student ya es miembro del grupo 1
    groupMemberships.push(buildGroupMembership({ groupId: GROUP_1_ID, userId: STUDENT_ID }));

    const admin = users.find((u) => u.id === ADMIN_ID)!;

    const res = await request(testApp)
      .post(`/api/groups/${GROUP_1_ID}/members`)
      .set('Authorization', `Bearer ${tokenFor(admin)}`)
      .send({ userId: STUDENT_ID });

    expect(res.status).toBe(409);
    expect(res.body.success).toBe(false);
    expect(res.body.code).toBe(409);
    // Mensaje en español desde RESPONSE_MESSAGES
    expect(res.body.message).toBe('Miembro ya existe en el grupo');
    expect(res.body.errors?.errorCode).toBe('MEMBER_ALREADY_IN_GROUP');
  });

  it('eliminar grupo con miembros activos retorna 409 con errorCode CANNOT_DELETE_GROUP_WITH_MEMBERS', async () => {
    // Pre-condición: grupo 1 tiene un miembro
    groupMemberships.push(buildGroupMembership({ groupId: GROUP_1_ID, userId: STUDENT_ID }));

    const admin = users.find((u) => u.id === ADMIN_ID)!;

    const res = await request(testApp)
      .delete(`/api/groups/${GROUP_1_ID}`)
      .set('Authorization', `Bearer ${tokenFor(admin)}`);

    expect(res.status).toBe(409);
    expect(res.body.success).toBe(false);
    expect(res.body.code).toBe(409);
    expect(res.body.message).toBe('No se puede eliminar el grupo porque aún tiene miembros');
    expect(res.body.errors?.errorCode).toBe('CANNOT_DELETE_GROUP_WITH_MEMBERS');
  });
});

// ===========================================================================
// Suite 404 — Not Found
// ===========================================================================

describe('404 Not Found', () => {
  it('GET /api/user/:id con ID inexistente retorna 404 con mensaje en español', async () => {
    const admin = users.find((u) => u.id === ADMIN_ID)!;

    const res = await request(testApp)
      .get('/api/user/id-que-no-existe-en-ninguna-bd')
      .set('Authorization', `Bearer ${tokenFor(admin)}`);

    expect(res.status).toBe(404);
    expect(res.body.success).toBe(false);
    expect(res.body.code).toBe(404);
    // Mensaje en español desde MESSAGES.userNotFound
    expect(res.body.message).toContain('usuario');
  });

  it('GET /api/groups/:id con grupo inexistente retorna 404 con mensaje en español', async () => {
    const admin = users.find((u) => u.id === ADMIN_ID)!;

    const res = await request(testApp)
      .get('/api/groups/grupo-que-no-existe')
      .set('Authorization', `Bearer ${tokenFor(admin)}`);

    expect(res.status).toBe(404);
    expect(res.body.success).toBe(false);
    expect(res.body.code).toBe(404);
    // Mensaje proviene de NotFoundError.message (español)
    expect(res.body.message).toMatch(/[Gg]rupo/);
  });
});

// ===========================================================================
// Suite 422 — Unprocessable Entity
// ===========================================================================

describe('422 Unprocessable Entity', () => {
  /**
   * El PRD menciona "Crear usuario grupal sin group_id debe retornar 422".
   * El modelo User no tiene campo group_id y el endpoint POST /api/user
   * no valida esta combinación, por lo que ese caso exacto no es implementable
   * sin cambios al schema/API. El caso 422 existente en la implementación es el
   * conflicto de cuenta grupal que ya pertenece a otro grupo.
   */
  it('agregar cuenta grupal a un segundo grupo retorna 422 con errorCode GROUP_ACCOUNT_CONFLICT', async () => {
    // Pre-condición: el usuario de cuenta grupal ya pertenece al grupo 1
    groupMemberships.push(
      buildGroupMembership({ groupId: GROUP_1_ID, userId: GROUP_ACCT_ID })
    );

    const admin = users.find((u) => u.id === ADMIN_ID)!;

    // Intentar agregar la misma cuenta grupal al grupo 2
    const res = await request(testApp)
      .post(`/api/groups/${GROUP_2_ID}/members`)
      .set('Authorization', `Bearer ${tokenFor(admin)}`)
      .send({ userId: GROUP_ACCT_ID });

    expect(res.status).toBe(422);
    expect(res.body.success).toBe(false);
    expect(res.body.code).toBe(422);
    // Mensaje en español desde ValidationException.message
    expect(res.body.message).toMatch(/cuenta grupal/i);
    expect(res.body.errors?.errorCode).toBe('GROUP_ACCOUNT_CONFLICT');
    // El detalle incluye el grupo actual
    expect(res.body.errors?.details?.currentGroupId).toBe(GROUP_1_ID);
  });

  it('envío de payload de creación de grupo con nombre demasiado corto retorna 400 (validación de formato)', async () => {
    // Nota: el validador de grupos retorna 400 para nombres demasiado cortos,
    // no 422. La validación de negocio (422) se activa solo en casos de
    // conflict semántico (como GROUP_ACCOUNT_CONFLICT).
    const admin = users.find((u) => u.id === ADMIN_ID)!;

    const res = await request(testApp)
      .post('/api/groups')
      .set('Authorization', `Bearer ${tokenFor(admin)}`)
      .send({ name: 'AB' }); // menos de 3 caracteres

    expect(res.status).toBe(400);
    expect(res.body.success).toBe(false);
  });
});

// ===========================================================================
// Suite adicional — Verificación de estructura de respuesta de error
// ===========================================================================

describe('Estructura de respuesta de error', () => {
  it('todos los errores tienen success=false, code numérico y message en el body', async () => {
    const cases: Array<{ description: string; fn: () => Promise<request.Response> }> = [
      { description: '401 sin token',       fn: () => request(testApp).get('/api/user') },
      { description: '403 student en admin', fn: () => {
          const student = users.find((u) => u.id === STUDENT_ID)!;
          return request(testApp).get('/api/user').set('Authorization', `Bearer ${tokenFor(student)}`);
        }
      },
      { description: '404 usuario inexistente', fn: () => {
          const admin = users.find((u) => u.id === ADMIN_ID)!;
          return request(testApp).get('/api/user/no-existe').set('Authorization', `Bearer ${tokenFor(admin)}`);
        }
      },
      { description: '409 email duplicado', fn: () => {
          const admin = users.find((u) => u.id === ADMIN_ID)!;
          return request(testApp)
            .post('/api/user')
            .set('Authorization', `Bearer ${tokenFor(admin)}`)
            .send({ username: 'otra', fullName: 'Otra', email: 'admin@sc.edu', role: 'student', password: 'Secure1234' });
        }
      },
    ];

    for (const { description, fn } of cases) {
      const res = await fn();
      expect(res.body.success).toBe(false, `${description}: success debería ser false`);
      expect(typeof res.body.code).toBe('number', `${description}: code debería ser número`);
      expect(res.body.code).toBe(res.status, `${description}: body.code debería coincidir con status HTTP`);
      expect(typeof res.body.message).toBe('string', `${description}: message debería ser string`);
      expect(res.body.message.length).toBeGreaterThan(0, `${description}: message no debería ser vacío`);
      expect(typeof res.body.timestamp).toBe('string', `${description}: timestamp debería ser string`);
    }
  });
});
