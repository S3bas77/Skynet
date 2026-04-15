# Implementation Plan: SkyNet

**Branch**: `001-skynet` | **Date**: 2026-04-14 | **Spec**: [specs/001-skynet/spec.md](specs/001-skynet/spec.md)
**Input**: Feature specification from `/specs/001-skynet/spec.md`

## Summary

SkyNet is a web administrative platform for university server user and group management with remote access. Implementation uses React + Vite frontend, Node.js + Express + TypeScript backend, PostgreSQL database, JWT authentication, and modular monolithic architecture.

## Scope & Requirements

- Remote web administration for university server user and group management.
- Must support authentication, RBAC, user CRUD, audit logging, dashboard metrics, group management, and inactivity detection according to the PRD.
- Must preserve PRD boundaries: no real-time server command execution, no external heavy integrations, no mobile app, and no distributed microservices.
- ServerSnapshot data is collected on-demand with 30-second minimum refresh interval; MVP uses mocked metrics with clear path to real metrics integration.

## Implementation Decisions

**Language/Version**: Node.js 18+ (backend), TypeScript 5.0+ (backend & frontend), JavaScript ES2020+ (frontend)  
**Frontend Stack**: React 18+, Vite, Redux Toolkit, Axios, React Router, Tailwind CSS, React Hook Form  
**Backend Stack**: Express.js, PostgreSQL, Prisma ORM, JWT, bcrypt  
**Testing**: Jest for backend, Vitest for frontend unit tests, Playwright for E2E  
**Storage**: PostgreSQL database  
**State Management**: Redux Toolkit with Redux DevTools  
**HTTP Client**: Axios with centralized API service layer and interceptors  
**Routing**: React Router v6 with protected route guards  
**Styling**: Tailwind CSS for utility-first responsive design  
**Forms**: React Hook Form for optimized form handling and validation  
**Target Platform**: Modern web browsers (Chrome, Firefox, Safari, Edge)  
**Project Type**: Web application (frontend + backend)  
**Performance Goals**: <2s page load, <500ms API response for CRUD operations  
**Constraints**: Remote access without VPN, Spanish UI, America/La_Paz timezone, secure authentication  
**Scale/Scope**: University server administration (moderate concurrent users, <1000 entities)  
**Metrics Collection (MVP)**: On-demand collection with 30-second freshness interval; mocked MetricsService for development; DashboardService caches latest ServerSnapshot to avoid excessive collection  
**Password Reset (MVP)**: System-generated temporary password (12 char) with mandatory password change on next login; only admins can reset; reduces security risk of admin knowing passwords  
**JWT Strategy (MVP)**: Stateless HS256 tokens with 8-hour expiration; no refresh tokens; login endpoint returns token and user info; logout is client-side token removal + optional backend audit log; no token blacklist required
**Activity Tracking (MVP)**: `last_activity_at` updated asynchronously on every authenticated API request (excluding login/logout/password-change); triggers inactivity detection after 90+ days with no updates
**Inactivity Detection Job (MVP)**: Scheduled to run once per day (24-hour interval) to evaluate and transition users based on 90+180 day thresholds

## Constitution Check

*GATE: Must pass before Phase 0 research. Re-check after Phase 1 design.*

- **Spec-First Delivery**: This plan directly implements the requirements in [specs/001-skynet/spec.md](specs/001-skynet/spec.md) without adding scope. All features (authentication, RBAC, user management, logs, dashboard, groups) are documented in the spec.
- **Independent, Testable Increments**: MVP features are prioritized (P0 first: auth, RBAC, users, logs, dashboard; P1: groups). Each can be implemented and tested independently - e.g., authentication can be verified without user management.
- **Verification Before Merge**: Automated tests: Jest for backend unit tests, Vitest for frontend, Playwright for E2E user flows. Manual validation: test all acceptance scenarios from spec, verify Spanish UI, timezone handling, and remote access.
- **Template and Context Synchronization**: None required - this is a new feature implementation without changes to templates or agent context.
- **Simplicity and Traceable Decisions**: No violations - modular monolithic architecture is the simplest approach for this scale. All decisions are traceable to user requirements and technical constraints.

## Project Structure

### Documentation (this feature)

```text
specs/001-skynet/
├── plan.md
├── research.md
├── data-model.md
├── quickstart.md
├── contracts/
└── tasks.md
```

### Source Code (repository root)

```text
backend/
├── src/
│   ├── config/
│   ├── controllers/
│   ├── middleware/
│   ├── models/
│   ├── services/
│   ├── utils/
│   ├── constants/
│   ├── routes/
│   └── types/
├── tests/
│   ├── unit/
│   ├── integration/
│   └── e2e/
├── prisma/
├── package.json
└── tsconfig.json

frontend/
├── src/
│   ├── components/       (Reusable UI components: Button, Input, Table, Modal, Card, etc.)
│   ├── pages/            (Page components: LoginPage, DashboardPage, UserListPage, UserFormPage, etc.)
│   ├── store/            (Redux Toolkit: slices for auth, users, ui, roles; store configuration)
│   ├── services/         (API service layer: authService.ts, userService.ts, auditService.ts, etc. using Axios)
│   ├── hooks/            (Custom React hooks: useAuth, useUsers, useForm, useRole, etc.)
│   ├── routes/           (React Router configuration: appRoutes.tsx, ProtectedRoute component)
│   ├── i18n/             (Spanish localization: es.ts with all translations)
│   ├── types/            (TypeScript entity types: User, Group, AuditLog, etc.)
│   ├── constants/        (Constants: ROLE_VALUES, STATUS_VALUES, API_ENDPOINTS, etc.)
│   ├── utils/            (Utility functions: formatDate, validators, helpers, etc.)
│   ├── styles/           (Global styles, Tailwind configuration overrides if needed)
│   ├── main.tsx          (React entry point)
│   └── App.tsx           (Root component with Router provider, Redux provider, i18n setup)
├── tests/
│   ├── unit/             (Vitest: component tests, utility tests, Redux slice tests)
│   └── e2e/              (Playwright: login flow, user CRUD, protected routes, audit logs)
├── public/               (Static assets: favicon, icons, etc.)
├── package.json          (npm dependencies: React, Redux Toolkit, Axios, React Router, Tailwind, React Hook Form, etc.)
├── tsconfig.json         (TypeScript configuration)
├── vite.config.ts        (Vite build configuration)
├── tailwind.config.js    (Tailwind CSS configuration)
└── .env.example          (Environment variables template: VITE_API_URL, etc.)
```

**Structure Decision**: Separate frontend and backend directories with local type definitions. Backend owns entity types in `backend/src/types/` (derived from Prisma models and used in API responses); frontend mirrors these in `frontend/src/types/entities.ts` for type safety on API responses. No monorepo/npm workspaces complexity—simpler build process and easier local development.

## Complexity Tracking

No violations of simplicity principle. The modular monolithic architecture with separate frontend/backend is the simplest approach that satisfies the requirements without unnecessary complexity.
