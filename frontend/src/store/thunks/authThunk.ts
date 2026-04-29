import { createAsyncThunk } from '@reduxjs/toolkit';
import { authService } from '../../services/auth.service';
import type { LoginCredentials, LoginResponse } from '../../types/auth';

export const loginThunk = createAsyncThunk<LoginResponse, LoginCredentials>(
  'auth/login',
  async (credentials, { rejectWithValue }) => {
    try {
      const response = await authService.login(credentials);
      // Guardamos el token en el storage para que persista al recargar (T038)
      localStorage.setItem('token', response.token);
      return response; 
    } catch (error: any) {
      return rejectWithValue(
        error.response?.data?.message || 'Error en las credenciales'
      );
    }
  }
);