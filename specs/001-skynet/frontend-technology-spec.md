# Frontend Technology Specification: SkyNet

**Feature**: SkyNet - University Server Administration Platform  
**Date**: 2026-04-14  
**Status**: Complete  
**Specification Focus**: Comprehensive frontend tech stack, architecture, and implementation patterns

---

## Executive Summary

SkyNet frontend is a modern, enterprise-grade web application built with React 18+, TypeScript 5.0+, and a comprehensive tooling ecosystem. The architecture emphasizes separation of concerns, type safety, maintainability, and rapid development through Vite and established libraries for state management, API communication, routing, and styling.

---

## 1. Core Framework & Language

### React 18+
- **Purpose**: Component-based UI library for building interactive admin interfaces
- **Version**: 18.0 or higher
- **Key Features Used**:
  - Functional components with hooks
  - Concurrent rendering for improved responsiveness
  - Automatic batching of state updates
  - Strict mode for development safety

### TypeScript 5.0+
- **Purpose**: Static type checking and compile-time safety
- **Version**: 5.0 or higher
- **Implementation**:
  - All React components typed with `React.FC<Props>`
  - API response types matching backend contracts (Prisma models)
  - Redux state types for global state management
  - React Hook Form types for form validation
  - Entity types: `User`, `Group`, `AuditLog`, `ServerSnapshot`

### Vite
- **Purpose**: Fast build tool and dev server for rapid development
- **Version**: Latest stable
- **Configuration** (`frontend/vite.config.ts`):
  - React plugin for JSX transformation
  - Port: 5173 (default)
  - Proxy configuration for API calls to backend (http://localhost:3001)
  - Environment variables via `.env` files (VITE_* prefix)
  - TypeScript support with `tsconfig.json`

---

## 2. Architecture & Layers

### Project Structure

```
frontend/
├── src/
│   ├── components/          # Reusable UI components (Button, Input, Table, Modal, Card, etc.)
│   ├── pages/               # Page-level components (LoginPage, DashboardPage, UserListPage, etc.)
│   ├── store/               # Redux Toolkit: slices (auth, users, ui, roles), store setup
│   ├── services/            # API service layer: authService, userService, auditService, etc.
│   ├── hooks/               # Custom React hooks: useAuth, useUsers, useForm, etc.
│   ├── routes/              # React Router configuration: appRoutes.tsx, ProtectedRoute.tsx
│   ├── i18n/                # Spanish localization: es.ts with all UI text translations
│   ├── types/               # TypeScript types: entities.ts (User, Group, etc.)
│   ├── constants/           # Constants: ROLE_VALUES, STATUS_VALUES, API_ENDPOINTS, etc.
│   ├── utils/               # Utility functions: formatDate, validators, formHelpers
│   ├── styles/              # Global CSS: globals.css with Tailwind directives
│   ├── main.tsx             # React app entry point (renders <App />)
│   └── App.tsx              # Root component: Redux Provider, Router, i18n setup
├── tests/
│   ├── unit/                # Vitest unit tests for components, utilities, Redux slices
│   └── e2e/                 # Playwright E2E tests for critical user flows
├── public/                  # Static assets: favicon, icons, images
├── package.json             # npm dependencies and scripts
├── tsconfig.json            # TypeScript configuration
├── vite.config.ts           # Vite build configuration
├── tailwind.config.js       # Tailwind CSS theme customization
├── postcss.config.js        # PostCSS configuration for Tailwind
└── .env.example             # Environment variables template
```

### Separation of Concerns

1. **Components**: Pure UI (reusable, no business logic, styled with Tailwind)
2. **Pages**: Layout and page composition (use components and hooks)
3. **Services**: API communication (HTTP requests via Axios)
4. **Store (Redux)**: Global state management (authentication, user data, UI state)
5. **Hooks**: Custom React logic (state management, API calls, data processing)
6. **Routes**: Navigation and URL-based logic (React Router)
7. **Utils**: Helper functions (types, validation, date formatting)
8. **Styles**: Tailwind CSS classes (responsive design, consistency)

---

## 3. State Management: Redux Toolkit

### Architecture Overview
- **Store**: Centralized state container at `frontend/src/store/store.ts`
- **Slices**: Domain-specific state logic (auth, users, ui, roles)
- **Thunks**: Async actions that dispatch Redux actions after API calls
- **Selectors**: Functions to extract state from the store (exported from slices)
- **Middleware**: Redux DevTools for debugging (enabled in development)

### Redux Slices

#### AuthSlice (`frontend/src/store/slices/authSlice.ts`)
**State**:
```typescript
{
  token: string | null;           // JWT token from localStorage
  user: {
    id: string;
    username: string;
    email: string;
    role: 'admin' | 'teacher' | 'student';
    full_name: string;
    must_change_password: boolean;
  } | null;
  isAuthenticated: boolean;       // Derived from token presence
  isLoading: boolean;
  error: string | null;
}
```

**Actions**:
- `loginUser(credentials)`: Async thunk to POST /api/auth/login
- `logoutUser()`: Dispatch logout, clear token, clear user
- `setToken(token)`: Sync action to update token (restore from localStorage)
- `setUser(user)`: Sync action to update user info
- `clearAuth()`: Sync action to reset auth state on logout

**Thunks** (`frontend/src/store/slices/authSlice.ts`):
```typescript
// loginUser thunk: calls authService.login(username, password)
// - Success: dispatch setToken, setUser, redirect to dashboard
// - Error: dispatch setError, show Spanish error message
```

#### UserSlice (`frontend/src/store/slices/userSlice.ts`)
**State**:
```typescript
{
  users: User[];                  // Array of User objects
  selectedUser: User | null;      // Currently edited user
  filters: {
    role: string | null;
    status: string | null;
    search: string | null;
  };
  pagination: {
    page: number;
    limit: number;
    total: number;
    totalPages: number;
  };
  isLoading: boolean;
  error: string | null;
}
```

**Thunks**:
- `fetchUsers(filters, page)`: GET /api/users with query params
- `fetchUserById(id)`: GET /api/users/:id
- `createUser(userData)`: POST /api/users
- `updateUser(id, userData)`: PUT /api/users/:id
- `deleteUser(id)`: DELETE /api/users/:id
- `blockUser(id)`: POST /api/users/:id/block
- `unblockUser(id)`: POST /api/users/:id/unblock
- `resetUserPassword(id)`: POST /api/users/:id/reset-password

#### UISlice (`frontend/src/store/slices/uiSlice.ts`)
**State**:
```typescript
{
  loadingState: {
    isLoading: boolean;
    message: string | null;
  };
  modals: {
    [modalName: string]: boolean;  // isUserFormModalOpen, isConfirmDeleteModalOpen, etc.
  };
  notifications: Array<{
    id: string;
    type: 'success' | 'error' | 'warning' | 'info';
    message: string;
    duration: number;
  }>;
  sidebarOpen: boolean;
}
```

**Actions**:
- `setLoading(isLoading, message)`: Set global loading state
- `openModal(modalName)`: Open a modal
- `closeModal(modalName)`: Close a modal
- `addNotification(notification)`: Add a toast notification
- `removeNotification(id)`: Remove a notification

#### RoleSlice (`frontend/src/store/slices/roleSlice.ts`)
**State**:
```typescript
{
  currentRole: 'admin' | 'teacher' | 'student';
  permissions: {
    canViewUsers: boolean;
    canCreateUsers: boolean;
    canEditUsers: boolean;
    canDeleteUsers: boolean;
    canViewAuditLogs: boolean;
    canViewGroups: boolean;
    canManageGroups: boolean;
    // ... more permissions
  };
}
```

**Purpose**: Store current user role and derived permissions (admin > teacher > student)

### Redux DevTools
- **Enable in Development**: Middleware includes Redux DevTools extension
- **Usage**: Inspect actions, state changes, time travel debugging
- **Browser Extension**: Install Redux DevTools for Chrome/Firefox for enhanced debugging

---

## 4. API Communication: Axios

### Centralized API Client (`frontend/src/services/apiClient.ts`)

```typescript
const apiClient = axios.create({
  baseURL: import.meta.env.VITE_API_URL || 'http://localhost:3001/api',
  timeout: 30000,
  headers: {
    'Content-Type': 'application/json',
    'Accept-Language': 'es'
  }
});
```

### Request Interceptor
- **Purpose**: Inject JWT token into Authorization header
- **Logic**: Get token from Redux store, add to headers
- **Execution**: Runs before every API request

```typescript
apiClient.interceptors.request.use((config) => {
  const token = store.getState().auth.token; // Get from Redux
  if (token) {
    config.headers.Authorization = `Bearer ${token}`;
  }
  return config;
});
```

### Response Interceptor
- **Purpose**: Handle common error scenarios
- **401 Unauthorized**: Token expired or invalid → dispatch logout, redirect to login
- **403 Forbidden**: User lacks permissions → show error message
- **Other Errors**: Pass to error handler with Spanish messages

```typescript
apiClient.interceptors.response.use(
  (response) => response,
  (error) => {
    if (error.response?.status === 401) {
      store.dispatch(logoutUser());
      window.location.href = '/login';
    } else if (error.response?.status === 403) {
      // Show forbidden error
    }
    return Promise.reject(error);
  }
);
```

### API Service Files

Each domain has a dedicated service file that uses `apiClient`:

#### authService.ts
```typescript
export const authService = {
  login: (username: string, password: string) =>
    apiClient.post<LoginResponse>('/auth/login', { username, password }),
  logout: () =>
    apiClient.delete('/auth/logout'),
};
```

#### userService.ts
```typescript
export const userService = {
  getUsers: (filters, page) =>
    apiClient.get<UsersResponse>('/users', { params: { ...filters, page } }),
  getUserById: (id: string) =>
    apiClient.get<UserResponse>(`/users/${id}`),
  createUser: (userData: Partial<User>) =>
    apiClient.post<UserResponse>('/users', userData),
  updateUser: (id: string, userData: Partial<User>) =>
    apiClient.put<UserResponse>(`/users/${id}`, userData),
  deleteUser: (id: string) =>
    apiClient.delete(`/users/${id}`),
  blockUser: (id: string) =>
    apiClient.post(`/users/${id}/block`),
  unblockUser: (id: string) =>
    apiClient.post(`/users/${id}/unblock`),
  resetPassword: (id: string) =>
    apiClient.post(`/users/${id}/reset-password`),
};
```

#### auditService.ts, groupService.ts, dashboardService.ts
Similar patterns for audit logs, group management, and dashboard metrics.

### Error Handling
- **Axios Error**: Caught in thunks, dispatched as Redux error action
- **Spanish Messages**: Error messages translated from API or mapped locally
- **User Feedback**: Displayed in modals, notifications, or inline form errors

---

## 5. Routing: React Router v6

### Route Configuration (`frontend/src/routes/appRoutes.tsx`)

```typescript
const routes: RouteObject[] = [
  {
    path: '/',
    element: <ProtectedRoute />,
    children: [
      { path: '/', element: <DashboardPage /> },
      { path: '/users', element: <UserListPage /> },
      { path: '/users/new', element: <UserFormPage /> },
      { path: '/users/:id', element: <UserFormPage /> },
      { path: '/groups', element: <GroupsPage /> },
      { path: '/audit-logs', element: <AuditLogsPage /> },
      { path: '/password-change', element: <PasswordChangePage /> },
    ]
  },
  { path: '/login', element: <LoginPage /> },
  { path: '*', element: <NotFoundPage /> }
];
```

### ProtectedRoute Component (`frontend/src/routes/ProtectedRoute.tsx`)

```typescript
const ProtectedRoute = () => {
  const { isAuthenticated, user } = useAuth();
  
  if (!isAuthenticated) {
    return <Navigate to="/login" replace />;
  }
  
  // Check role-based access (optional, backend validates)
  // if (user.role === 'student' && location.pathname.startsWith('/users')) {
  //   return <Navigate to="/" replace />;
  // }
  
  return <Outlet />;
};
```

### Navigation Flow
1. **Unauthenticated users**: Redirect to /login
2. **Authenticated users**: Access protected routes
3. **Expired token (401)**: Redirect to login, clear Redux auth state
4. **Role mismatch (optional)**: Redirect to dashboard or show error
5. **Logout**: Clear token, clear Redux state, navigate to /login

---

## 6. Styling & UI: Tailwind CSS

### Configuration (`frontend/tailwind.config.js`)

```javascript
module.exports = {
  content: ['./src/**/*.{js,ts,jsx,tsx}'],
  theme: {
    extend: {
      colors: {
        primary: '#2563eb',    // Blue for admin
        success: '#10b981',    // Green
        danger: '#ef4444',     // Red
        warning: '#f59e0b',    // Amber
        info: '#0ea5e9',       // Cyan
      },
      spacing: {
        // Custom spacing if needed
      },
      typography: {
        // Custom typography if needed
      }
    }
  },
  plugins: []
};
```

### Global Styles (`frontend/src/styles/globals.css`)

```css
@tailwind base;
@tailwind components;
@tailwind utilities;

/* Custom component classes */
@layer components {
  .btn-primary {
    @apply px-4 py-2 bg-primary text-white rounded hover:bg-blue-600;
  }
  .btn-danger {
    @apply px-4 py-2 bg-danger text-white rounded hover:bg-red-600;
  }
  .form-input {
    @apply w-full px-3 py-2 border border-gray-300 rounded;
  }
  .table-cell {
    @apply px-4 py-2 border-b border-gray-200;
  }
}
```

### Reusable Components (`frontend/src/components/`)

#### Button.tsx
```typescript
interface ButtonProps {
  variant?: 'primary' | 'secondary' | 'danger';
  size?: 'sm' | 'md' | 'lg';
  children: React.ReactNode;
  onClick?: () => void;
  disabled?: boolean;
}

export const Button: React.FC<ButtonProps> = ({
  variant = 'primary',
  size = 'md',
  children,
  ...props
}) => (
  <button
    className={`btn-${variant} ${size === 'sm' ? 'text-sm' : 'text-base'}`}
    {...props}
  >
    {children}
  </button>
);
```

#### Input.tsx, Select.tsx, Table.tsx, Modal.tsx, Card.tsx
Similar patterns with Tailwind CSS classes for consistent styling.

### Responsive Design
- **Breakpoints**: sm (640px), md (768px), lg (1024px), xl (1280px), 2xl (1536px)
- **Utilities**: `responsive` prefix for mobile-first design
- **Example**: `md:grid-cols-2 lg:grid-cols-3` (stacked on mobile, 2 cols on tablet, 3 cols on desktop)

---

## 7. Forms & Validation: React Hook Form

### Integration (`frontend/src/utils/formHelpers.ts`)

```typescript
import { useForm, SubmitHandler } from 'react-hook-form';

// Schema example for login
const loginSchema = {
  username: {
    required: 'El usuario es requerido',
    minLength: { value: 3, message: 'Mínimo 3 caracteres' }
  },
  password: {
    required: 'La contraseña es requerida',
    minLength: { value: 8, message: 'Mínimo 8 caracteres' }
  }
};

// Custom validation hook
export const useLoginForm = (onSubmit: SubmitHandler<LoginFormData>) => {
  return useForm({
    defaultValues: { username: '', password: '' },
    mode: 'onBlur'
  });
};
```

### Login Form Example (`frontend/src/pages/LoginPage.tsx`)

```typescript
const LoginPage: React.FC = () => {
  const dispatch = useDispatch();
  const { register, handleSubmit, formState: { errors, isSubmitting } } = useForm<LoginFormData>();

  const onSubmit: SubmitHandler<LoginFormData> = async (data) => {
    const result = await dispatch(loginUser(data));
    if (result.meta.requestStatus === 'fulfilled') {
      navigate('/'); // Redirect to dashboard
    }
  };

  return (
    <div className="max-w-md mx-auto mt-10 p-6 border rounded">
      <h1 className="text-2xl font-bold mb-6">SkyNet Login</h1>
      <form onSubmit={handleSubmit(onSubmit)}>
        <div className="mb-4">
          <label className="block text-sm font-medium mb-2">Usuario</label>
          <input
            {...register('username', { required: 'Usuario requerido' })}
            className="form-input w-full"
            placeholder="Tu usuario"
          />
          {errors.username && <p className="text-red-500 text-sm">{errors.username.message}</p>}
        </div>
        
        <div className="mb-4">
          <label className="block text-sm font-medium mb-2">Contraseña</label>
          <input
            {...register('password', { required: 'Contraseña requerida' })}
            type="password"
            className="form-input w-full"
            placeholder="Tu contraseña"
          />
          {errors.password && <p className="text-red-500 text-sm">{errors.password.message}</p>}
        </div>

        <button
          type="submit"
          disabled={isSubmitting}
          className="btn-primary w-full"
        >
          {isSubmitting ? 'Ingresando...' : 'Ingresar'}
        </button>
      </form>
    </div>
  );
};
```

### Key Features
- **Minimal Re-renders**: Only affected fields re-render on change
- **Validation**: Built-in support for required, min/max length, pattern, custom rules
- **Error Handling**: Field-level errors with Spanish messages
- **Submission**: Async handling with loading state
- **TypeScript Support**: Full type safety for form data

---

## 8. Authentication: JWT + localStorage

### Token Lifecycle

1. **Login**: User enters credentials → Backend validates → Returns JWT token
2. **Storage**: Token stored in `localStorage` under key `skynet_token`
3. **Injection**: Request interceptor reads token from Redux store, injects into headers
4. **Validation**: Backend validates signature and expiration
5. **Expiration**: 8 hours (default)
6. **Refresh**: No refresh tokens (MVP strategy); user re-logs in after expiration
7. **Logout**: Clear localStorage, clear Redux auth state, redirect to login

### Implementation

#### Token Storage
```typescript
// Action in authSlice
const loginUser = createAsyncThunk('auth/loginUser', async (credentials) => {
  const response = await authService.login(credentials);
  const { token, user } = response.data.data;
  
  // Store in localStorage
  localStorage.setItem('skynet_token', token);
  
  return { token, user };
});
```

#### Token Retrieval
```typescript
// On app startup (App.tsx useEffect)
useEffect(() => {
  const token = localStorage.getItem('skynet_token');
  if (token) {
    dispatch(setToken(token));
    // Optionally validate token with backend
  }
}, [dispatch]);
```

#### Token in Requests
```typescript
// Request interceptor (apiClient.ts)
apiClient.interceptors.request.use((config) => {
  const token = store.getState().auth.token;
  if (token) {
    config.headers.Authorization = `Bearer ${token}`;
  }
  return config;
});
```

### Session Expiration
```typescript
// Response interceptor (apiClient.ts)
apiClient.interceptors.response.use(
  (response) => response,
  (error) => {
    if (error.response?.status === 401) {
      // Token expired or invalid
      store.dispatch(clearAuth());
      localStorage.removeItem('skynet_token');
      window.location.href = '/login?expired=true';
    }
    return Promise.reject(error);
  }
);
```

---

## 9. Internationalization (i18n): Spanish

### Translation System (`frontend/src/i18n/es.ts`)

```typescript
export const es = {
  // Common
  common: {
    save: 'Guardar',
    cancel: 'Cancelar',
    delete: 'Eliminar',
    edit: 'Editar',
    create: 'Crear',
    search: 'Buscar',
    loading: 'Cargando...',
    error: 'Error',
    success: 'Éxito',
  },
  
  // Auth
  auth: {
    login: 'Ingresar',
    logout: 'Cerrar sesión',
    username: 'Usuario',
    password: 'Contraseña',
    passwordChange: 'Cambiar contraseña',
    invalidCredentials: 'Usuario o contraseña incorrectos',
    sessionExpired: 'Tu sesión ha expirado. Por favor inicia sesión nuevamente.',
  },
  
  // Users
  users: {
    title: 'Usuarios',
    list: 'Lista de usuarios',
    create: 'Crear usuario',
    edit: 'Editar usuario',
    delete: 'Eliminar usuario',
    fullName: 'Nombre completo',
    email: 'Correo',
    role: 'Rol',
    status: 'Estado',
    active: 'Activo',
    blocked: 'Bloqueado',
    deactivated: 'Desactivado',
    confirmDelete: '¿Estás seguro de que deseas eliminar este usuario?',
  },
  
  // Validation
  validation: {
    required: '{field} es requerido',
    minLength: '{field} debe tener al menos {min} caracteres',
    email: 'Correo inválido',
    passwordMismatch: 'Las contraseñas no coinciden',
  },
};
```

### Usage in Components

```typescript
import { es } from '@/i18n/es';

export const LoginPage: React.FC = () => {
  const t = es; // Or use a context for dynamic language switching

  return (
    <div>
      <h1>{t.auth.login}</h1>
      <input placeholder={t.auth.username} />
      <input placeholder={t.auth.password} type="password" />
      <button>{t.common.save}</button>
    </div>
  );
};
```

### Error Messages in React Hook Form
```typescript
const { register, formState: { errors } } = useForm();

<input {...register('email', {
  required: es.validation.required.replace('{field}', 'Correo'),
  pattern: { value: /^[^\s@]+@[^\s@]+\.[^\s@]+$/, message: es.validation.email }
})} />

{errors.email && <p className="text-red-500">{errors.email.message}</p>}
```

---

## 10. Testing

### Unit Testing: Vitest (`frontend/tests/unit/`)

#### Component Test Example
```typescript
import { describe, it, expect } from 'vitest';
import { render, screen } from '@testing-library/react';
import { Button } from '@/components/Button';

describe('Button Component', () => {
  it('renders button with text', () => {
    render(<Button>Click me</Button>);
    expect(screen.getByText('Click me')).toBeInTheDocument();
  });

  it('calls onClick handler', async () => {
    const onClick = vi.fn();
    render(<Button onClick={onClick}>Click</Button>);
    await userEvent.click(screen.getByText('Click'));
    expect(onClick).toHaveBeenCalled();
  });
});
```

#### Redux Slice Test Example
```typescript
import { configureStore } from '@reduxjs/toolkit';
import authReducer, { setUser, clearAuth } from '@/store/slices/authSlice';

describe('authSlice', () => {
  it('sets user successfully', () => {
    const store = configureStore({ reducer: { auth: authReducer } });
    const user = { id: '1', username: 'admin', email: 'admin@example.com', role: 'admin' };
    store.dispatch(setUser(user));
    const state = store.getState().auth;
    expect(state.user).toEqual(user);
  });

  it('clears auth on logout', () => {
    const store = configureStore({ reducer: { auth: authReducer } });
    store.dispatch(clearAuth());
    const state = store.getState().auth;
    expect(state.token).toBeNull();
    expect(state.user).toBeNull();
  });
});
```

### E2E Testing: Playwright (`frontend/tests/e2e/`)

#### Login Flow Test
```typescript
import { test, expect } from '@playwright/test';

test.describe('Login Flow', () => {
  test('admin can log in successfully', async ({ page }) => {
    await page.goto('http://localhost:5173/login');
    
    await page.fill('input[placeholder="Usuario"]', 'admin');
    await page.fill('input[placeholder="Contraseña"]', 'admin123');
    await page.click('button:has-text("Ingresar")');
    
    await page.waitForNavigation({ url: /\/$/ });
    expect(page.url()).toContain('http://localhost:5173/');
    expect(await page.locator('h1').textContent()).toContain('Dashboard');
  });

  it('shows error for invalid credentials', async ({ page }) => {
    await page.goto('http://localhost:5173/login');
    
    await page.fill('input[placeholder="Usuario"]', 'invalid');
    await page.fill('input[placeholder="Contraseña"]', 'wrong');
    await page.click('button:has-text("Ingresar")');
    
    const error = page.locator('text=Usuario o contraseña incorrectos');
    await expect(error).toBeVisible();
  });
});
```

#### User Management E2E Test
```typescript
test('admin can create a new user', async ({ page }) => {
  // Login first
  await loginAs(page, 'admin', 'admin123');
  
  // Navigate to users
  await page.click('a:has-text("Usuarios")');
  await page.click('button:has-text("Crear usuario")');
  
  // Fill form
  await page.fill('input[name="username"]', 'newuser');
  await page.fill('input[name="full_name"]', 'New User');
  await page.fill('input[name="email"]', 'new@example.com');
  await page.selectOption('select[name="role"]', 'student');
  
  // Submit
  await page.click('button:has-text("Guardar")');
  
  // Verify
  const success = page.locator('text=Usuario creado');
  await expect(success).toBeVisible();
  expect(page.url()).toContain('/users');
});
```

### Running Tests

```bash
# Unit tests
npm run test:unit

# Watch mode
npm run test:watch

# E2E tests
npm run test:e2e

# All tests with coverage
npm run test:coverage
```

---

## 11. Development Workflow

### Setup & Installation

```bash
# Clone repository
git clone <repo-url>
cd skynet

# Install dependencies
cd frontend
npm install

# Create .env file
cp .env.example .env
# Edit VITE_API_URL if backend is not on localhost:3001
```

### Development Server

```bash
# Terminal 1: Backend
cd backend
npm run dev

# Terminal 2: Frontend
cd frontend
npm run dev

# App accessible at http://localhost:5173
# API accessible at http://localhost:3001/api
```

### Code Style & Linting

```bash
# Run ESLint
npm run lint

# Run Prettier for formatting
npm run format

# Type check
npm run type-check
```

### Building for Production

```bash
# Build optimization
npm run build

# Preview production build
npm run preview
```

---

## 12. Performance & Best Practices

### Code Splitting
- **Route-based splitting**: Lazy load pages with `React.lazy()`
- **Component splitting**: Keep components small and focused
- **Bundle size**: Monitor with `npm run build` analysis

### State Management Best Practices
- **Selectors**: Use Redux selectors to prevent unnecessary re-renders
- **Memoization**: Use `useMemo`, `useCallback` for expensive operations
- **Normalized state**: Keep state flat to avoid deep nesting

### API Optimization
- **Caching**: Dashboard metrics cached for 30 seconds (backend responsibility)
- **Pagination**: User lists paginated to reduce payload size
- **Lazy Loading**: Load audit logs and groups on demand

### Accessibility (a11y)
- **ARIA labels**: Add aria-label to icon buttons
- **Keyboard navigation**: Tab order, focus management
- **Color contrast**: Ensure text is readable (WCAG AA standard)

### Security
- **XSS Prevention**: React auto-escapes JSX
- **CSRF**: Axios includes CORS headers, backend validates origin
- **Token Security**: Never log tokens, store in secure localStorage
- **Input Validation**: Validate on frontend and backend

---

## 13. Troubleshooting

### Common Issues

| Issue | Solution |
|-------|----------|
| "VITE_API_URL is undefined" | Check .env file exists and has correct format |
| Redux state not updating | Ensure action is dispatched (Redux DevTools) |
| Token not injecting into headers | Check Axios request interceptor runs before request |
| Form validation not working | Verify React Hook Form register hook is called |
| Tailwind styles not applied | Check tailwind.config.js content path includes src files |
| E2E test timeouts | Increase Playwright timeout or check backend is running |

---

## 14. Dependencies Checklist

### Required npm Packages

```json
{
  "dependencies": {
    "react": "^18.x",
    "react-dom": "^18.x",
    "typescript": "^5.x",
    "@reduxjs/toolkit": "^1.x",
    "react-redux": "^8.x",
    "axios": "^1.x",
    "react-router-dom": "^6.x",
    "react-hook-form": "^7.x",
    "@headlessui/react": "^1.x"
  },
  "devDependencies": {
    "vite": "^4.x",
    "@vitejs/plugin-react": "^4.x",
    "tailwindcss": "^3.x",
    "postcss": "^8.x",
    "autoprefixer": "^10.x",
    "vitest": "^0.x",
    "@testing-library/react": "^14.x",
    "@playwright/test": "^1.x",
    "eslint": "^8.x",
    "prettier": "^3.x",
    "redux-devtools-extension": "^2.x"
  }
}
```

---

## Conclusion

This comprehensive frontend specification ensures SkyNet's web interface is modern, maintainable, type-safe, and performant. By following this architecture and these patterns, developers can build robust, scalable features with confidence and consistency across the project.

