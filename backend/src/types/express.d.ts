import type { StatusValue } from '../constants/status';

declare global {
  namespace Express {
    interface AuthenticatedUser {
      id: string;
      userId: string;
      username: string;
      email: string;
      role: string;
      status: StatusValue;
      mustChangePassword: boolean;
      must_change_password: boolean;
    }

    interface Request {
      user?: AuthenticatedUser;
    }
  }
}

export {};
