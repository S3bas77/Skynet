import { createAsyncThunk } from '@reduxjs/toolkit';
import { authService } from '../../services/auth.service';

interface LoginData {
  email: string;
  password: string;
}

export const loginThunk = createAsyncThunk(
  'auth/login',
  async (data: LoginData, { rejectWithValue }) => {
    try {
      const response = await authService.login(data);
      return response;
    } catch (error: unknown) {
      const message =
        error instanceof Error ? error.message : 'Error inesperado';
      return rejectWithValue(message);
    }
  }
);