# Feature Specification: SkyNet

**Feature Branch**: `001-skynet`  
**Created**: 2026-04-14  
**Status**: Draft  
**Input**: User description: "Lee el archivo docs/PRD_SkyNet.md y úsalo como fuente de verdad para generar la especificación de SkyNet. No inventes requisitos fuera del PRD. Si algo falta, márcalo como supuesto explícito."

## User Scenarios & Testing *(mandatory)*

### User Story 1 - Administrator Authenticates and Views Dashboard (Priority: P0)

As an administrator, I want to securely log in to the SkyNet system remotely without VPN and view the server dashboard with basic metrics to monitor server health.

**Why this priority**: This provides the core access mechanism and basic monitoring functionality, essential for remote administration.

**Independent Test**: Can be fully tested by successful login and dashboard display, delivering remote access and basic monitoring value.

**Acceptance Scenarios**:

1. **Given** a valid administrator account exists, **When** I enter correct username and password, **Then** I am authenticated and redirected to the dashboard.
2. **Given** I am authenticated as admin, **When** I access the dashboard, **Then** I see server status, RAM usage, disk usage, and user counts.
3. **Given** server metrics are partially unavailable, **When** I view the dashboard, **Then** available metrics display and unavailable ones show "No disponible".
4. **Given** I have an expired or invalid session, **When** I access protected routes, **Then** I am redirected to login with 401 error.

---

### User Story 2 - Administrator Manages Users (Priority: P0)

As an administrator, I want to create, view, edit, block, unblock, and delete users to control server access permissions.

**Why this priority**: User management is the primary administrative function for server access control.

**Independent Test**: Can be tested through complete user CRUD operations, delivering user administration capability.

**Acceptance Scenarios**:

1. **Given** I am authenticated as admin, **When** I create a new user with valid data, **Then** the user is created and appears in the user list.
2. **Given** a user exists, **When** I block the user, **Then** the user cannot log in and status changes to blocked.
3. **Given** a blocked user, **When** I unblock the user, **Then** the user can log in again.
4. **Given** a user exists, **When** I delete the user (not last admin), **Then** the user is removed and cannot log in.
5. **Given** a user exists, **When** I reset the user's password, **Then** system generates a temporary password, returns it to admin, and requires user to change password on next login.
6. **Given** I try to delete the last active admin, **When** I attempt deletion, **Then** the operation fails with 409 error.
7. **Given** I am authenticated as teacher, **When** I create a new user with role 'student', **Then** the user is created with those fields: username, full_name, email, role.
8. **Given** I am authenticated as teacher, **When** I try to create a user with role 'admin', **Then** the operation fails with 403 Forbidden.
9. **Given** I am authenticated as teacher, **When** I view users, **Then** I see only teacher and student users, not admin users.
10. **Given** I am authenticated as teacher, **When** I edit a student user's full_name and email, **Then** the changes are saved and visible.
11. **Given** I am authenticated as teacher, **When** I try to reset a user's password, **Then** the operation fails with 403 Forbidden.

---

### User Story 3 - Administrator Views Audit Logs (Priority: P0)

As an administrator, I want to view and filter audit logs of critical system actions to track user activities and system changes.

**Why this priority**: Audit logging is essential for security and compliance in administrative systems.

**Independent Test**: Can be tested by performing actions and verifying they appear in filtered logs.

**Acceptance Scenarios**:

1. **Given** login, logout, and other critical actions have been performed, **When** I view audit logs as admin, **Then** I see those events with actor, action, and timestamp.
2. **Given** I am authenticated as teacher, **When** I view logs, **Then** I only see my own actions.
3. **Given** logs exist, **When** I filter by date range and action type, **Then** only matching logs are displayed.
4. **Given** a user is deleted, **When** I view logs, **Then** historical logs for that user are preserved.

---

### User Story 4 - Administrator Manages Groups (Priority: P1)

As an administrator, I want to create, edit, and delete groups, and assign users to groups to organize server access.

**Why this priority**: Group management enables organized user administration and supports group accounts.

**Independent Test**: Can be tested through group CRUD and membership management.

**Acceptance Scenarios**:

1. **Given** I am authenticated as admin, **When** I create a new group, **Then** the group is created and appears in the group list.
2. **Given** a group exists, **When** I assign users to the group, **Then** memberships are created.
3. **Given** a group has members, **When** I try to delete the group, **Then** the operation fails with 409 error.
4. **Given** a group account user, **When** I create it, **Then** it must be associated with exactly one group.

---

### User Story 5 - System Detects Inactive Users (Priority: P2)

As an administrator, I want the system to automatically detect inactive users and change their status to support account lifecycle management.

**Why this priority**: Automated inactivity detection helps maintain clean user databases without manual intervention.

**Independent Test**: Can be tested by simulating time passage and checking status changes.

**Acceptance Scenarios**:

1. **Given** a user has been inactive for 90+ days (no activity since `last_activity_at`), **When** the system evaluates inactivity, **Then** user status changes to deactivated (and `deactivated_at` is set).
2. **Given** a deactivated user has been inactive for 180+ additional days (no activity since `deactivated_at`), **When** evaluated, **Then** status changes to pending_deletion.
3. **Given** a deactivated user, **When** admin calls `POST /api/users/:id/reactivate`, **Then** status returns to active (and admin can see the user in list or use reactivate endpoint in user management interface), and user can log in.
4. **Given** deactivated or pending_deletion user, **When** they try to log in, **Then** login is rejected.

### Edge Cases

- What happens when server metrics service is completely down? Dashboard shows offline status.
- How does system handle login attempts with wrong password? Rejects with clear error, no user existence leak.
- What happens when trying to create duplicate username/email? Returns 409 Conflict.
- How does system handle blocked/deactivated users attempting login? Rejects with appropriate error.
- What happens when admin tries to edit teacher permissions? Operation fails with 403 Forbidden.
- How does system handle partial metric failures? Shows available data, "No disponible" for missing.

## Requirements *(mandatory)*

### Functional Requirements

- **FR-001**: System MUST authenticate users with username/email and password, maintaining secure JWT-based sessions with 8-hour token expiration.
- **FR-002**: System MUST reject login for blocked, deactivated, or pending_deletion users.
- **FR-003**: System MUST protect all administrative routes with authentication and role-based authorization.
- **FR-004**: System MUST allow administrators to create, view, edit, block, unblock, delete users, and reset passwords (generate temporary password). Only admins can reset passwords; cannot be delegated to teachers.
- **FR-004a**: System MUST require user to change password on next login after admin resets it; user must set a new permanent password before accessing any other feature.
- **FR-005**: System MUST allow teachers to create and edit users with role 'teacher' or 'student' only (no admins). Teachers can manage these fields: username, full_name, email, role (on creation); full_name, email (on edit). Teachers cannot delete, block, unblock, reset passwords, or manage user status.
- **FR-005a**: System MUST prevent teachers from viewing, creating, or editing users with role 'admin'.
- **FR-006**: System MUST allow students to edit only their own account with restricted fields (full_name, email).
- **FR-007**: System MUST prevent deletion of the last active administrator.
- **FR-008**: System MUST validate uniqueness of username and email during user creation.
- **FR-009**: System MUST log all critical actions, including login and logout, to audit logs.
- **FR-010**: System MUST display audit logs with filtering by date, actor, and action type.
- **FR-011**: System MUST show different log visibility based on user role (admin sees all, teacher sees own).
- **FR-012**: System MUST display dashboard with server metrics (status, RAM%, disk%, processes, filesystems, user counts); accessible by admin and teacher roles; metrics are collected on-demand when dashboard is accessed, with minimum 30-second caching interval to avoid excessive collection.
- **FR-013**: System MUST handle partial metric failures gracefully, showing "No disponible" for missing data.
- **FR-014**: System MUST allow administrators to create, edit, delete groups and manage group memberships.
- **FR-015**: System MUST prevent deletion of groups with active members.
- **FR-016**: System MUST support group account users associated with exactly one group.
- **FR-017**: System MUST automatically change user status to deactivated after 90+ days of no activity since `last_activity_at`.
- **FR-018**: System MUST automatically change deactivated users to pending_deletion after 180+ additional days of no activity since `deactivated_at`.
- **FR-019**: System MUST allow administrators to reactivate deactivated or pending_deletion users.
- **FR-020**: System MUST prevent login for deactivated and pending_deletion users.
- **FR-021**: System MUST use secure password hashing and never expose passwords in plain text.
- **FR-021a**: System MUST implement JWT tokens with 8-hour expiration; no refresh tokens for MVP.
- **FR-021b**: System MUST support logout by removing token client-side and logging action server-side; no token blacklist required.
- **FR-022**: System MUST validate all permissions on backend, hiding UI elements is optional.
- **FR-023**: System MUST return appropriate HTTP status codes (403 for forbidden, 409 for conflicts, etc.).
- **FR-024**: System MUST preserve audit logs even when users are deleted.
- **FR-025**: System MUST handle all dates/times in America/La_Paz timezone.
- **FR-026**: System MUST display all text in Spanish language.
- **FR-027**: System MUST update user `last_activity_at` timestamp on every successful authenticated API request (excludes login/logout/password-change endpoints); this enables accurate inactivity detection.
- **FR-027a**: System MUST update `last_activity_at` to current timestamp in America/La_Paz timezone; updates occur asynchronously and do not block normal request processing.

### Key Entities

- **User**: Represents system users with attributes: id, username, full_name, email, role (admin/teacher/student), status (active/blocked/deactivated/pending_deletion), password_hash, is_group_account, timestamps, activity dates.
- **Group**: Represents user groups with attributes: id, name, description, timestamps.
- **GroupMembership**: Links users to groups with attributes: id, group_id, user_id, created_at.
- **AuditLog**: Records critical actions with attributes: id, actor_user_id, target_type, target_id, action_type, details_json, created_at.
- **ServerSnapshot**: Captures server metrics with attributes: id, server_status (healthy/degraded/offline), ram_used_percent, swap_used_percent, disk_used_percent, process_count, mounted_filesystems_count, captured_at, server_time.

## Success Criteria *(mandatory)*

### Measurable Outcomes

- **SC-001**: Valid users can log in remotely without VPN and access protected areas.
- **SC-002**: Invalid users or users without permissions cannot access protected areas (401/403 errors).
- **SC-003**: Complete user CRUD operations work end-to-end from the web interface.
- **SC-004**: Blocked users are immediately prevented from logging in.
- **SC-005**: Role-based permissions correctly restrict actions (admin > teacher > student).
- **SC-006**: All critical actions are recorded in audit logs with proper details.
- **SC-007**: Dashboard displays basic server metrics without breaking on partial failures.

## Assumptions

- A reliable source of basic server metrics will be available, defined by DevOps or technical team.
- At least one initial administrative account will be provided for system bootstrap.
- Remote access to frontend/backend can be configured at deployment level.
- System will not be responsible for infrastructure administration.
- Server user management will be mediated by secure rules, not arbitrary open commands.
- System database will be the source of truth for roles, account status, and audit trails.
- In case of frontend/backend conflicts, backend will be the final authority for permissions and validations.
- Users have access to modern web browsers for desktop use.
- System will operate with mocked metrics during development if real metrics are unavailable.

## JWT Lifecycle and Logout Flow (MVP)

### Token Generation (Login)
**Endpoint**: `POST /api/auth/login`

**Request**:
```json
{
  "username": "admin@example.com",
  "password": "secure_password"
}
```

**Response (Success - 200)**:
```json
{
  "token": "eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9...",
  "user": {
    "id": "550e8400-e29b-41d4-a716-446655440000",
    "username": "admin",
    "email": "admin@example.com",
    "role": "admin",
    "must_change_password": false
  },
  "expiresIn": 28800
}
```

**JWT Payload** (decoded):
```json
{
  "userId": "550e8400-e29b-41d4-a716-446655440000",
  "username": "admin",
  "email": "admin@example.com",
  "role": "admin",
  "must_change_password": false,
  "iat": 1713072000,
  "exp": 1713100800
}
```

**Token Details**:
- Algorithm: HS256
- Expiration: 8 hours (28800 seconds) from issue time
- No refresh tokens
- Signature validated on every protected request
- No server-side token blacklist

### Token Usage (Protected Endpoints)

**Frontend Request Header**:
```
Authorization: Bearer eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9...
```

**Backend Validation**:
1. Extract token from `Authorization: Bearer <token>` header
2. Verify signature using SECRET_KEY
3. Check expiration (exp claim)
4. Reject if expired (401 Unauthorized)
5. Proceed with authenticated request using decoded token claims

### Logout Flow

**Frontend Logout**:
1. User clicks "Logout" button
2. Frontend calls `DELETE /api/auth/logout` (optional; no requirement to validate token at this point)
3. Backend logs logout action to audit trail
4. Frontend removes token from localStorage
5. Frontend redirects to login page

**Result**:
- Token remains valid until expiration (no blacklist)
- If user somehow uses old token before expiration, it still works (acceptable for MVP)
- User can re-login immediately to get new token
- 8-hour practical timeout is sufficient for admin tool

### Session Expiration

**User Behavior When Token Expires**:
1. user attempts action with expired token
2. Backend returns 401 Unauthorized
3. Frontend catches 401, removes token, redirects to login
4. User logs in again

### Security Notes
- Tokens: Store in localStorage only (not suitable for XSS-vulnerable sites; mitigation: CSP headers)
- Logout: Stateless design acceptable for internal admin tool; no token blacklist needed
- Token Lifetime: 8 hours is reasonable for admin tool; balance between security and convenience
- Re-authentication: User re-logs-in if token expires during long period of inactivity

**Endpoint**: `POST /api/users/:id/reset-password` (admin-only)

**Request**: Admin calls endpoint with no password body

**Response**:
```json
{
  "temporary_password": "xK9mL2pQ7wR4",
  "message": "Contraseña temporal generada. El usuario debe cambiar la contraseña en el próximo inicio de sesión."
}
```

**Backend Behavior**:
1. Verify requestor is admin
2. Generate 12-character random temporary password
3. Hash and store as user's password_hash
4. Set user.must_change_password = true
5. Log password reset action in audit log
6. Return temporary password to admin (display once, not stored)

**User Behavior (Next Login)**:
1. User logs in with username/email and temporary password
2. Authentication succeeds, JWT token issued with must_change_password = true
3. Frontend checks must_change_password flag and redirects to password change form (cannot access other pages)
4. User enters new permanent password
5. Backend: hash password, save, set must_change_password = false
6. User can now access dashboard and other features

**Security Notes**:
- Temporary password valid only for one login attempt
- Password change is mandatory before feature access
- Admin cannot set password directly; prevents admin from knowing user passwords
- All password operations logged in audit trail

### Overview
For MVP simplicity, ServerSnapshot data is collected **on-demand** when the dashboard is accessed, with a minimum refresh interval of 30 seconds to avoid excessive collection overhead.

### Data Source
- **Development (MVP)**: Mocked metrics service returns synthetic but realistic data (server_status: healthy, RAM/disk percentages within normal ranges)
- **Production (Future)**: Real metrics service collects from `/proc/meminfo`, `/proc/diskstats`, system commands (`ps`, `df`, etc.), or external monitoring integrations

### Collection Flow
1. User accesses dashboard → Frontend calls `GET /api/dashboard`
2. Backend DashboardService checks if latest ServerSnapshot is fresh (< 30 seconds old)
3. If fresh: return cached snapshot immediately
4. If stale: MetricsService collects new metrics → store in ServerSnapshot table → return to frontend
5. If collection fails: return last known snapshot with server_status: degraded, or default offline status

### Update Frequency
- Implicit: Last collected snapshot is served on each dashboard request
- Minimum refresh interval: 30 seconds (configurable via `METRICS_FRESHNESS_INTERVAL_SECONDS`)
- No background scheduler job required for MVP

### Responsible Components
- **`MetricsService`** (backend/src/services/metrics.service.ts): Collects/mocks metrics, returns raw metric data
- **`DashboardService`** (backend/src/services/dashboard.service.ts): Manages ServerSnapshot caching, calls MetricsService when needed, returns latest snapshot to API
- **`ServerSnapshot`** (database): Persistent storage of collected metrics with `captured_at` timestamp and `server_time` snapshot

### Error Handling
- Graceful degradation: Any metric collection failure logs error, uses last known snapshot, or returns safe defaults
- Frontend displays `null` metrics as "No disponible" per acceptance criteria
- Dashboard remains functional even if all metrics are unavailable

## Constitution Alignment *(mandatory)*

- **Spec-First Delivery**: This feature delivers a remote web administrative platform for university server user and group management, replacing the legacy VPN-restricted system with modern web access while maintaining all core administrative capabilities.
- **Independent Increment**: The smallest valuable slice is administrator authentication and dashboard viewing, which can be demonstrated as providing remote access and basic monitoring without requiring full user management features.
- **Verification Plan**: Requires both automated API tests for backend validation and manual UI testing for frontend interactions; critical paths (authentication, user CRUD, role permissions) need automated test coverage.
- **Synchronization Impact**: None - this is a new system replacing the legacy one without integration requirements.
