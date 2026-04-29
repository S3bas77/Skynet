---
description: "Generated task list for SkyNet feature implementation"
---

# Tasks: SkyNet

**Design inputs**: `specs/001-skynet/spec.md`, `specs/001-skynet/plan.md`, `specs/001-skynet/data-model.md`, `specs/001-skynet/contracts/api-contracts.md`

## Phase 1: Setup

- [ ] T001 Initialize backend project files in `backend/package.json` and `backend/tsconfig.json`
- [ ] T002 Initialize frontend project files in `frontend/package.json` and `frontend/tsconfig.json`
- [ ] T003 Create backend scaffold directories `backend/src/`, `backend/src/controllers/`, `backend/src/routes/`, `backend/src/services/`, `backend/src/middleware/`, `backend/src/utils/`, `backend/prisma/`, `backend/tests/`
- [ ] T004 Create frontend scaffold directories `frontend/src/`, `frontend/src/pages/`, `frontend/src/components/`, `frontend/src/services/`, `frontend/src/contexts/`, `frontend/src/types/`, `frontend/src/constants/`, `frontend/src/i18n/`, `frontend/tests/`
- [ ] T005 Create backend types directory `backend/src/types/` and frontend types and constants directories `frontend/src/types/` and `frontend/src/constants/` for local definitions
- [x] T006 Add environment examples in `.env.example`, `backend/.env.example`, and `frontend/.env.example`
- [ ] T007 Configure ESLint and Prettier for backend and frontend in `backend/.eslintrc.js`, `frontend/.eslintrc.js`, `backend/.prettierrc`, and `frontend/.prettierrc`
- [ ] T008 Add repository setup notes in `specs/001-skynet/quickstart.md`
- [ ] T009 Create backend app entrypoint in `backend/src/app.ts` with middleware registration order: request (JSON/CORS), error handling, then auth, then activity tracking, then routes (enforces activity.middleware.ts runs after auth); create server start logic in `backend/src/server.ts`
- [ ] T010 Create frontend app entrypoint and main application shell in `frontend/src/main.tsx` and `frontend/src/App.tsx`

## Phase 2: Foundational

- [ ] T011 Create PostgreSQL connection and Prisma client configuration in `backend/prisma/schema.prisma` and `backend/src/config/database.ts`
- [x] T011a Provision local PostgreSQL with root `docker-compose.yml` (`db` service, `skynet-postgres` container, `db_data` persistent volume, exposed `5432` port) and set `DATABASE_URL=postgresql://skynet_user:skynet_pass@localhost:5432/skynet?schema=public` in `backend/.env.example` and the task documentation; run `docker compose up -d`, `cd backend && npx prisma generate`, `cd backend && npx prisma migrate dev --name init` (dev) or `cd backend && npx prisma migrate deploy` (CI/production), then verify with `cd backend && npx prisma migrate status` or `cd backend && npx prisma db pull`
- [ ] T012 Define `User`, `Group`, `GroupMembership`, `AuditLog`, and `ServerSnapshot` models in `backend/prisma/schema.prisma`
- [ ] T013 Create backend entity type definitions for `User`, `Group`, `AuditLog`, and `ServerSnapshot` in `backend/src/types/entities.ts` (derived from Prisma models; used for API responses and service layer)
- [ ] T013a Create frontend entity type definitions for `User`, `Group`, `AuditLog`, and `ServerSnapshot` in `frontend/src/types/entities.ts` (mirrors backend types for API response handling)
- [ ] T014 Create backend role and status constants in `backend/src/constants/roles.ts` and `backend/src/constants/status.ts` (used in service layer, validation, and API responses); define ROLE_VALUES=['admin','teacher','student'] and STATUS_VALUES=['active','blocked','deactivated','pending_deletion']
- [ ] T014a Create frontend role and status constants in `frontend/src/constants/roles.ts` and `frontend/src/constants/status.ts` mirroring backend values for UI dropdowns and role-based conditional rendering
- [ ] T015 Add backend localized response helpers in `backend/src/utils/response.ts`
- [ ] T016 Add backend error handling middleware in `backend/src/middleware/error.middleware.ts`
- [ ] T017 Add backend request middleware for JSON, CORS, and language in `backend/src/middleware/request.middleware.ts`
- [ ] T018 Add backend timezone normalization utility in `backend/src/utils/timezone.ts` for `America/La_Paz`
- [ ] T019 Add frontend protected route wrapper in `frontend/src/components/ProtectedRoute.tsx`
- [ ] T020 Add frontend routing configuration in `frontend/src/routes/appRoutes.tsx`
- [ ] T021 Add frontend Spanish locale support in `frontend/src/i18n/index.ts` and `frontend/src/i18n/es.ts`
- [ ] T022 Configure backend Jest runner in `backend/jest.config.ts` and initial unit test setup in `backend/tests/unit/sample.test.ts`
- [ ] T023 Configure frontend Vitest runner in `frontend/vite.config.ts` and initial unit test setup in `frontend/tests/unit/sample.test.ts`
- [ ] T023a [Foundational] Add activity tracking middleware in `backend/src/middleware/activity.middleware.ts` to update user `last_activity_at` asynchronously on successful authenticated requests (excludes login, logout, password-change endpoints); must run after auth middleware but not block request response
- [ ] T023b [Foundational] Configure Redux Toolkit store in `frontend/src/store/store.ts` with slices: AuthSlice (token, user, loginStatus), UserSlice (userList, filters, selectedUser), UISlice (loadingState, modals, notifications), RoleSlice (currentRole, permissions); include Redux DevTools middleware
- [ ] T023c [Foundational] Create Axios API client at `frontend/src/services/apiClient.ts` with baseURL configuration, request interceptor (inject JWT from Redux store), response interceptor (handle 401/403 errors and dispatch logout action), timeout configuration (30 seconds)
- [ ] T023d [Foundational] Configure React Router at `frontend/src/routes/appRoutes.tsx` with public routes (/login), protected routes (dashboard, users, groups, audit-logs), role-based access control guards, redirect logic for unauthorized access
- [ ] T023e [Foundational] Set up Tailwind CSS configuration at `frontend/tailwind.config.js` and `frontend/src/styles/globals.css` with custom color palette, spacing, typography; integrate with Vite build process
- [ ] T023f [Foundational] Create reusable UI components in `frontend/src/components/`: Button, Input, Select, Table, Modal, Card, FormGroup, FormError with Tailwind CSS styling and TypeScript types
- [ ] T023g [Foundational] Configure React Hook Form integration in `frontend/src/utils/formHelpers.ts` with custom validation helpers, Spanish error messages, form field mapping for login, user CRUD, and group management forms

## Phase 3: User Story 1 - Administrator Authenticates and Views Dashboard (P0)

- [ ] T024 [US1] Add password hashing and verification utilities in `backend/src/utils/password.ts`
- [ ] T024a [US1] Add temporary password generation utility in `backend/src/utils/password.ts` (12-character random alphanumeric)
- [ ] T025 [US1] Add JWT generation and validation utilities in `backend/src/utils/jwt.ts` with 8-hour expiration, HS256 signing, and payload structure (userId, username, email, role, must_change_password)
- [ ] T026 [US1] Create auth service in `backend/src/services/auth.service.ts` to validate credentials, generate JWT token with 8-hour expiration, and return token + user info on successful login
- [ ] T027 [US1] Create authentication middleware in `backend/src/middleware/auth.middleware.ts` that: extracts Bearer token from Authorization header, validates signature using SECRET_KEY, checks expiration and returns 401 if expired, rejects blocked/deactivated/pending_deletion users, checks must_change_password flag and redirects to password change if true, attaches decoded token claims to request.user (activity update handled separately by activity.middleware.ts)
- [ ] T027a [US1] Add backend login status validation in `backend/src/middleware/auth.middleware.ts` to enforce blocked, deactivated, and pending_deletion user rejection during login; return 401 with appropriate error message
- [ ] T028 [US1] Create authorization middleware in `backend/src/middleware/authorization.middleware.ts` to enforce admin and teacher permissions
- [ ] T029 [US1] Create auth routes in `backend/src/routes/auth.routes.ts` with `POST /api/auth/login` (returns JWT token + user info with 8-hour expiration) and `DELETE /api/auth/logout` (logs action to audit trail; no token blacklist required)
- [ ] T030 [US1] Create metrics service in `backend/src/services/metrics.service.ts` that collects or mocks server metrics and returns ServerSnapshot data
- [ ] T031 [US1] Create dashboard service in `backend/src/services/dashboard.service.ts` that manages ServerSnapshot caching (30-second freshness), calls MetricsService when needed, and returns combined metrics + user/group counts
- [ ] T032 [US1] Create dashboard route in `backend/src/routes/dashboard.routes.ts` implementing `GET /api/dashboard`
- [ ] T033 [US1] Create Redux AuthSlice thunk `loginUser` in `frontend/src/store/slices/authSlice.ts` that calls `/api/auth/login`, stores JWT token in localStorage, dispatches AuthSlice.setUser with user info, handles errors with Spanish messages
- [ ] T033a [US1] Create Axios auth service at `frontend/src/services/authService.ts` with login and logout methods that return promises; integration with Redux thunks for state management
- [ ] T034 [US1] Create login page in `frontend/src/pages/LoginPage.tsx` using React Hook Form for username/email and password validation, Tailwind CSS for styling, Spanish validation messages, dispatch loginUser thunk on submit, redirect to dashboard on success or password-change page if must_change_password=true
- [ ] T035 [US1] Create dashboard page in `frontend/src/pages/DashboardPage.tsx` using Redux selector to get user info, display server metrics from API with fallback text `No disponible`, show user counts and group counts, use Tailwind CSS cards and grid layout
- [ ] T036 [US1] Add ProtectedRoute component at `frontend/src/routes/ProtectedRoute.tsx` that checks Redux auth state, verifies user role for route access, redirects unauthorized users to login or dashboard
- [ ] T037 [US1] Create backend integration tests in `backend/tests/integration/auth-dashboard.test.ts` for login (token generation and format), protected route access with valid token (200 OK), expired token (401 Unauthorized), invalid token signature (401 Unauthorized), logout action (audit log created), and dashboard metrics response
- [ ] T038 [US1] Create frontend E2E test in `frontend/tests/e2e/login-dashboard.test.ts` using Playwright for successful login (JWT stored in localStorage, Redux auth state updated, user redirected), token expiration (401 error triggers logout in Redux), logout behavior (token removed from localStorage, Redux state cleared, redirect to login)

## Phase 4: User Story 2 - Administrator Manages Users (P0)

- [ ] T039 [US2] Create user service in `backend/src/services/user.service.ts` for create, read, update, delete, block, unblock, and reactivate operations; password reset generates temporary password and sets must_change_password flag; reactivate changes status from deactivated/pending_deletion to active
- [ ] T040 [US2] Create user controller in `backend/src/controllers/user.controller.ts` exposing CRUD, block/unblock/reactivate actions, and reset-password (returns temporary password only)
- [ ] T041 [US2] Create user routes in `backend/src/routes/user.routes.ts` with `GET /api/users`, `GET /api/users/:id`, `POST /api/users`, `PUT /api/users/:id`, `DELETE /api/users/:id`, `POST /api/users/:id/block`, `POST /api/users/:id/unblock`, `POST /api/users/:id/reactivate`, `POST /api/users/:id/reset-password` (returns temporary password)
- [x] T042 [US2] Add backend user validation in `backend/src/validators/user.validator.ts` including unique username/email, role restrictions (teachers cannot create/edit admin users, can only create teacher/student roles), and last admin protection
- [ ] T043 [US2] Create frontend user list page in `frontend/src/pages/UserListPage.tsx` with filters for role and status; hide admin users from teacher view
- [ ] T044 [US2] Create frontend user form page in `frontend/src/pages/UserFormPage.tsx` for create/edit with role-based field restrictions (admins: all fields; teachers: username/full_name/email/role on creation, full_name/email on edit)
- [ ] T045 [US2] Create frontend user service in `frontend/src/services/userService.ts` for user API calls with role-based permission checking
- [ ] T046 [US2] Create frontend components `frontend/src/components/UserTable.tsx` and `frontend/src/components/UserStatusBadge.tsx`
- [ ] T047 [US2] Create frontend password change modal in `frontend/src/components/PasswordChangeModal.tsx` for mandatory password change after reset or first login
- [ ] T048 [US2] Create backend integration tests in `backend/tests/integration/users.test.ts` for creation, block/unblock/reactivate, delete, password reset (temporary password generation), must_change_password flow, and last-admin deletion protection
- [ ] T049 [US2] Create frontend unit tests in `frontend/tests/unit/components/UserTable.test.tsx`
- [ ] T050 [US2] Create frontend E2E test in `frontend/tests/e2e/user-management.test.ts` for admin user CRUD flow
- [ ] T050a [US2] Create frontend password change page in `frontend/src/pages/PasswordChangePage.tsx` for mandatory password change flow triggered by must_change_password JWT flag

## Phase 5: User Story 3 - Administrator Views Audit Logs (P0)

- [ ] T051 [US3] Create audit service in `backend/src/services/audit.service.ts` to record critical actions and preserve logs after user deletion
- [ ] T052 [US3] Create audit middleware in `backend/src/middleware/audit.middleware.ts` to log login, logout, user CRUD, group changes, and status transitions
- [ ] T053 [US3] Create audit controller in `backend/src/controllers/audit.controller.ts` for `GET /api/audit-logs` with filters
- [ ] T054 [US3] Create audit routes in `backend/src/routes/audit.routes.ts` implementing `GET /api/audit-logs`
- [ ] T055 [US3] Create frontend audit logs page in `frontend/src/pages/AuditLogsPage.tsx` with role-based visibility and filter controls
- [ ] T056 [US3] Create frontend audit service in `frontend/src/services/auditService.ts` for audit log API calls
- [ ] T057 [US3] Create backend integration tests in `backend/tests/integration/audit-logs.test.ts` for admin full access and teacher own-log access
- [ ] T058 [US3] Create frontend unit tests in `frontend/tests/unit/pages/AuditLogsPage.test.tsx`
- [ ] T059 [US3] Create frontend E2E test in `frontend/tests/e2e/audit-logs.test.ts` for audit log filtering and role-based visibility

## Phase 6: User Story 4 - Administrator Manages Groups (P1)

- [ ] T060 [US4] Create group service in `backend/src/services/group.service.ts` with group CRUD and membership management
- [ ] T061 [US4] Create group controller in `backend/src/controllers/group.controller.ts` exposing group endpoints and membership actions
- [ ] T062 [US4] Create group routes in `backend/src/routes/group.routes.ts` with group list, detail, create, update, delete, add member, and remove member actions
- [ ] T063 [US4] Add backend group validation in `backend/src/validators/group.validator.ts` preventing deletion when members exist and enforcing group account member constraints
- [ ] T064 [US4] Create frontend groups page in `frontend/src/pages/GroupsPage.tsx` with group list, create/edit UI, and membership assignment
- [ ] T065 [US4] Create frontend group service in `frontend/src/services/groupService.ts` for group API calls
- [ ] T066 [US4] Create frontend components `frontend/src/components/GroupForm.tsx` and `frontend/src/components/GroupMembersTable.tsx`
- [ ] T067 [US4] Create backend integration tests in `backend/tests/integration/groups.test.ts` for group CRUD, membership add/remove, and delete-with-members protection
- [ ] T068 [US4] Create frontend unit tests in `frontend/tests/unit/components/GroupForm.test.tsx`

## Phase 7: User Story 5 - System Detects Inactive Users (P2)

- [ ] T069 [US5] Create inactivity service in `backend/src/services/inactivity.service.ts` to evaluate and update user status: deactivated after 90+ days of no activity from `last_activity_at`, pending_deletion after 180+ additional days of no activity from `deactivated_at`; service reads `last_activity_at` to determine inactivity (no longer updates this field; activity.middleware.ts handles updates)
- [ ] T070 [US5] Create scheduled inactivity job in `backend/src/jobs/inactivity.job.ts` or `backend/src/services/inactivityJob.ts`
- [ ] T072 [US5] Create backend unit tests in `backend/tests/unit/services/inactivity.service.test.ts`
- [ ] T073 [US5] Create backend integration tests in `backend/tests/integration/inactivity.test.ts` for status transitions (active → deactivated → pending_deletion), login rejection for deactivated/pending_deletion users, and admin reactivate flow (deactivated/pending_deletion → active)

## Phase 8: Polish & Cross-Cutting Concerns

- [ ] T074 Add Spanish response messages and error code mapping in `backend/src/utils/response.ts`
- [ ] T075 Normalize all backend timestamps to `America/La_Paz` in `backend/src/utils/timezone.ts`
- [ ] T076 Verify implemented backend routes against `specs/001-skynet/contracts/api-contracts.md`
- [ ] T077 Create frontend E2E protected routing test in `frontend/tests/e2e/protected-routing.test.ts`
- [ ] T078 Finalize `specs/001-skynet/quickstart.md` with validated setup commands
- [ ] T079 Create backend integration tests in `backend/tests/integration/status-codes.test.ts` for 401, 403, and 409 responses
- [ ] T079a [US2] Add password reset acceptance test covering temporary password display, must_change_password flag, forced change on next login, and 403 for teachers

## Dependencies & Execution Order

- Phase 1 Setup: no dependencies, start immediately (initialize projects, configure tools).
- Phase 2 Foundational: depends on Phase 1 (database, backend middleware, frontend Redux/Axios/Router/Tailwind/React Hook Form setup).
- Phase 3 US1 Authentication and Dashboard: depends on Phase 2 completion (backend auth routes + frontend Redux auth, login page, dashboard).
- Phase 4 US2 User Management: depends on Phase 2 and Phase 3 auth + authorization infrastructure.
- Phase 5 US3 Audit Logs: depends on Phase 2 and user action hooks from Phase 4.
- Phase 6 US4 Groups: depends on Phase 2 and Phase 4 user entity readiness.
- Phase 7 US5 Inactivity Detection: depends on Phase 2 and Phase 3 (activity tracking middleware and login validation).
- Phase 8 Polish: depends on all previous phases (final tests, documentation, endpoint verification).

## Parallel Opportunities

- Setup and Foundational scaffolding tasks can run in parallel across backend and frontend teams.
- Backend auth, dashboard, user management, audit logs, and groups tasks can be split into focused parallel streams after Phase 2.
- Frontend UI tasks for Login, Dashboard, Users, Audit Logs, and Groups can proceed in parallel with backend service development when APIs are defined.
- Test tasks flagged by story can run in parallel once the corresponding implementation components are available.

## MVP Scope Suggestion

- Deliver Phase 1 and Phase 2 plus Phase 3 (US1) first: backend auth, protected dashboard, and Spanish login flow.
- Add Phase 4 (US2) next to enable actual administration of users.
- Phase 5 (US3) audit logs and Phase 6 (US4) group management follow to complete core administrative use cases.
