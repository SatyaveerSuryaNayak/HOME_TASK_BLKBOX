# Order Management System

A comprehensive backend system that manages an end-to-end workflow between Users and two internal teams (Team A and Team B) for handling advertisement orders.

## Features

- **Role-Based Access Control**: Three distinct roles (User, Team A, Team B) with appropriate permissions
- **Order Lifecycle Management**: Complete workflow from order creation to delivery
- **Revision Support**: Users can request revisions on delivered orders
- **JWT Authentication**: Secure token-based authentication
- **TypeScript**: Fully typed codebase
- **Swagger Documentation**: Interactive API documentation
- **Docker Support**: Easy local deployment
- **Database Migrations**: Version-controlled database schema
- **Unit Tests**: Test coverage for core functionality
- **Global Exception Handling**: Consistent error responses across all endpoints
- **Request/Response Logging**: Automatic logging with timing information
- **Pagination Support**: Optional pagination for order lists
- **Health Check Endpoint**: Database connectivity monitoring
- **Standardized API Responses**: Consistent response format

## Tech Stack

- **Framework**: NestJS (Node.js)
- **Database**: PostgreSQL
- **ORM**: TypeORM
- **Authentication**: JWT (Passport)
- **Validation**: class-validator
- **Documentation**: Swagger/OpenAPI

## System Architecture

### Roles

1. **User**: Places orders and can request revisions
2. **Team A**: Reviews orders, assigns to Team B, and approves final delivery
3. **Team B**: Executes orders and submits completed work

### Order Workflow

```
User → Team A (PENDING_REVIEW) → Team B (IN_PROGRESS) 
→ Team A (COMPLETED_BY_TEAM_B) → User (DELIVERED)
```

### Order Statuses

**Internal Statuses** (Backend):
- `PENDING_REVIEW`: Order awaiting Team A review
- `IN_PROGRESS`: Order assigned to Team B and being worked on
- `COMPLETED_BY_TEAM_B`: Team B has completed the work
- `DELIVERED`: Order delivered to user
- `REVISION_REQUESTED`: User requested a revision

**User Statuses** (User-facing):
- `Requested`: Order is pending or in progress
- `Completed`: Order has been delivered

### Workflow State Machine

```
User creates order → PENDING_REVIEW (Requested)
  ↓ Team A assigns
IN_PROGRESS (Requested)
  ↓ Team B submits
COMPLETED_BY_TEAM_B (Requested)
  ↓ Team A approves
DELIVERED (Completed)
  ↓ User requests revision
REVISION_REQUESTED (Requested)
  ↓ Team A resolves
IN_PROGRESS (back to Team B)
```

### Status Transitions

1. **PENDING_REVIEW** → `assignToTeamB()` → **IN_PROGRESS**
2. **IN_PROGRESS** → `submitWork()` → **COMPLETED_BY_TEAM_B**
3. **COMPLETED_BY_TEAM_B** → `approveAndDeliver()` → **DELIVERED**
4. **DELIVERED** → `requestRevision()` → **REVISION_REQUESTED**
5. **REVISION_REQUESTED** → `resolveRevision()` → **IN_PROGRESS**

## Database Schema

### Entity Relationship Diagram

```
┌─────────────────────────────┐
│           User               │
├─────────────────────────────┤
│ id (PK, UUID)                │
│ email (UNIQUE)               │
│ password (hashed)            │
│ name                         │
│ role (user/team_a/team_b)   │
│ createdAt                    │
│ updatedAt                    │
└──────────┬──────────────────┘
           │
           │ 1:N (creates)
           │
           ▼
┌─────────────────────────────┐
│          Order               │
├─────────────────────────────┤
│ id (PK, UUID)                │
│ userId (FK) ────────────────┐│
│ mediaType (video/image)     ││
│ dimension                    ││
│ duration (optional)          ││
│ internalStatus              ││
│ userStatus                  ││
│ userRequirements            ││
│ teamANotes                  ││
│ teamBNotes                  ││
│ finalOutputUrl              ││
│ assignedToTeamB (FK) ───────┼┼───┐
│ reviewedByTeamA (FK) ───────┘│   │
│ createdAt                    │   │
│ updatedAt                    │   │
└──────────┬───────────────────┘   │
           │                        │
           │ 1:N (has)              │
           │                        │
           ▼                        │
┌─────────────────────────────┐    │
│        Revision             │    │
├─────────────────────────────┤    │
│ id (PK, UUID)                │    │
│ orderId (FK) ────────────────┘    │
│ requestedByUserId (FK) ───────────┘
│ revisionNotes               │
│ isResolved (boolean)         │
│ createdAt                   │
└─────────────────────────────┘

Relationships:
- User 1:N Order (user creates orders)
- User 1:N Order (assignedToTeamB - Team B member assigned to orders)
- User 1:N Order (reviewedByTeamA - Team A member reviews orders)
- Order 1:N Revision (order has revisions)
- User 1:N Revision (user requests revisions)
```

## Setup Instructions

### Prerequisites

- Node.js (v18 or higher)
- PostgreSQL (v15 or higher)
- Docker and Docker Compose (optional)

### Option 1: Using Docker (Recommended)

1. Clone the repository:
```bash
git clone <repository-url>
cd Home_Task
```

2. Copy environment file:
```bash
cp .env.example .env
```

3. Start services:
```bash
docker-compose up -d
```

4. Run migrations:
```bash
docker-compose exec app npm run migration:run
```

5. Seed database (optional):
```bash
docker-compose exec app npm run seed
```

6. Access the application:
- API: http://localhost:3000
- Swagger: http://localhost:3000/api

### Option 2: Manual Setup

1. Install dependencies:
```bash
npm install
```

2. Set up PostgreSQL database:
```bash
createdb order_management
```

3. Configure environment variables:
```bash
cp .env.example .env

```

4. Run migrations:
```bash
npm run migration:run
```

5. Seed database (optional):
```bash
npm run seed
```

6. Start development server:
```bash
npm run start:dev
```

## Sample Credentials

The seed script creates three users with the following credentials:

- **User**: `user@example.com` / `password123`
- **Team A**: `teama@example.com` / `password123`
- **Team B**: `teamb@example.com` / `password123`

## API Endpoints

### Authentication

- `POST /auth/register` - Register a new user
- `POST /auth/login` - Login and get JWT token

### Orders

- `POST /orders` - Create a new order (User only)
- `GET /orders` - Get all orders (filtered by role)
  - Query params: `?page=1&limit=10&status=IN_PROGRESS` (pagination and filtering)
- `GET /orders/:id` - Get order by ID
- `PATCH /orders/:id/assign` - Assign order to Team B (Team A only)
- `PATCH /orders/:id/submit` - Submit completed work (Team B only)
- `PATCH /orders/:id/approve` - Approve and deliver order (Team A only)
- `POST /orders/:id/revisions` - Request revision (User only)
- `PATCH /orders/:id/revisions/resolve` - Resolve revision (Team A only)

### Health

- `GET /health` - Health check endpoint (database connectivity)

All order endpoints require JWT authentication (Bearer token).

## API Documentation

Once the server is running, visit:
- Swagger UI: http://localhost:3000/api

## Response Format

### Success Response
```json
{
  "success": true,
  "data": { ... }
}
```

### Error Response
```json
{
  "success": false,
  "statusCode": 400,
  "message": "Error message",
  "timestamp": "2024-01-01T00:00:00.000Z",
  "path": "/orders"
}
```

### Paginated Response
```json
{
  "success": true,
  "data": {
    "data": [...],
    "meta": {
      "page": 1,
      "limit": 10,
      "total": 100,
      "totalPages": 10
    }
  }
}
```

## Testing

Run unit tests:
```bash
npm test
```

## Database Migrations

Generate a new migration:
```bash
npm run migration:generate -- src/database/migrations/MigrationName
```

Run migrations:
```bash
npm run migration:run
```

Revert last migration:
```bash
npm run migration:revert
```

## Project Structure

```
src/
├── auth/              # Authentication module
│   ├── decorators/    # Custom decorators
│   ├── guards/        # Auth guards
│   ├── strategies/    # JWT strategy
│   └── dto/           # Data transfer objects
├── users/             # User management
│   └── entities/      # User entity
├── orders/            # Order management
│   ├── entities/      # Order and Revision entities
│   └── dto/           # Order DTOs
├── common/            # Shared code
│   ├── enums/         # Enumerations
│   ├── filters/       # Exception filters
│   ├── interceptors/  # Response/logging interceptors
│   └── dto/           # Common DTOs (pagination)
├── health/            # Health check module
├── database/          # Database configuration
│   ├── migrations/    # Database migrations
│   └── seeds/         # Seed data
└── main.ts            # Application entry point
```

## Design Decisions

1. **Status Management**: Two-level status system (internal and user-facing) to hide complexity from end users
2. **Role-Based Access**: Guards ensure proper authorization at the API level
3. **Revision Flow**: Orders can be moved back to IN_PROGRESS when revisions are requested
4. **TypeORM**: Used for database operations with proper entity relationships
5. **Validation**: DTOs with class-validator ensure data integrity
6. **Global Interceptors**: Response transformation and logging applied globally for consistency
7. **Exception Filter**: Centralized error handling with consistent error response format
8. **Pagination**: Optional pagination to handle large datasets efficiently
9. **Health Checks**: Monitoring endpoint for infrastructure health validation

## Role-Based Access Control

### User Role
- Can create orders
- Can view own orders only
- Can request revisions on delivered orders
- Cannot see internal status details (only userStatus)

### Team A Role
- Can view all orders
- Can see all status details
- Can assign orders to Team B
- Can approve and deliver orders
- Can resolve revisions

### Team B Role
- Can view assigned orders and all IN_PROGRESS orders
- Can submit completed work
- Cannot see orders in other statuses

## Security Considerations

1. **JWT Authentication**: All protected endpoints require valid JWT token
2. **Role Guards**: Routes are protected with role-based guards
3. **Ownership Validation**: Users can only access their own orders
4. **Status Validation**: Operations validate current status before allowing transitions
5. **Password Hashing**: Passwords are hashed using bcrypt (10 rounds)

## Assumptions

1. Each order can have multiple revisions
2. Team A can assign orders to specific Team B members
3. Users can only see their own orders
4. Team B members can see all IN_PROGRESS orders
5. Team A can see all orders
6. Revision requests reset the order workflow

## Limitations

1. No file upload functionality (output URLs are stored as strings)
2. No email notifications for status changes
3. No audit logging for order status changes
4. No rate limiting on API endpoints
5. No caching layer (Redis/Memcached)

## Future Enhancements

- File upload service integration
- Email notifications
- Audit logging
- Rate limiting
- WebSocket support for real-time updates
- Admin dashboard
- Analytics and reporting

## License

MIT
