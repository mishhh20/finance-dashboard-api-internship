# Finance Data Processing & Access Control Dashboard API

A production-inspired REST API for personal finance tracking with role-based access control, JWT authentication, and aggregated dashboard analytics.

---

## Tech Stack

| Layer | Technology |
|---|---|
| Runtime | Node.js |
| Framework | Express |
| Database | MySQL 8 |
| ORM | Sequelize |
| Authentication | JWT (jsonwebtoken) |
| Validation | Joi |
| Testing | Jest + Supertest |
| Security | Helmet, CORS, express-rate-limit |
| Dev tooling | Nodemon |

---

## Architecture

The project follows a strict three-layer architecture:

```
Request → Middleware (auth, RBAC, validation) → Controller → Service → Repository → Database
```

- **Controllers** handle HTTP only — read `req`, call a service, write `res`
- **Services** own all business logic and authorization checks
- **Repositories** own all database access — the only layer that knows about Sequelize

This separation means each layer can be tested independently and swapped without touching the others.

---

## Project Structure

```
src/
├── config/
│   └── database.js          # Sequelize connection + testConnection()
├── middlewares/
│   └── index.js             # authenticate, authorize, validate, errorHandler
├── models/
│   ├── index.js             # Sequelize setup + all associations
│   ├── Role.js
│   ├── User.js
│   └── FinancialRecord.js
├── modules/
│   ├── auth/
│   │   ├── auth.validator.js
│   │   ├── auth.service.js
│   │   ├── auth.controller.js
│   │   └── auth.routes.js
│   ├── users/
│   │   ├── user.service.js
│   │   ├── user.controller.js
│   │   └── user.routes.js
│   ├── records/
│   │   ├── record.validator.js
│   │   ├── record.repository.js
│   │   ├── record.service.js
│   │   ├── record.controller.js
│   │   └── record.routes.js
│   └── dashboard/
│       ├── dashboard.service.js
│       ├── dashboard.controller.js
│       └── dashboard.routes.js
└── utils/
    ├── AppError.js          # Custom error class + asyncHandler
    └── pagination.js        # Reusable pagination helpers
migrations/
└── schema.sql               # Full DB schema + role seed data
tests/
├── unit/
│   └── utils.test.js
└── integration/
    └── api.test.js
```

---

## Setup

### Prerequisites

- Node.js 18+
- MySQL 8

### Steps

**1. Clone the repository**

```bash
git clone https://github.com/YOUR_USERNAME/finance-dashboard-api.git
cd finance-dashboard-api
```

**2. Install dependencies**

```bash
npm install
```

**3. Create your environment file**

```bash
# Windows PowerShell
copy .env.example .env

# Linux / Mac
cp .env.example .env
```

**4. Fill in your `.env` values**

Open `.env` and update:

```
DB_PASSWORD=your_actual_mysql_password
JWT_SECRET=<generate below>
```

To generate a secure JWT secret:

```bash
node -e "console.log(require('crypto').randomBytes(64).toString('hex'))"
```

**5. Create the database**

```bash
mysql -u root -p
```

Inside MySQL:

```sql
CREATE DATABASE finance_dashboard;
EXIT;
```

**6. Run the schema**

```bash
# Linux / Mac
mysql -u root -p finance_dashboard < migrations/schema.sql

# Windows PowerShell
Get-Content migrations\schema.sql | mysql -u root -p finance_dashboard
```

**7. Start the server**

```bash
npm run dev
```

**8. Verify it's running**

```bash
curl http://localhost:3000/health
```

Expected response:

```json
{ "status": "ok", "timestamp": "2026-04-02T12:00:00.000Z" }
```

---

## Roles & Permissions

| Role | Records (read) | Records (write) | Dashboard | User Management |
|---|---|---|---|---|
| `admin` | All users' records | ✅ Full access | ✅ Can query any user | ✅ Full access |
| `analyst` | All users' records | ❌ Read-only | ✅ Can query any user | ❌ |
| `viewer` | Own records only | ✅ Own records only | ❌ | ❌ |

> `viewer` is the **default role** assigned on registration.

To promote a user to admin:

```sql
UPDATE users
SET role_id = (SELECT id FROM roles WHERE name = 'admin')
WHERE email = 'your@email.com';
```

---

## API Reference

All protected endpoints require:

```
Authorization: Bearer <token>
```

---

### Auth

| Method | Endpoint | Auth | Description |
|---|---|---|---|
| POST | `/api/v1/auth/register` | Public | Create a new account |
| POST | `/api/v1/auth/login` | Public | Login and receive a JWT |

**POST `/api/v1/auth/register`**

```json
{
  "name": "Jane Doe",
  "email": "jane@example.com",
  "password": "Secret123"
}
```

Validation rules: name ≥ 2 chars, valid email, password ≥ 8 chars with at least one number.

Response `201`:

```json
{
  "status": "success",
  "message": "Account created successfully.",
  "data": { "id": 1, "name": "Jane Doe", "email": "jane@example.com", "role": "viewer" }
}
```

**POST `/api/v1/auth/login`**

```json
{ "email": "jane@example.com", "password": "Secret123" }
```

Response `200`:

```json
{
  "status": "success",
  "message": "Login successful.",
  "data": {
    "token": "eyJ...",
    "user": { "id": 1, "name": "Jane Doe", "email": "jane@example.com", "role": "viewer" }
  }
}
```

---

### Financial Records

| Method | Endpoint | Roles | Description |
|---|---|---|---|
| POST | `/api/v1/records` | admin, viewer | Create a record |
| GET | `/api/v1/records` | admin, analyst, viewer | List records (paginated, filterable) |
| GET | `/api/v1/records/:id` | admin, analyst, viewer | Get one record |
| PUT | `/api/v1/records/:id` | admin, viewer | Full update (all fields required) |
| PATCH | `/api/v1/records/:id` | admin, viewer | Partial update |
| DELETE | `/api/v1/records/:id` | admin, viewer | Soft delete |

> Admins and analysts see all users' records. Viewers see only their own.

**POST / PUT body:**

```json
{
  "type": "income",
  "amount": 5000,
  "category": "Salary",
  "description": "Monthly salary",
  "record_date": "2026-04-01"
}
```

Validation rules: `type` must be `income` or `expense`, `amount` must be positive, `record_date` cannot be in the future.

**GET `/api/v1/records` — query parameters:**

| Parameter | Type | Description |
|---|---|---|
| `page` | number | Page number (default: 1) |
| `limit` | number | Results per page (default: 20, max: 100) |
| `type` | string | Filter by `income` or `expense` |
| `category` | string | Filter by category (partial match) |
| `from` | date | Filter from date (ISO 8601) |
| `to` | date | Filter to date (ISO 8601) |
| `search` | string | Search description and category |
| `sortBy` | string | `amount`, `record_date`, `created_at` |
| `sortOrder` | string | `ASC` or `DESC` (default: DESC) |

Example:

```
GET /api/v1/records?type=income&sortBy=amount&sortOrder=DESC&page=1&limit=10
```

Response `200`:

```json
{
  "status": "success",
  "records": [...],
  "pagination": {
    "total": 42,
    "page": 1,
    "limit": 10,
    "totalPages": 5,
    "hasNext": true,
    "hasPrev": false
  }
}
```

---

### Dashboard

| Method | Endpoint | Roles | Description |
|---|---|---|---|
| GET | `/api/v1/dashboard/summary` | admin, analyst | Total income, expense, and net balance |
| GET | `/api/v1/dashboard/trends` | admin, analyst | Monthly income/expense trends |
| GET | `/api/v1/dashboard/categories` | admin, analyst | Spending breakdown by category |

All dashboard endpoints accept optional `?from=` and `?to=` date filters. Admins and analysts can pass `?userId=` to query any user's data.

**GET `/api/v1/dashboard/summary`** — Response `200`:

```json
{
  "status": "success",
  "data": {
    "total_income": 15000,
    "total_expense": 8200,
    "net_balance": 6800,
    "record_count": 12,
    "date_range": { "from": "2026-01-01", "to": "2026-04-01" }
  }
}
```

**GET `/api/v1/dashboard/trends`** — accepts `?year=2026`. Response `200`:

```json
{
  "status": "success",
  "data": [
    { "month": "2026-01", "income": 5000, "expense": 2700, "net": 2300 },
    { "month": "2026-02", "income": 5000, "expense": 2800, "net": 2200 }
  ]
}
```

**GET `/api/v1/dashboard/categories`** — accepts `?type=expense`. Response `200`:

```json
{
  "status": "success",
  "data": [
    { "category": "Rent", "count": 3, "total": 4500, "percentage": 54.88 },
    { "category": "Food", "count": 8, "total": 2100, "percentage": 25.61 }
  ]
}
```

---

### User Management (Admin only)

| Method | Endpoint | Description |
|---|---|---|
| GET | `/api/v1/users` | List all users (paginated, searchable) |
| GET | `/api/v1/users/:id` | Get one user |
| PATCH | `/api/v1/users/:id/role` | Change user role |
| DELETE | `/api/v1/users/:id` | Deactivate a user |

**PATCH `/api/v1/users/:id/role` body:**

```json
{ "role": "analyst" }
```

---

## Optional Enhancements Implemented

From the assignment's optional list, the following were included:

- **JWT authentication** — all protected routes require a signed Bearer token
- **Pagination** — all list endpoints (`/records`, `/users`) support `page` and `limit`
- **Search support** — records support full-text search across `description` and `category`; users support search across `name` and `email`
- **Soft delete** — records are never physically removed; `is_deleted` + `deleted_at` preserve history
- **Rate limiting** — 100 requests per 15 minutes per IP via `express-rate-limit`
- **Unit + integration tests** — 17 tests across `utils.test.js` and `api.test.js`

---



```bash
npm test
```

17 tests across unit and integration suites. Integration tests run against the real development database using unique timestamped emails so re-runs never collide.

```
PASS tests/unit/utils.test.js
  AppError — 2 tests
  getPagination — 3 tests
  getPaginationMeta — 2 tests

PASS tests/integration/api.test.js
  Auth endpoints — 4 tests
  Records endpoints — 5 tests
  Dashboard endpoints — 1 test
```

---

## Error Responses

All errors follow a consistent format:

```json
{
  "status": "fail",
  "message": "Descriptive error message here."
}
```

| Status Code | Meaning |
|---|---|
| 400 | Validation error |
| 401 | Missing or invalid token |
| 403 | Insufficient role / access denied |
| 404 | Resource not found |
| 409 | Duplicate (e.g. email already registered) |
| 500 | Unexpected server error |

In `development` mode, responses also include a `stack` field for debugging.

---

## Key Design Decisions

**Soft delete on financial records** — Records are never physically removed. `is_deleted` and `deleted_at` columns preserve history for audit purposes. Sequelize's `defaultScope` hides deleted records transparently, so no query accidentally returns deleted data.

**Password hash excluded by default** — The User model's `defaultScope` excludes `password_hash` from all queries. Only `User.scope('withPassword')` retrieves it, used exclusively in the login service. This prevents accidental hash exposure in list endpoints.

**Raw SQL for dashboard aggregations** — CRUD operations use Sequelize ORM for clean model handling. Dashboard queries use raw parameterized SQL for conditional `SUM` aggregations — clearer and more performant, while still being fully injection-safe through named parameters.

**Same error message for wrong email and wrong password** — Prevents account enumeration attacks, where an attacker could determine which email addresses are registered by comparing error messages.

**`COALESCE` around `SUM`** — MySQL returns `NULL` for `SUM` of zero rows. `COALESCE` converts this to `0`, so users with no records see clean zeros rather than `null` on their dashboard.

**`isOperational` flag on errors** — Distinguishes expected runtime errors (404, 401, validation failures) from programmer bugs. Only operational errors return their real message. Non-operational errors return a generic message in production to avoid leaking internals.

---

## Assumptions

- One role per user — multi-role support would require a `user_roles` join table, which is outside scope
- Financial amounts are stored as `DECIMAL(12,2)` — maximum value is 999,999,999.99
- Record dates cannot be set in the future
- Deleted records are hidden from all normal queries but preserved in the database
- JWT tokens expire in 7 days (configurable via `JWT_EXPIRES_IN` in `.env`)
- Integration tests run against the real development database, not a mock
- **Analyst read scope**: analysts can read all users' records (and dashboard data for any user) but cannot create, update, or delete any records
- **Trends gap-filling**: `/dashboard/trends` always returns all 12 months for the requested year, using `0` for months with no data so frontend charts never have missing data points

---

## Environment Variables

| Variable | Description | Example |
|---|---|---|
| `NODE_ENV` | Runtime environment | `development` |
| `PORT` | Server port | `3000` |
| `DB_HOST` | MySQL host | `localhost` |
| `DB_PORT` | MySQL port | `3306` |
| `DB_NAME` | Database name | `finance_dashboard` |
| `DB_USER` | MySQL username | `root` |
| `DB_PASSWORD` | MySQL password | `yourpassword` |
| `JWT_SECRET` | Secret for signing JWTs (min 64 chars) | generated via `crypto` |
| `JWT_EXPIRES_IN` | Token expiry | `7d` |
| `RATE_LIMIT_WINDOW_MS` | Rate limit window in ms | `900000` (15 min) |
| `RATE_LIMIT_MAX` | Max requests per window | `100` |

---

## Available Scripts

| Script | Description |
|---|---|
| `npm run dev` | Start with nodemon (auto-restarts on changes) |
| `npm start` | Start in production mode |
| `npm test` | Run all tests |
