# Research & Technology Decisions: SkyNet

**Feature**: SkyNet - University Server Administration Platform
**Date**: 2026-04-14
**Status**: Complete

## Technology Stack Decisions

### Frontend: React 18+ + TypeScript + Vite + Redux + Axios + React Router + Tailwind + React Hook Form

**Decision**: React 18+ with TypeScript 5.0+, Vite, Redux Toolkit, Axios, React Router, Tailwind CSS, and React Hook Form
**Rationale**: 
- React 18+ with TypeScript: Modern, component-based architecture with compile-time type safety
- Vite: Fast development experience and optimized production builds
- Redux Toolkit: Simplified global state management for authentication, user data, roles, and UI state
- Axios: Centralized HTTP client with interceptors for JWT token injection and error handling
- React Router: Protected routing with role-based access control (admin > teacher > student)
- Tailwind CSS: Utility-first styling with responsive design and consistency
- React Hook Form: Optimized form handling with minimal re-renders for login, user CRUD, groups

**Alternatives Considered**:
- Context API vs Redux: Redux Toolkit chosen for complex state (auth, user list, filters)
- Fetch API vs Axios: Axios chosen for interceptors, error handling, and centralized configuration
- CSS-in-JS vs Tailwind: Tailwind chosen for utility-first, consistency, and rapid development
- React Final Form vs React Hook Form: React Hook Form chosen for performance and lighter bundle

### Backend: Node.js + Express + TypeScript

**Decision**: Node.js 18+, Express.js, TypeScript 5.0+
**Rationale**:
- JavaScript/TypeScript full-stack consistency
- Express is lightweight and flexible for REST APIs
- TypeScript provides compile-time safety for complex business logic
- Good performance for I/O-bound admin operations

**Alternatives Considered**:
- Python FastAPI: Considered for rapid development, but team prefers JS/TS ecosystem
- Go: High performance but steeper learning curve for team
- Java Spring: Too heavy for this scale

### Database: PostgreSQL

**Decision**: PostgreSQL with Prisma ORM
**Rationale**:
- ACID compliance important for user management and audit logs
- Good JSON support for flexible audit data storage
- Prisma provides type-safe database access and migrations
- Reliable for production admin systems

**Alternatives Considered**:
- MySQL: Considered for familiarity, but PostgreSQL has better JSON and advanced features
- SQLite: Not suitable for multi-user production system
- MongoDB: Considered for flexibility, but relational model fits user/group relationships better

### Authentication: JWT + bcrypt

**Decision**: JWT tokens with bcrypt password hashing
**Rationale**:
- Stateless authentication suitable for web APIs
- bcrypt provides secure password hashing
- JWT allows role-based access control
- Industry standard for web applications
- No refresh tokens for MVP simplicity (8-hour expiration; re-login if expired)

**JWT Strategy**:
- Token expiration: 8 hours (480 minutes)
- Payload includes: userId, username, email, role, must_change_password (boolean)
- Signed with HS256 using SECRET_KEY
- No token blacklist for MVP (stateless); logout is client-side only
- Frontend stores token in localStorage; backend validates signature on each request

**Logout Behavior**:
- Frontend: DELETE request to `/api/auth/logout` (optional server confirmation, no requirement to validate token)
- Backend: Logs logout action to audit trail; no token blacklist maintained
- Frontend: Removes token from localStorage and redirects to login
- User can re-login to get new token

**Alternatives Considered**:
- Session-based auth: More complex for API-first architecture
- Refresh tokens: Adds complexity for MVP; 8-hour expiration is reasonable admin tool timeout
- OAuth2: Overkill for internal admin system
- Basic auth: Not secure enough

### Architecture: Modular Monolithic

**Decision**: Single codebase with clear module separation
**Rationale**:
- Simpler deployment and development for team size
- Clear separation between frontend/backend
- Easier testing and debugging
- Scales well for this scope without microservices complexity

**Alternatives Considered**:
- Microservices: Too complex for MVP scope and team size
- Serverless: Would complicate local development
- SPA + API: Current approach is essentially this

## Implementation Patterns

### Frontend Architecture & Layers
**State Management (Redux Toolkit)**:
- AuthSlice: JWT token, user info (id, username, email, role), auth status, login/logout/signup
- UserSlice: User list, selected user, filters (role, status), pagination, CRUD operations
- UISlice: Loading states, error messages, modals visibility, UI notifications
- RoleSlice: Current user role, permissions matrix for RBAC (admin > teacher > student)
- Async thunks for all API calls (login, fetch users, create user, block user, etc.)

**API Communication Layer (Axios)**:
- Centralized Axios instance with `baseURL` configuration
- Request interceptor: Inject JWT token from Redux store into Authorization header
- Response interceptor: Handle 401 (unauthorized/token expired) → logout & redirect to login; handle 403 (forbidden)
- Separate service files: `authService.ts`, `userService.ts`, `auditService.ts`, `groupService.ts`, `dashboardService.ts`
- Error handling: Structured error responses with Spanish user messages
- Request timeout: 30 seconds

**Routing (React Router v6)**:
- Public routes: `/login` (block if authenticated)
- Protected routes: All app routes require valid JWT token
- Role-based routes: Dashboard and management pages require admin/teacher roles
- Layout: `/` (dashboard), `/users`, `/users/new`, `/users/:id`, `/groups`, `/audit-logs`, `/password-change`
- Route guards: Check authentication, check role permissions, redirect unauthorized users to login or dashboard
- Nested routing for role-based menu items

**UI Layer (Tailwind CSS + React Hook Form)**:
- Tailwind CSS: Utility classes for buttons, forms, tables, cards, modals, responsive grid
- Reusable components: Button, Input, Select, Table, Modal, Card, FormGroup with error display
- Responsive breakpoints: Mobile-first (sm, md, lg, xl breakpoints)
- React Hook Form: Minimal re-renders, built-in validation, Spanish error messages
- Form integration: Login, user create/edit, group create/edit, password change

### API Design
- RESTful endpoints with consistent naming
- JSON responses with proper HTTP status codes
- Input validation using middleware
- Error handling with structured responses

### Security
- Password hashing with bcrypt
- JWT tokens with expiration
- Role-based permissions on all endpoints
- Input sanitization and validation

### Internationalization
- Spanish language support throughout UI
- Date/time handling in America/La_Paz timezone
- Proper locale formatting

### Testing Strategy
- Unit tests for business logic
- Integration tests for API endpoints
- E2E tests for critical user flows
- Component tests for UI interactions

## Deployment Considerations

### Remote Access
- Web-based deployment eliminates VPN requirements
- HTTPS required for security
- CORS configuration for frontend-backend communication

### Scalability
- Database connection pooling
- API rate limiting for security
- Caching for dashboard metrics

### Monitoring
- Error logging and monitoring
- Performance metrics collection
- Audit log retention policies

## Risks & Mitigations

### Technology Maturity
- All chosen technologies (React, Node.js, PostgreSQL) are mature and well-supported
- Prisma ORM is stable and actively maintained

### Team Learning
- TypeScript may require initial learning but provides long-term benefits
- React ecosystem is familiar to modern frontend developers

### Security
- Follow OWASP guidelines for web application security
- Regular dependency updates and security audits
- Input validation and sanitization on all endpoints

## Conclusion

The chosen technology stack provides a solid foundation for the SkyNet administration platform. The decisions prioritize simplicity, maintainability, and security while meeting all functional requirements. The modular architecture allows for incremental development and future enhancements.</content>
<parameter name="filePath">/Users/mazenabuhamdan/SkyNet/specs/001-skynet/research.md