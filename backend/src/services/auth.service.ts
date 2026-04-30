import prisma from '../config/database';
import { verifyPassword } from '../utils/password';
import { generateToken } from '../utils/jwt';
import {
  ensureEmail,
  ensureLoginAllowed,
  fail,
  parseStatus,
  StatusValue,
} from './user.service.shared';
import type { User } from '../types/entities';

export interface LoginInput {
  email: string;
  password: string;
}

export interface LoginResult {
  user: Omit<User, 'passwordHash'>;
  token: string;
}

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
  const email = ensureEmail(input.email);

  if (!input.password) {
    fail(400, 'VALIDATION_ERROR', {
      key: 'errors.auth.passwordRequired',
      defaultMessage: 'La contraseña es obligatoria.',
    });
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
    fail(401, 'UNAUTHORIZED', {
      key: 'errors.auth.invalidCredentials',
      defaultMessage: 'Credenciales inválidas.',
    });
  }

  const authenticatedUser = user!;

  // Verificar contraseña
  const isPasswordValid = await verifyPassword(input.password, authenticatedUser.passwordHash);

  if (!isPasswordValid) {
    fail(401, 'UNAUTHORIZED', {
      key: 'errors.auth.invalidCredentials',
      defaultMessage: 'Credenciales inválidas.',
    });
  }

  // Validar estado del usuario
  const status = parseStatus(authenticatedUser.status);
  ensureLoginAllowed(status);

  // Generar token JWT
  const token = generateToken({
    userId: authenticatedUser.id,
    username: authenticatedUser.username,
    email: authenticatedUser.email,
    role: authenticatedUser.role,
    must_change_password: authenticatedUser.mustChangePassword,
  });

  return {
    user: toUserResponse(authenticatedUser),
    token,
  };
}
