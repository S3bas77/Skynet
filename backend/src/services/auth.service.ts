import prisma from '../config/database';
import { verifyPassword } from '../utils/password';
import { generateToken } from '../utils/jwt';
import { ensureLoginAllowed, parseStatus, StatusValue } from './user.service.shared';
import type { User } from '../types/entities';

export interface LoginInput {
  email: string;
  password: string;
}

export interface LoginResult {
  user: Omit<User, 'passwordHash'>;
  token: string;
}

const sanitizeEmail = (email: string): string => email.trim().toLowerCase();

const toUserResponse = (user: {
  id: string;
  username: string;
  fullName: string;
  email: string;
  role: string;
  status: string;
  mustChangePassword: boolean;
  createdAt: Date;
  updatedAt: Date;
}): Omit<User, 'passwordHash'> => ({
  id: user.id,
  username: user.username,
  fullName: user.fullName,
  email: user.email,
  role: user.role as User['role'],
  status: user.status as User['status'],
  mustChangePassword: user.mustChangePassword,
  createdAt: user.createdAt.toISOString(),
  updatedAt: user.updatedAt.toISOString(),
});

/**
 * Autentica un usuario con email y contraseña
 * @param input - Credenciales del usuario
 * @returns Usuario y token JWT
 * @throws ServiceError si las credenciales son inválidas o el estado no permite login
 */
export async function login(input: LoginInput): Promise<LoginResult> {
  const email = sanitizeEmail(input.email);

  if (!email) {
    throw new Error('El correo electrónico es obligatorio.');
  }

  if (!input.password) {
    throw new Error('La contraseña es obligatoria.');
  }

  // Buscar usuario por email
  const user = await prisma.user.findUnique({
    where: { email },
    select: {
      id: true,
      username: true,
      fullName: true,
      email: true,
      role: true,
      status: true,
      passwordHash: true,
      mustChangePassword: true,
      createdAt: true,
      updatedAt: true,
    },
  });

  if (!user) {
    throw new Error('Credenciales inválidas.');
  }

  // Verificar contraseña
  const isPasswordValid = await verifyPassword(input.password, user.passwordHash);

  if (!isPasswordValid) {
    throw new Error('Credenciales inválidas.');
  }

  // Validar estado del usuario
  const status = parseStatus(user.status);
  ensureLoginAllowed(status);

  // Generar token JWT
  const token = generateToken({
    userId: user.id,
    username: user.username,
    email: user.email,
    role: user.role,
    must_change_password: user.mustChangePassword,
  });

  return {
    user: toUserResponse(user),
    token,
  };
}