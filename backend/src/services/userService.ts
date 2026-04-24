import { Prisma } from '@prisma/client';
import prisma from '../config/database';
import { hashPassword } from '../utils/password';
import { signAccessToken } from '../utils/jwt';

const EMAIL_REGEX = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
type AllowedRole = 'admin' | 'teacher' | 'student';
const ALLOWED_ROLES: AllowedRole[] = ['admin', 'teacher', 'student'];

export interface RegisterUserInput {
  email?: string;
  password?: string;
  role?: string;
  username?: string;
  fullName?: string;
}

export interface RegisterUserResult {
  user: {
    id: string;
    email: string;
    role: string;
  };
  token: string;
}

export class ServiceError extends Error {
  constructor(public readonly statusCode: number, message: string) {
    super(message);
    this.name = 'ServiceError';
  }
}

function sanitizeUsername(value: string): string {
  return value.toLowerCase().replace(/[^a-z0-9_]/g, '').slice(0, 50);
}

export async function registerUser(input: RegisterUserInput): Promise<RegisterUserResult> {
  const email = (input.email || '').trim().toLowerCase();
  const password = input.password || '';
  const role = (input.role || '').trim().toLowerCase() as AllowedRole;

  if (!email || !password || !role) {
    throw new ServiceError(400, 'email, password y role son obligatorios');
  }

  if (!EMAIL_REGEX.test(email)) {
    throw new ServiceError(400, 'El correo no es valido');
  }

  if (password.length < 8) {
    throw new ServiceError(400, 'La contrasena debe tener al menos 8 caracteres');
  }

  if (!ALLOWED_ROLES.includes(role)) {
    throw new ServiceError(400, 'El role no es valido');
  }

  // ✏️ CAMBIO: eliminado "prisma as any", se usa prisma directamente con tipado completo
  const emailTaken = await prisma.user.findUnique({ where: { email } });
  if (emailTaken) {
    throw new ServiceError(409, 'El correo ya esta registrado');
  }

  const usernameBase = sanitizeUsername(input.username?.trim() || email.split('@')[0] || 'user');
  const username = `${usernameBase}_${Date.now().toString().slice(-6)}`.slice(0, 50);
  const fullName = (input.fullName || email.split('@')[0] || 'Usuario').trim().slice(0, 100);
  const passwordHash = await hashPassword(password);

  try {
    // ✏️ CAMBIO: eliminado "prisma as any", se usa prisma directamente con tipado completo
    const created = await prisma.user.create({
      data: {
        email,
        role,
        username,
        fullName,
        passwordHash,
      },
    });

    const token = signAccessToken({
      sub: created.id,
      email: created.email,
      role: created.role,
    });

    return {
      user: {
        id: created.id,
        email: created.email,
        role: created.role,
      },
      token,
    };
  } catch (error) {
    if (error instanceof Prisma.PrismaClientKnownRequestError && error.code === 'P2002') {
      throw new ServiceError(409, 'El correo ya esta registrado');
    }
    throw error;
  }
}