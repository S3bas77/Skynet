# Quick Start Guide: SkyNet Development

**Feature**: SkyNet - University Server Administration Platform
**Date**: 2026-04-14
**Version**: 1.0.0

## Prerequisites

- Node.js 18+ and npm
- PostgreSQL 13+
- Git

## Local Development Setup

### 1. Clone and Setup

```bash
git clone <repository-url>
cd skynet
npm install
```

### 2. Database Setup

```bash
# Create PostgreSQL database
createdb skynet_dev

# Install Prisma CLI globally (if not already installed)
npm install -g prisma

# Generate Prisma client and run migrations
cd backend
npx prisma generate
npx prisma db push
```

### 3. Frontend Dependencies Setup

Install frontend dependencies:

```bash
cd frontend
npm install
```

**Key Frontend Dependencies** (configured in package.json):
- `react` 18+: UI library
- `react-redux` & `@reduxjs/toolkit`: State management
- `axios`: HTTP client
- `react-router-dom`: Navigation and routing
- `tailwindcss`: Styling framework
- `react-hook-form`: Form handling and validation
- `vitest`: Unit testing
- `@playwright/test`: End-to-end testing

**Frontend Development Setup**:
```bash
# Install dependencies
npm install

# Verify Vite server runs
npm run dev
```

### 4. Environment Configuration

Create `.env` files in both `backend/` and `frontend/` directories:

**backend/.env**:
```env
DATABASE_URL="postgresql://username:password@localhost:5432/skynet_dev"
JWT_SECRET="your-super-secret-jwt-key-here"
PORT=3001
NODE_ENV=development
TZ=America/La_Paz
```

**frontend/.env**:
```env
VITE_API_URL=http://localhost:3001/api
VITE_APP_NAME=SkyNet
VITE_JWT_EXPIRATION_HOURS=8
```

### 5. Seed Initial Data

```bash
cd backend
npm run seed
```

This creates an initial admin user:
- Username: `admin`
- Password: `admin123` (change in production!)

### 6. Start Development Servers

**Terminal 1 - Backend:**
```bash
cd backend
npm run dev
```
Server starts on http://localhost:3001

**Terminal 2 - Frontend:**
```bash
cd frontend
npm run dev
```
App starts on http://localhost:5173

### 7. Access the Application

1. Open http://localhost:5173 in your browser
2. Login with admin/admin123
3. Explore the dashboard and user management features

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
cd backend
npm test

# Frontend tests
cd frontend
npm test

# E2E tests
npm run test:e2e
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
npm run lint

# Format code
npm run format

# Type check
npm run type-check
```
### Fix lint issues automatically

```bash
npm run lint:fix

## Project Structure

```
skynet/
├── backend/                 # Node.js/Express API
│   ├── src/
│   │   ├── config/         # Database, auth config
│   │   ├── controllers/    # Route handlers
│   │   ├── middleware/     # Auth, validation
│   │   ├── models/         # Prisma models
│   │   ├── services/       # Business logic
│   │   ├── routes/         # API routes
│   │   ├── types/          # TypeScript types
│   │   ├── constants/      # Role/status enums
│   │   └── utils/          # Helpers
│   ├── prisma/             # Database schema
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
npm run dev          # Start dev server with hot reload
npm run build        # Build for production
npm run start        # Start production server
npm test            # Run tests
npm run lint        # Lint code
```

### Frontend
```bash
npm run dev          # Start dev server
npm run build        # Build for production
npm run preview      # Preview production build
npm test            # Run tests
npm run lint        # Lint code
```

## API Testing

Use the following tools to test the API:

### cURL Examples

**Login**:
```bash
curl -X POST http://localhost:3001/api/auth/login \
  -H "Content-Type: application/json" \
  -d '{"username":"admin","password":"admin123"}'
```

**Get Users** (replace TOKEN with actual JWT):
```bash
curl -X GET http://localhost:3001/api/users \
  -H "Authorization: Bearer TOKEN"
```

### Postman Collection

Import `contracts/postman_collection.json` for complete API testing.

## Troubleshooting

### Common Issues

1. **Database connection fails**
   - Ensure PostgreSQL is running
   - Check DATABASE_URL in .env
   - Verify database exists: `createdb skynet_dev`

2. **CORS errors**
   - Check VITE_API_URL in frontend/.env
   - Ensure backend allows frontend origin

3. **Authentication fails**
   - Verify JWT_SECRET is set
   - Check if user exists in database
   - Ensure password is correct

4. **TypeScript errors**
   - Run `npm run type-check` to see detailed errors
   - Check TypeScript configuration

### Logs

- Backend logs: Check terminal output or `logs/` directory
- Frontend logs: Browser developer console
- Database logs: PostgreSQL logs

## Deployment

For production deployment:

1. Set `NODE_ENV=production`
2. Use strong JWT_SECRET
3. Configure production database
4. Set up HTTPS
5. Configure CORS for production domain
6. Run database migrations
7. Build frontend: `npm run build`
8. Start backend: `npm run start`

## Getting Help

- Check the [spec.md](spec.md) for detailed requirements
- Review [plan.md](plan.md) for architecture decisions
- See [contracts/](contracts/) for API documentation
- Check [data-model.md](data-model.md) for database schema</content>
<parameter name="filePath">/Users/mazenabuhamdan/SkyNet/specs/001-skynet/quickstart.md