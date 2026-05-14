export type UserRole = 'admin' | 'teacher' | 'student';

export type UserStatus = 'active' | 'blocked' | 'deactivated' | 'pending_deletion';

export type UserFormValues = {
  name: string;
  email: string;
  role: UserRole;
  status: UserStatus;
};

export type User = UserFormValues & {
  id: string;
  group?: string | null;
};