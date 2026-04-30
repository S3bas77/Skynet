import prisma from '../config/database';
import { verifyPassword } from '../utils/password';
import { generateToken } from '../utils/jwt';
import {
  ensureEmail,
  ensureLoginAllowed,
  fail,
  parseStatus,
} from './user.service.shared';
import type { User } from '../types/entities';

// 1. Ajustamos la interfaz para que acepte 'identifier' (email o username)
export interface LoginInput {
  identifier: string; 
  password: string;
}

export interface LoginResult {
  token: string;
  user: {
    id: string;
    username: string;
    email: string;
    role: string;
    must_change_password: boolean;
  };
  expiresIn: number; // Requerido por la T026
}

export async function login(input: LoginInput): Promise<LoginResult> {
  if (!input.password) {
    fail(400, 'VALIDATION_ERROR', {
      key: 'errors.auth.passwordRequired',
      defaultMessage: 'La contraseña es obligatoria.',
    });
  }

  // 2. Buscar usuario por email O username
  const user = await prisma.user.findFirst({
    where: {
      OR: [
        { email: input.identifier },
        { username: input.identifier }
      ]
    },
    select: {
      id: true,
      username: true,
      email: true,
      role: true,
      status: true,
      passwordHash: true,
      mustChangePassword: true,
    },
  });

  if (!user) {
    fail(401, 'UNAUTHORIZED', {
      key: 'errors.auth.invalidCredentials',
      defaultMessage: 'Credenciales inválidas.',
    });
  }

  // 3. Verificar contraseña
  const isPasswordValid = await verifyPassword(input.password, user!.passwordHash);

  if (!isPasswordValid) {
    fail(401, 'UNAUTHORIZED', {
      key: 'errors.auth.invalidCredentials',
      defaultMessage: 'Credenciales inválidas.',
    });
  }

  // Validar estado
  ensureLoginAllowed(parseStatus(user!.status));

  // 4. Generar Token y definir expiración exacta
  const expiresIn = 28800; // 8 horas en segundos
  const token = generateToken({
    userId: user!.id,
    username: user!.username,
    email: user!.email,
    role: user!.role,
    must_change_password: user!.mustChangePassword,
  });

  // 5. Retornar formato exacto solicitado (sin passwordHash)
  return {
    token,
    user: {
      id: user!.id,
      username: user!.username,
      email: user!.email,
      role: user!.role,
      must_change_password: user!.mustChangePassword
    },
    expiresIn
  };
}