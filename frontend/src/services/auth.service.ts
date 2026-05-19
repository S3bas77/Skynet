import apiClient from './apiClient';

export interface LoginCredentials {
  email: string;
  password: string;
}

export interface LoginResponse {
  token: string;
  user: {
    id: string;
    email: string;
    name: string; // agregado para coincidir con interfaz User del slice
  };
}

export const authService = {
  async login(credentials: LoginCredentials): Promise<LoginResponse> {
    const response = await apiClient.post<LoginResponse>('/auth/login', credentials);
    const payload = (response.data as any).data ?? response.data;

    // Persistir token para que el interceptor lo incluya en requests futuros
    localStorage.setItem('token', payload.token);
    localStorage.setItem('user', JSON.stringify(payload.user));

    return payload;
  },

  logout(): void {
    localStorage.removeItem('token');
    localStorage.removeItem('user');
  },
};
