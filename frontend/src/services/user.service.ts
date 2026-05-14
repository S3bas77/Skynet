import apiClient from './apiClient';
import type { User, UserFormValues } from '../types/user';

type BackendUser = {
  id: string;
  username?: string;
  fullName?: string;
  name?: string;
  email: string;
  role: UserFormValues['role'];
  status: UserFormValues['status'];
};

const mapBackendUserToUser = (user: BackendUser): User => {
  return {
    id: user.id,
    name: user.fullName ?? user.name ?? user.username ?? '',
    email: user.email,
    role: user.role,
    status: user.status,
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

export const getUsers = async (): Promise<User[]> => {
  const response = await apiClient.get('/user');

  const users = response.data.data.users ?? [];

  return users.map(mapBackendUserToUser);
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