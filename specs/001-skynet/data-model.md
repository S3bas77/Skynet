# Data Model: SkyNet

**Feature**: SkyNet - University Server Administration Platform
**Date**: 2026-04-14
**Status**: Complete

## Overview

The SkyNet data model supports user management, group administration, audit logging, and server monitoring for university server administration. All entities include proper relationships, constraints, and validation rules derived from the specification.

## Entity Definitions

### User
Represents system users with authentication and authorization data.

**Attributes**:
- `id`: UUID, Primary Key
- `username`: String(50), Unique, Required - Login username
- `full_name`: String(100), Required - Display name
- `email`: String(100), Unique, Required - Contact email
- `role`: Enum('admin', 'teacher', 'student'), Required - Access level
- `status`: Enum('active', 'blocked', 'deactivated', 'pending_deletion'), Required - Account state
- `password_hash`: String(255), Required - bcrypt hashed password
- `must_change_password`: Boolean, Default false - Requires user to change password on next login (set by admin password reset)
- `is_group_account`: Boolean, Default false - Special group representative account
- `created_at`: Timestamp, Required - Creation timestamp
- `updated_at`: Timestamp, Required - Last update timestamp
- `last_login_at`: Timestamp, Nullable - Last successful login
- `last_activity_at`: Timestamp, Nullable - Last user activity (updated on every successful authenticated API request except login, logout, password-change endpoints); used for inactivity detection
- `deactivated_at`: Timestamp, Nullable - Deactivation timestamp
- `deleted_at`: Timestamp, Nullable - Soft delete timestamp

**Field Access Control**:
- **Admin**: Can view and edit all fields; can create users with any role
- **Teacher**: Can create users (roles: teacher, student only) with fields: username, full_name, email, role; can edit own profile (full_name, email) and other teacher/student users (full_name, email only); cannot view, create, or edit admin users
- **Student**: Can edit own profile only (full_name, email)
- **System-Managed**: role, status, is_group_account, timestamps (admins can change status/role, system automatically updates timestamps)

**Validation Rules**:
- Username: alphanumeric, lowercase, 3-50 chars
- Email: valid email format
- Password: minimum 8 chars for user-created passwords (enforced at API level); temporary system-generated passwords are 12 characters
- Unique constraints on username and email
- Cannot delete last active admin
- Status transition for inactivity:
  - User becomes `deactivated` after 90+ days of no activity (calculated from `last_activity_at`); `deactivated_at` is set when transition occurs
  - User becomes `pending_deletion` after 180+ additional days of no activity (calculated from `deactivated_at`)
  - These transitions are automatic and require system evaluation but do not require user action
- Activity tracking:
  - `last_activity_at` updated on every successful authenticated API request (POST, PUT, DELETE, GET to protected endpoints)
  - Excluded endpoints: `POST /api/auth/login`, `DELETE /api/auth/logout`, password-change endpoints (to avoid inflating activity on auth operations)
  - Update is asynchronous, does not block request response
  - Update uses America/La_Paz timezone

**Relationships**:
- Many-to-many with Group through GroupMembership
- One-to-many with AuditLog (as actor)

### Group
Represents organizational groups for user management.

**Attributes**:
- `id`: UUID, Primary Key
- `name`: String(100), Unique, Required - Group display name
- `description`: String(500), Optional - Group purpose description
- `created_at`: Timestamp, Required
- `updated_at`: Timestamp, Required

**Validation Rules**:
- Name: unique, 2-100 chars
- Cannot delete groups with active members

**Relationships**:
- Many-to-many with User through GroupMembership

### GroupMembership
Junction table linking users to groups.

**Attributes**:
- `id`: UUID, Primary Key
- `group_id`: UUID, Foreign Key → Group.id, Required
- `user_id`: UUID, Foreign Key → User.id, Required
- `created_at`: Timestamp, Required

**Validation Rules**:
- Composite unique constraint on (group_id, user_id)
- Group account users must belong to exactly one group

**Relationships**:
- Belongs to Group
- Belongs to User

### AuditLog
Records all critical system actions for compliance and debugging.

**Attributes**:
- `id`: UUID, Primary Key
- `actor_user_id`: UUID, Foreign Key → User.id, Nullable - User who performed action (null for system actions)
- `target_type`: String(50), Required - Entity type affected (User, Group, etc.)
- `target_id`: UUID, Required - ID of affected entity
- `action_type`: String(50), Required - Action performed (create, update, delete, login, etc.)
- `details_json`: JSON, Optional - Additional action details
- `created_at`: Timestamp, Required - Action timestamp

**Validation Rules**:
- Action types must be one of: login, logout, create_user, update_user, delete_user, block_user, unblock_user, reset_password, create_group, update_group, delete_group, add_member, remove_member, deactivate_user (system), reactivate_user, password_change (user-initiated)
- Historical logs preserved even when users are deleted

**Relationships**:
- Belongs to User (actor)

### ServerSnapshot
Captures server metrics at specific points in time. Collected on-demand when dashboard is accessed, with minimum 30-second refresh interval to avoid excessive collection.

**Attributes**:
- `id`: UUID, Primary Key
- `server_status`: Enum('healthy', 'degraded', 'offline'), Required - Overall server health
- `ram_used_percent`: Decimal(5,2), Nullable - RAM usage percentage (0.00-100.00)
- `swap_used_percent`: Decimal(5,2), Nullable - Swap usage percentage (0.00-100.00)
- `disk_used_percent`: Decimal(5,2), Nullable - Disk usage percentage (0.00-100.00)
- `process_count`: Integer, Nullable - Number of running processes (≥ 0)
- `mounted_filesystems_count`: Integer, Nullable - Number of mounted filesystems (≥ 0)
- `captured_at`: Timestamp, Required - When metrics were captured by MetricsService
- `server_time`: Timestamp, Required - Server's current time at capture moment

**Validation Rules**:
- Percentages: 0.00 to 100.00 (database constraints enforced)
- Counts must be non-negative
- `captured_at` and `server_time` are set by backend when metrics are collected
- Dashboard displays null values as "No disponible"

**Collection Strategy**:
- **MVP Development**: Mocked metrics from `MetricsService` (realistic synthetic data)
- **Production**: Real metrics from system calls or external monitoring (to be implemented)
- **Caching**: DashboardService checks `captured_at` timestamp; refreshes if > 30 seconds old
- **Error Handling**: Collection failures result in server_status='degraded' or return of last known snapshot

**Relationships**:
- None (standalone metrics table, no foreign keys)

## Database Schema

```sql
-- Users table
CREATE TABLE users (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    username VARCHAR(50) UNIQUE NOT NULL,
    full_name VARCHAR(100) NOT NULL,
    email VARCHAR(100) UNIQUE NOT NULL,
    role VARCHAR(20) NOT NULL CHECK (role IN ('admin', 'teacher', 'student')),
    status VARCHAR(20) NOT NULL CHECK (status IN ('active', 'blocked', 'deactivated', 'pending_deletion')),
    password_hash VARCHAR(255) NOT NULL,
    must_change_password BOOLEAN DEFAULT FALSE,
    is_group_account BOOLEAN DEFAULT FALSE,
    created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    last_login_at TIMESTAMPTZ,
    last_activity_at TIMESTAMPTZ,
    deactivated_at TIMESTAMPTZ,
    deleted_at TIMESTAMPTZ
);

-- Groups table
CREATE TABLE groups (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    name VARCHAR(100) UNIQUE NOT NULL,
    description VARCHAR(500),
    created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- Group memberships table
CREATE TABLE group_memberships (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    group_id UUID NOT NULL REFERENCES groups(id) ON DELETE CASCADE,
    user_id UUID NOT NULL REFERENCES users(id) ON DELETE CASCADE,
    created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    UNIQUE(group_id, user_id)
);

-- Audit logs table
CREATE TABLE audit_logs (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    actor_user_id UUID REFERENCES users(id),
    target_type VARCHAR(50) NOT NULL,
    target_id UUID NOT NULL,
    action_type VARCHAR(50) NOT NULL,
    details_json JSONB,
    created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- Server snapshots table
CREATE TABLE server_snapshots (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    server_status VARCHAR(20) NOT NULL CHECK (server_status IN ('healthy', 'degraded', 'offline')),
    ram_used_percent DECIMAL(5,2) CHECK (ram_used_percent >= 0 AND ram_used_percent <= 100),
    swap_used_percent DECIMAL(5,2) CHECK (swap_used_percent >= 0 AND swap_used_percent <= 100),
    disk_used_percent DECIMAL(5,2) CHECK (disk_used_percent >= 0 AND disk_used_percent <= 100),
    process_count INTEGER CHECK (process_count >= 0),
    mounted_filesystems_count INTEGER CHECK (mounted_filesystems_count >= 0),
    captured_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    server_time TIMESTAMPTZ NOT NULL
);

-- Indexes for performance
CREATE INDEX idx_users_status ON users(status);
CREATE INDEX idx_users_role ON users(role);
CREATE INDEX idx_audit_logs_actor ON audit_logs(actor_user_id);
CREATE INDEX idx_audit_logs_target ON audit_logs(target_type, target_id);
CREATE INDEX idx_audit_logs_created_at ON audit_logs(created_at DESC);
CREATE INDEX idx_server_snapshots_captured_at ON server_snapshots(captured_at DESC);
```

## Data Integrity Rules

### Business Rules Enforcement
- **Admin Protection**: Prevent deletion of last active admin user
- **Group Constraints**: Prevent deletion of groups with members
- **Group Accounts**: Ensure group accounts belong to exactly one group
- **Audit Preservation**: Maintain audit logs even after user deletion
- **Status Transitions**: Valid state changes (active ↔ blocked, active → deactivated → pending_deletion)

### Validation Triggers
- Username/email uniqueness
- Role-based permissions
- Status transition validation
- Group membership constraints

## Migration Strategy

1. **Initial Schema**: Create all tables with constraints
2. **Seed Data**: Insert initial admin user and basic groups
3. **Data Migration**: Handle any legacy data import if needed
4. **Index Optimization**: Add performance indexes based on query patterns

## Backup & Recovery

- **Full Backups**: Daily database dumps
- **Audit Log Archiving**: Separate retention policy for audit data
- **Point-in-time Recovery**: WAL-based recovery capability
- **Data Validation**: Post-restore integrity checks</content>
<parameter name="filePath">/Users/mazenabuhamdan/SkyNet/specs/001-skynet/data-model.md