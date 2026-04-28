import apiClient from './apiClient';
import type { LoginCredentials, LoginResponse } from '../types/auth'; 

export const authService = {
  async login(credentials: LoginCredentials): Promise<LoginResponse> {
    const response = await apiClient.post('/auth/login', credentials);
    return response.data;
  },
};