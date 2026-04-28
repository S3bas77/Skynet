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
    const token = response.token;
    localStorage.setItem('token', token);
    return token;
    } catch (error: any) {
      return rejectWithValue(error.message);
    }
  }
);