import apiClient from './apiClient';

export interface User {
  id: string;
  name: string;
  email: string;
}

export interface CreateUserDto {
  name: string;
  email: string;
  password: string;
}

export interface UpdateUserDto {
  name?: string;
  email?: string;
  password?: string;
}

export const usersService = {
  
  async getUsers(): Promise<User[]> {
    try {
      const response = await apiClient.get<User[]>('/users');
      return response.data;
    } catch (error: any) {
      console.error('Error al obtener usuarios:', error);
      throw error;
    }
  },

  async getUserById(id: string): Promise<User> {
    try {
      const response = await apiClient.get<User>(`/users/${id}`);
      return response.data;
    } catch (error: any) {
      console.error(`Error al obtener usuario con ID ${id}:`, error);
      throw error;
    }
  },

  async createUser(data: CreateUserDto): Promise<User> {
    try {
      const response = await apiClient.post<User>('/users', data);
      return response.data;
    } catch (error: any) {
      console.error('Error al crear usuario:', error);
      throw error;
    }
  },

  async updateUser(id: string, data: UpdateUserDto): Promise<User> {
    try {
      const response = await apiClient.put<User>(`/users/${id}`, data);
      return response.data;
    } catch (error: any) {
      console.error(`Error al actualizar usuario con ID ${id}:`, error);
      throw error;
    }
  },
};