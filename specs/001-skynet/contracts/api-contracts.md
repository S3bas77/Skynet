# API Contracts: SkyNet Backend

**Feature**: SkyNet - University Server Administration Platform
**Date**: 2026-04-14
**Version**: 1.0.0

## Overview

The SkyNet API provides RESTful endpoints for user management, authentication, group administration, audit logging, and server monitoring. All endpoints require authentication except login.

## Authentication

### JWT Token Format
```json
{
  "token": "eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9...",
  "user": {
    "id": "uuid",
    "username": "string",
    "full_name": "string",
    "email": "string",
    "role": "admin|teacher|student"
  }
}
```

### Headers
- `Authorization: Bearer <jwt_token>`
- `Content-Type: application/json`
- `Accept-Language: es` (Spanish responses)

## Common Response Formats

### Success Response
```json
{
  "success": true,
  "data": { ... },
  "message": "Operación exitosa"
}
```

### Error Response
```json
{
  "success": false,
  "error": {
    "code": "VALIDATION_ERROR",
    "message": "Los datos proporcionados no son válidos",
    "details": { ... }
  }
}
```

### Paginated Response
```json
{
  "success": true,
  "data": [...],
  "pagination": {
    "page": 1,
    "limit": 20,
    "total": 150,
    "totalPages": 8
  }
}
```

## Endpoints

### Authentication

#### POST /api/auth/login
Authenticate user and return JWT token.

**Request**:
```json
{
  "username": "admin",
  "password": "secure_password"
}
```

**Response** (200):
```json
{
  "success": true,
  "data": {
    "token": "jwt_token_here",
    "user": {
      "id": "uuid",
      "username": "admin",
      "full_name": "Administrador",
      "email": "admin@university.edu",
      "role": "admin",
      "status": "active"
    }
  }
}
```

**Errors**: 401 (invalid credentials), 403 (account blocked/deactivated)

#### POST /api/auth/logout
Invalidate current session (client-side token removal).

**Response** (200):
```json
{
  "success": true,
  "message": "Sesión cerrada exitosamente"
}
```

### Users Management

#### GET /api/users
List users with pagination and filtering.

**Query Parameters**:
- `page`: number (default: 1)
- `limit`: number (default: 20)
- `status`: active|blocked|deactivated|pending_deletion
- `role`: admin|teacher|student
- `search`: string (username/full_name/email)

**Permissions**: admin, teacher

**Response** (200):
```json
{
  "success": true,
  "data": [
    {
      "id": "uuid",
      "username": "student1",
      "full_name": "Juan Pérez",
      "email": "juan@university.edu",
      "role": "student",
      "status": "active",
      "is_group_account": false,
      "last_login_at": "2026-04-14T10:30:00Z",
      "created_at": "2026-01-01T00:00:00Z"
    }
  ],
  "pagination": {
    "page": 1,
    "limit": 20,
    "total": 150,
    "totalPages": 8
  }
}
```

#### GET /api/users/:id
Get user details.

**Permissions**: admin, teacher (own profile), student (own profile)

#### POST /api/users
Create new user.

**Request**:
```json
{
  "username": "newuser",
  "full_name": "Nuevo Usuario",
  "email": "newuser@university.edu",
  "role": "student",
  "password": "initial_password",
  "is_group_account": false,
  "group_ids": ["uuid"] // optional
}
```

**Permissions**: admin, teacher

**Errors**: 409 (duplicate username/email), 403 (insufficient permissions)

#### PUT /api/users/:id
Update user.

**Request**: Same as create, but all fields optional.

**Permissions**: admin, teacher (limited fields), student (own profile, limited fields)

#### DELETE /api/users/:id
Delete user (soft delete).

**Permissions**: admin

**Errors**: 409 (last admin), 403 (insufficient permissions)

#### POST /api/users/:id/block
Block user.

**Permissions**: admin

#### POST /api/users/:id/unblock
Unblock user.

**Permissions**: admin

#### POST /api/users/:id/reactivate
Reactivate a deactivated or pending_deletion user back to active status.

**Response** (200):
```json
{
  "success": true,
  "data": {
    "id": "uuid",
    "username": "student1",
    "full_name": "Juan Pérez",
    "email": "juan@university.edu",
    "role": "student",
    "status": "active",
    "is_group_account": false,
    "updated_at": "2026-04-14T10:30:00Z"
  }
}
```

**Permissions**: admin

**Errors**: 400 (user not in deactivated/pending_deletion status), 404 (user not found)

#### POST /api/users/:id/reset-password
Reset user password.

**Request**:
```json
{
  "new_password": "new_secure_password"
}
```

**Permissions**: admin, user (own password)

### Groups Management

#### GET /api/groups
List groups.

**Permissions**: admin, teacher

#### GET /api/groups/:id
Get group details with members.

**Response**:
```json
{
  "success": true,
  "data": {
    "id": "uuid",
    "name": "Grupo Desarrollo",
    "description": "Equipo de desarrollo",
    "members": [
      {
        "id": "uuid",
        "username": "dev1",
        "full_name": "Desarrollador Uno",
        "role": "student"
      }
    ],
    "created_at": "2026-01-01T00:00:00Z"
  }
}
```

#### POST /api/groups
Create group.

**Request**:
```json
{
  "name": "Nuevo Grupo",
  "description": "Descripción del grupo"
}
```

**Permissions**: admin

#### PUT /api/groups/:id
Update group.

**Permissions**: admin

#### DELETE /api/groups/:id
Delete group.

**Permissions**: admin

**Errors**: 409 (has members)

#### POST /api/groups/:id/members
Add member to group.

**Request**:
```json
{
  "user_id": "uuid"
}
```

**Permissions**: admin

#### DELETE /api/groups/:id/members/:userId
Remove member from group.

**Permissions**: admin

### Audit Logs

#### GET /api/audit-logs
Get audit logs with filtering.

**Query Parameters**:
- `page`, `limit`: pagination
- `actor_id`: filter by user
- `action_type`: filter by action
- `date_from`, `date_to`: date range
- `target_type`: User|Group etc.

**Permissions**: admin (all logs), teacher (own logs)

**Response**:
```json
{
  "success": true,
  "data": [
    {
      "id": "uuid",
      "actor_user_id": "uuid",
      "actor_username": "admin",
      "target_type": "User",
      "target_id": "uuid",
      "action_type": "create",
      "details_json": { "username": "newuser" },
      "created_at": "2026-04-14T10:30:00Z"
    }
  ],
  "pagination": { ... }
}
```

### Dashboard

#### GET /api/dashboard
Get dashboard data.

**Permissions**: admin, teacher

**Response**:
```json
{
  "success": true,
  "data": {
    "server_status": "healthy",
    "ram_used_percent": 65.5,
    "swap_used_percent": 10.2,
    "disk_used_percent": 78.3,
    "process_count": 245,
    "mounted_filesystems_count": 5,
    "total_users": 150,
    "active_users": 145,
    "total_groups": 12,
    "server_time": "2026-04-14T14:30:00-04:00",
    "captured_at": "2026-04-14T14:30:00Z"
  }
}
```

## Error Codes

- `VALIDATION_ERROR`: Invalid input data
- `AUTHENTICATION_ERROR`: Invalid or missing credentials
- `AUTHORIZATION_ERROR`: Insufficient permissions
- `NOT_FOUND_ERROR`: Resource not found
- `CONFLICT_ERROR`: Resource conflict (duplicates, constraints)
- `SERVER_ERROR`: Internal server error

## Rate Limiting

- Authentication endpoints: 5 requests/minute per IP
- API endpoints: 100 requests/minute per user
- Dashboard: 30 requests/minute per user

## CORS Configuration

- Allow origins: configured frontend URL
- Allow methods: GET, POST, PUT, DELETE
- Allow headers: Authorization, Content-Type, Accept-Language</content>
<parameter name="filePath">/Users/mazenabuhamdan/SkyNet/specs/001-skynet/contracts/api-contracts.md