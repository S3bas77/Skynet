# Quick Start Guide: SkyNet Development

**Feature**: SkyNet - University Server Administration Platform
**Date**: 2026-04-14
**Version**: 1.0.0

## Pre-requisitos

| Herramienta | Versión mínima | Verificar con |
|---|---|---|
| Node.js | 18+ | `node -v` |
| npm | 9+ | `npm -v` |
| pnpm *(recomendado)* | 8+ | `pnpm -v` |
| PostgreSQL | 13+ | `psql --version` |
| Docker Desktop | 24+ | `docker -v` |
| Git | 2.x | `git --version` |

> **pnpm vs npm**: Los comandos a continuación muestran `pnpm`. Si preferís `npm`, reemplazá cada `pnpm` por `npm` — los scripts son idénticos.

## Local Development Setup

### 1. Clone and Setup

```bash
git clone <repository-url>
cd skynet
```

### 2. Environment Configuration

Copiá los archivos de ejemplo en ambos directorios:

```bash
cp backend/.env.example backend/.env
cp frontend/.env.example frontend/.env
```

**backend/.env**:
```env
NODE_ENV=development
PORT=3000

# PostgreSQL — Docker usa estos valores para crear la base de datos
POSTGRES_USER=skynet_user
POSTGRES_PASSWORD=skynet_pass
POSTGRES_DB=skynet_db

# Prisma — debe coincidir exactamente con los valores de arriba
DATABASE_URL="postgresql://skynet_user:skynet_pass@localhost:5432/skynet_db"

JWT_SECRET="your-super-secret-jwt-key-here"
JWT_EXPIRES_IN=8h

BACKEND_URL=http://localhost:3000
FRONTEND_URL=http://localhost:5173
```

**frontend/.env**:
```env
VITE_API_URL=http://localhost:3000/api
VITE_APP_NAME=SkyNet
```

> **Sobre el puerto**: `PORT=3000` es el valor por defecto del servidor. Si tenés otro proceso corriendo en ese puerto, cambiá `PORT` a otro valor (ej: `4000`) y actualizá `VITE_API_URL` en `frontend/.env` para que coincida.

### 3. Database Setup

Iniciá el contenedor de PostgreSQL desde la **raíz del proyecto**:

```bash
docker compose up -d
```

Verificá que el contenedor esté saludable antes de continuar:

```bash
docker compose ps
# skynet-postgres debe mostrar estado "healthy"
```

Luego generá el cliente Prisma y ejecutá las migraciones:

```bash
cd backend
pnpm run prisma:generate
pnpm run prisma:migrate
```

### 4. Frontend Dependencies Setup

Install frontend dependencies:

```bash
cd frontend
pnpm install
```

**Key Frontend Dependencies** (configured in package.json):
- `react` 18+: UI library
- `react-redux` & `@reduxjs/toolkit`: State management
- `axios`: HTTP client
- `react-router-dom`: Navigation and routing
- `tailwindcss`: Styling framework
- `react-hook-form`: Form handling and validation
- `vitest`: Unit testing
- `cypress`: End-to-end testing

**Frontend Development Setup**:
```bash
# Install dependencies
pnpm install

# Verify Vite server runs
pnpm run dev
```

### 5. Seed Initial Data

```bash
cd backend
pnpm run prisma:generate
npx ts-node prisma/seed.ts
```

This creates initial users:

| Username | Password | Rol |
|---|---|---|
| `admin` | `admin123` | Administrador |
| `teacher1` | `teacher123` | Docente |

> **Warning**: Do not use these credentials in production. Change them before any deployment.

### 6. Start Development Servers

**Terminal 1 - Backend:**
```bash
cd backend
pnpm run dev
```
Server starts on http://localhost:3000

**Terminal 2 - Frontend:**
```bash
cd frontend
pnpm run dev
```
App starts on http://localhost:5173

### 7. Access the Application

1. Open http://localhost:5173 in your browser
2. Login with `admin` / `admin123`
3. Explore the dashboard and user management features

### 8. Verify Everything is Running

**Health check:**
```bash
curl http://localhost:3000/health
# Expected: { "status": "ok" }
```

## Frontend Stack Overview

### Redux Toolkit Setup
- Store configuration at `frontend/src/store/store.ts`
- Auth slice: Manages JWT token, user info, login/logout actions
- User slice: Manages user list, filters, CRUD operations
- UI slice: Manages modals, loading states, notifications
- Async thunks: Handle API calls with Redux dispatch

### Axios Configuration
- Centralized client at `frontend/src/services/apiClient.ts`
- Request interceptor: Injects JWT from Redux store into Authorization header
- Response interceptor: Handles 401 (token expired) and 403 (unauthorized) errors
- Service files: `authService.ts`, `userService.ts`, `auditService.ts`, `groupService.ts`

### React Router Setup
- Routes configured at `frontend/src/routes/appRoutes.tsx`
- ProtectedRoute component: Checks authentication and role permissions
- Layout routes: Dashboard, user management, audit logs, groups
- Redirects: Unauthenticated users → login; role mismatches → dashboard

### Tailwind CSS & React Hook Form
- Tailwind configuration at `frontend/tailwind.config.js`
- Reusable UI components in `frontend/src/components/`
- React Hook Form: Login, user create/edit, group management forms
- Spanish validation messages and error handling

## Development Workflow

### Running Tests

```bash
# Backend tests
cd backend && pnpm test

# Frontend unit tests (Vitest)
cd frontend && pnpm test

# Frontend E2E tests (Cypress)
cd frontend
npx cypress run       # headless
npx cypress open      # interactive UI
```

> Asegurate de que backend y frontend estén corriendo antes de ejecutar tests e2e.

### Linting

```bash
# Backend
cd backend && pnpm run lint

# Frontend
cd frontend && pnpm run lint

# Fix lint issues automatically
cd backend && pnpm run lint:fix
cd frontend && pnpm run lint:fix
```

### Database Management

```bash
cd backend

# View database
npx prisma studio

# Create migration
npx prisma migrate dev --name <migration-name>

# Reset database
npx prisma migrate reset
```

### Code Quality

```bash
# Lint code
pnpm run lint

# Format code
pnpm run format

# Type check
npx tsc --noEmit
```

## Project Structure

```
skynet/
├── backend/                 # Node.js/Express API
│   ├── src/
│   │   ├── config/         # Database, auth config
│   │   ├── controllers/    # Route handlers
│   │   ├── middleware/     # Auth, validation
│   │   ├── services/       # Business logic
│   │   ├── routes/         # API routes
│   │   ├── types/          # TypeScript types
│   │   ├── constants/      # Role/status enums
│   │   └── utils/          # Helpers
│   ├── prisma/             # Database schema & migrations
│   └── tests/              # Backend tests
└── frontend/                # React/Vite app
    ├── src/
    │   ├── components/     # UI components
    │   ├── pages/          # Page components
    │   ├── services/       # API client
    │   ├── hooks/          # React hooks
    │   ├── types/          # TypeScript types
    │   ├── constants/      # Role/status enums
    │   ├── contexts/       # React contexts
    │   └── i18n/           # Spanish translations
    └── tests/              # Frontend tests
```

## Key Development Commands

### Backend
```bash
cd backend
pnpm run dev          # Start dev server with hot reload
pnpm run build        # Build for production
pnpm start            # Start production server
pnpm test             # Run tests
pnpm run lint         # Lint code
pnpm run lint:fix     # Fix lint issues automatically
pnpm run format       # Format code
pnpm run prisma:generate  # Regenerate Prisma client
pnpm run prisma:migrate   # Run pending migrations
```

### Frontend
```bash
cd frontend
pnpm run dev          # Start dev server (http://localhost:5173)
pnpm run build        # Build for production
pnpm run preview      # Preview production build
pnpm test             # Run tests
pnpm run lint         # Lint code
pnpm run lint:fix     # Fix lint issues automatically
pnpm run format       # Format code
```

## URLs de acceso

| Servicio | URL | Puerto |
|---|---|---|
| Frontend (Vite) | http://localhost:5173 | 5173 |
| Backend (Express) | http://localhost:3000 | 3000 |
| API base | http://localhost:3000/api | 3000 |
| Health check | http://localhost:3000/health | 3000 |
| PostgreSQL | localhost:5432 | 5432 |
| Prisma Studio | http://localhost:5555 | 5555 |

## API Testing

Use the following tools to test the API:

### cURL Examples

**Login**:
```bash
curl -X POST http://localhost:3000/api/auth/login \
  -H "Content-Type: application/json" \
  -d '{"username":"admin","password":"admin123"}'
```

**Get Users** (replace TOKEN with actual JWT):
```bash
curl -X GET http://localhost:3000/api/users \
  -H "Authorization: Bearer TOKEN"
```

### Postman Collection

Import `contracts/postman_collection.json` for complete API testing.

## Troubleshooting

### Puerto en uso

```
Error: EADDRINUSE: address already in use :::3000
```

Liberá el puerto o cambiá `PORT` en `backend/.env` a otro valor (ej: `4000`) y actualizá `VITE_API_URL` en `frontend/.env` para que coincida:

```bash
# Windows
netstat -ano | findstr :3000
taskkill /PID <PID> /F

# Linux/macOS
lsof -ti:3000 | xargs kill -9
```

### Docker no iniciado

```
Error response from daemon: Cannot connect to the Docker daemon
```

Abrí Docker Desktop y esperá a que termine de iniciar antes de volver a ejecutar `docker compose up -d`.

### Database connection fails

- Ensure Docker is running: `docker compose ps` (status must be `healthy`)
- Check `DATABASE_URL` in `backend/.env`
- Verify `POSTGRES_USER`, `POSTGRES_PASSWORD` y `POSTGRES_DB` coinciden con `DATABASE_URL`

Si el volumen quedó con credenciales viejas:

```bash
docker compose down -v
docker compose up -d
```

### Migraciones fallidas

Si las migraciones quedaron en estado inconsistente:

```bash
cd backend
npx prisma migrate reset    # ¡Borra todos los datos!
npx prisma migrate dev
```

### CORS errors

- Check `VITE_API_URL` in `frontend/.env`
- Ensure backend allows frontend origin
- Verificá que el puerto en `VITE_API_URL` coincida con `PORT` del backend

### Authentication fails

- Verify `JWT_SECRET` is set in `backend/.env`
- Check if user exists in database
- Ensure password is correct

### TypeScript errors

```bash
# Backend
cd backend && npx tsc --noEmit

# Frontend
cd frontend && npx tsc --noEmit
```

### Logs

- Backend logs: Check terminal output or `logs/` directory
- Frontend logs: Browser developer console
- Database logs: PostgreSQL logs

## Deployment

For production deployment:

1. Set `NODE_ENV=production`
2. Use strong `JWT_SECRET`
3. Configure production database
4. Set up HTTPS
5. Configure CORS for production domain
6. Run database migrations
7. Build frontend: `pnpm run build`
8. Start backend: `pnpm start`

## Getting Help

- Check the [spec.md](spec.md) for detailed requirements
- Review [plan.md](plan.md) for architecture decisions
- See [contracts/](contracts/) for API documentation
- Check [data-model.md](data-model.md) for database schema
