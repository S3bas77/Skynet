export interface User {
  id: string;
  email: string;
  name?: string; 
}

export interface LoginCredentials {
  email: string;
  password: string;
}

export interface LoginResponse {
  token: string;
  user: User;
}

//Estado inicial para el Slice de Redux
export interface AuthState {
  user: User | null;
  token: string | null;
  loading: boolean;        // <--- Agrega esta línea
  error: string | null;
  status: 'idle' | 'loading' | 'succeeded' | 'failed'; // Esto es útil para los thunks
}