import prisma from '../config/database';
import { verifyPassword } from '../utils/password';
import { generateToken } from '../utils/jwt';
import { ensureLoginAllowed, fail, parseStatus, sanitizeEmail, sanitizeUsername } from './user.service.shared';

export interface LoginInput {
  email: string;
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
  expiresIn: number;
}

const LOGIN_EXPIRES_IN_SECONDS = 28800;

export async function login(input: LoginInput): Promise<LoginResult> {
  const identifier = input.email.trim();

  if (!identifier) {
    fail(400, 'VALIDATION_ERROR', {
      key: 'errors.auth.emailRequired',
      defaultMessage: 'El correo electrónico o nombre de usuario es obligatorio.',
    });
  }

  if (!input.password) {
    fail(400, 'VALIDATION_ERROR', {
      key: 'errors.auth.passwordRequired',
      defaultMessage: 'La contraseña es obligatoria.',
    });
  }

  const emailCandidate = sanitizeEmail(identifier);
  const usernameCandidate = sanitizeUsername(identifier);

  const user = await prisma.user.findFirst({
    where: {
      OR: [{ email: emailCandidate }, { username: usernameCandidate }],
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

  const authenticatedUser = user as NonNullable<typeof user>;

  const isPasswordValid = await verifyPassword(input.password, authenticatedUser.passwordHash);

  if (!isPasswordValid) {
    fail(401, 'UNAUTHORIZED', {
      key: 'errors.auth.invalidCredentials',
      defaultMessage: 'Credenciales inválidas.',
    });
  }

  ensureLoginAllowed(parseStatus(authenticatedUser.status));

  const token = generateToken({
    userId: authenticatedUser.id,
    username: authenticatedUser.username,
    email: authenticatedUser.email,
    role: authenticatedUser.role,
    must_change_password: authenticatedUser.mustChangePassword,
  });

  return {
    token,
    user: {
      id: authenticatedUser.id,
      username: authenticatedUser.username,
      email: authenticatedUser.email,
      role: authenticatedUser.role,
      must_change_password: authenticatedUser.mustChangePassword,
    },
    expiresIn: LOGIN_EXPIRES_IN_SECONDS,
  };
}