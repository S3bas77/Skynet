import apiClient from './apiClient';
import type { User, UserFormValues, UserRole, UserStatus } from '../types/user';

type BackendUser = {
  id: string;
  username?: string;
  fullName?: string;
  name?: string;
  email: string;
  role: UserFormValues['role'];
  status: UserFormValues['status'];
  group?: string | null;
};

export type GetUsersParams = {
  page?: number;
  limit?: number;
  search?: string;
  role?: UserRole | '';
  status?: UserStatus | '';
};

export type UserListResult = {
  users: User[];
  pagination: {
    page: number;
    limit: number;
    total: number;
    totalPages: number;
  };
};

const mapBackendUserToUser = (user: BackendUser): User => {
  return {
    id: user.id,
    name: user.fullName ?? user.name ?? user.username ?? '',
    email: user.email,
    role: user.role,
    status: user.status,
    group: user.group ?? null,
  };
};

const getUsernameFromEmail = (email: string): string => {
  return email.split('@')[0].trim().toLowerCase();
};

export const getUserById = async (id: string): Promise<User> => {
  const response = await apiClient.get(`/user/${id}`);
  const user = response.data.data ?? response.data;

  return mapBackendUserToUser(user);
};

export const getUsers = async (params: GetUsersParams = {}): Promise<UserListResult> => {
  const response = await apiClient.get('/user', {
    params: {
      page: params.page ?? 1,
      limit: params.limit ?? 10,
      search: params.search || undefined,
      role: params.role || undefined,
      status: params.status || undefined,
    },
  });

  const users = response.data.data.users ?? [];
  const pagination = response.data.data.pagination ?? {
    page: params.page ?? 1,
    limit: params.limit ?? 10,
    total: users.length,
    totalPages: 1,
  };

  return {
    users: users.map(mapBackendUserToUser),
    pagination,
  };
};

export const createUser = async (payload: UserFormValues): Promise<User> => {
  const response = await apiClient.post('/user', {
    username: getUsernameFromEmail(payload.email),
    fullName: payload.name,
    email: payload.email,
    role: payload.role,
    password: 'Admin123',
    isGroupAccount: false,
  });

  const user = response.data.data ?? response.data;

  return mapBackendUserToUser(user);
};

export const updateUser = async (
  id: string,
  payload: UserFormValues
): Promise<User> => {
  const response = await apiClient.put(`/user/${id}`, {
    fullName: payload.name,
    email: payload.email,
    role: payload.role,
    status: payload.status,
  });

  const user = response.data.data ?? response.data;

  return mapBackendUserToUser(user);
};

export const deleteUser = async (id: string): Promise<User> => {
  const response = await apiClient.delete(`/user/${id}`);
  const user = response.data.data ?? response.data;
  return mapBackendUserToUser(user);
};

export const blockUser = async (id: string): Promise<User> => {
  const response = await apiClient.post(`/user/${id}/block`);
  const user = response.data.data ?? response.data;
  return mapBackendUserToUser(user);
};

export const unblockUser = async (id: string): Promise<User> => {
  const response = await apiClient.post(`/user/${id}/unblock`);
  const user = response.data.data ?? response.data;
  return mapBackendUserToUser(user);
};