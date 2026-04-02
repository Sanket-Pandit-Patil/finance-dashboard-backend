# Finance Dashboard API

Backend for a **finance dashboard**: users sign up and log in, **roles** control what they can do, **financial records** are stored and queried with filters, and **dashboard endpoints** return aggregated analytics (totals, categories, trends, recent activity).

**Stack:** Node.js, Express, TypeScript, PostgreSQL (e.g. Neon), Prisma, JWT, bcrypt, Zod, Swagger UI + swagger-jsdoc, express-rate-limit.

## 🧠 Why PostgreSQL?
PostgreSQL was chosen due to its strong support for relational data, transactional integrity, and efficient aggregation queries required for financial analytics such as totals, trends, and category-based summaries.

---
## 🚀 Highlights

- Role-based access control with ownership-level permissions
- Financial analytics using aggregation and grouping
- Soft delete with restore and permanent deletion
- Clean layered architecture (Controller → Service → DB)
- Fully documented APIs with Swagger

---

## What is this project? (simple)

You are building a backend where:

1. **Users** sign up / log in and have a **role**.
2. **Financial records** capture income/expense, category, date, and notes.
3. **Dashboard / analytics** answers “how much in, how much out, net, by category, over time?”
4. **Access control** ensures a **Viewer** cannot do admin-only actions, etc.

**Real-world analogy:** a small **accounting / expense** app or internal **finance SaaS**: viewers see reports, analysts can enter and adjust data, admins run the system.

---

## Key design principle

> The system is designed using **separation of concerns**, where **routing**, **business logic**, and **data access** are handled independently to ensure **maintainability** and **scalability**.

In this repo:

- **Routes** (`src/routes/`) — HTTP wiring, middleware order, thin handlers.
- **Services** (`src/services/`) — business rules, aggregation, orchestration.
- **Data access** — Prisma in services (no raw SQL except parameterized trends for `date_trunc`).
- **Cross-cutting** — auth (`authenticate`), RBAC (`requireRoles`), validation (Zod + `validate` middleware), errors (`AppError` + `errorHandler`).

**Request mental model:**

`User → API → Auth (JWT) → Role check → Validation → Service logic → DB → Response`

---

## The four building blocks

| Block | What it answers | Implementation |
|--------|-----------------|----------------|
| **1. User system** | Who is using the system and what can they do? | `POST /auth/register` (public → `VIEWER`), `POST /auth/login`, admin `/users` CRUD, JWT + bcrypt |
| **2. Financial records** | What data do we store? | Prisma `FinancialRecord`: amount, type, category, date, notes, `userId`, soft delete |
| **3. Dashboard / analytics** | What insights do we expose? | `GET /dashboard/summary`, `/trends`, `/recent` — `SUM`, `GROUP BY`, filtered queries |
| **4. Access control** | Who may perform which action? | Middleware: authenticated user + role matrix below |

---

## Permission matrix (evaluator-friendly)

This is the **intended** behavior implemented in code.

| Action | Viewer | Analyst | Admin |
|--------|:------:|:-------:|:-----:|
| View records (list / get) | ✅ | ✅ | ✅ |
| Create records | ❌ | ✅ | ✅ |
| Update records | ❌ | ✅ (own records only) | ✅ (any) |
| Delete records (soft) | ❌ | ❌ | ✅ |
| Restore soft-deleted record | ❌ | ❌ | ✅ |
| Permanently delete record (purge) | ❌ | ❌ | ✅ |
| View dashboard / insights | ✅ | ✅ | ✅ |
| Manage users (create / list / update role & status) | ❌ | ❌ | ✅ |

**Notes:**

- **Signup** (`POST /auth/register`) always creates **`VIEWER`** + **`ACTIVE`**. Admins can promote users via `PATCH /users/:id`.
- **Analyst updates:** `PATCH /records/:id` allowed only when `record.userId` matches the analyst’s user id; **admins** may update any record.
- **Delete** is **admin-only**: soft delete sets `deleted_at` (hidden from lists/aggregates). **Restore** (`POST /records/:id/restore`) clears `deleted_at`. **Purge** (`DELETE /records/:id/permanent`) removes the row from the database (irreversible).
- **Inactive** users cannot log in; existing JWTs are rejected at request time.

---

## Assumptions

- **Currency:** single implicit currency; amounts as `DECIMAL(14,2)`.
- **Record visibility:** all authenticated roles see **all** non-deleted records and the same dashboard aggregates (org-wide view). *Record `userId` tracks who created the row.*
- **Extras kept on purpose:** soft delete, pagination + filters on records, rate limiting, OpenAPI + Swagger UI, Neon-friendly PostgreSQL.

---

## Setup

1. **Node.js 20+**
2. Copy env:

   ```bash
   cp .env.example .env
   ```

   Set `DATABASE_URL` (Neon; use `sslmode=require` if needed) and `JWT_SECRET` (≥ 16 characters).

3. **Database + seed**

   ```bash
   npm install
   npx prisma db push
   npm run db:seed
   ```

4. **Run**

   ```bash
   npm run dev
   ```

   - API: `http://localhost:3000/api/v1`
   - **Swagger UI:** `http://localhost:3000/api-docs`

### Production build

```bash
npm run build
npm start
```

---

## Seed users (demo)

| Email | Password | Role |
|-------|----------|------|
| admin@example.com | Admin123! | ADMIN |
| analyst@example.com | Analyst123! | ANALYST |
| viewer@example.com | Viewer123! | VIEWER |

---

## API overview (`/api/v1`)

| Method | Path | Auth | Description |
|--------|------|------|---------------|
| GET | `/health` | No | Liveness |
| POST | `/auth/register` | No | Sign up → `VIEWER` + JWT (rate limited) |
| POST | `/auth/login` | No | JWT (rate limited) |
| GET | `/users` | Admin | List users |
| POST | `/users` | Admin | Create user (any role) |
| PATCH | `/users/:id` | Admin | Update role / status |
| GET | `/records` | JWT | List + filters + pagination + **sort** (`sortBy`: `date` or `createdAt`; `sortOrder`: `asc` or `desc`) |
| GET | `/records/:id` | JWT | Get one |
| POST | `/records` | Admin, Analyst | Create |
| PATCH | `/records/:id` | Admin, Analyst | Update (analyst: **own** records only) |
| DELETE | `/records/:id` | Admin | Soft delete |
| POST | `/records/:id/restore` | Admin | Restore soft-deleted record |
| DELETE | `/records/:id/permanent` | Admin | Hard delete (purge) |
| GET | `/dashboard/summary` | JWT | Totals, net, category breakdown |
| GET | `/dashboard/trends` | JWT | Weekly / monthly buckets |
| GET | `/dashboard/recent` | JWT | Recent activity |

**Header:** `Authorization: Bearer <accessToken>`

### Example flows

**Create record**

1. Client sends `POST /records` with body + JWT.  
2. `authenticate` → load user, reject if inactive.  
3. `requireRoles(ADMIN, ANALYST)` → **403** if `VIEWER`.  
4. Zod validates body.  
5. `record.service` persists (Prisma); response returns normalized `amount` as number.

**Dashboard summary**

1. Client sends `GET /dashboard/summary?from=&to=` with JWT.  
2. Auth passes for any active role.  
3. `dashboard.service` runs aggregates (`SUM` / `groupBy`) with `deletedAt: null` and optional date range.  
4. JSON: total income, total expense, net, counts, category totals.

### Query examples

- Records: `GET /records?type=EXPENSE&category=Rent&from=2025-01-01&to=2025-12-31&page=1&limit=20&sortBy=createdAt&sortOrder=asc`
- Dashboard: `GET /dashboard/summary?from=2025-01-01&to=2025-12-31`
- Trends: `GET /dashboard/trends?granularity=weekly`

---

## OpenAPI / Swagger

- Canonical paths/schemas: `src/openapi.ts`
- **swagger-jsdoc** merge: `src/swaggerSpec.ts` (dev: scans `src/routes/*` for optional `@openapi` blocks)
- UI: `/api-docs`

## API examples (curl & Postman)

- **cURL happy paths:** [`docs/curl-happy-paths.md`](docs/curl-happy-paths.md)
- **Postman / Thunder Client:** import [`docs/postman/Finance-Dashboard-API.postman_collection.json`](docs/postman/Finance-Dashboard-API.postman_collection.json) (set `baseUrl` and run **Auth → Login admin**; the test script stores `accessToken` on the collection).

---

## Rate limiting

- **Global** limiter on `/api/v1/*` (higher cap when `NODE_ENV !== production`).
- **Stricter** limiter on `/api/v1/auth/*` (register + login).

---

## Error format

```json
{
  "error": {
    "code": "VALIDATION_ERROR",
    "message": "Validation failed",
    "details": {}
  }
}
```

---

## What we intentionally avoid (common mistakes)

- Putting **business logic** only inside route handlers (logic lives in **services**).
- **No role checks** on mutating routes (every sensitive route uses **authenticate** + **requireRoles** where needed).
- **CRUD-only** API with no analytics (dashboard uses **aggregation** and **GROUP BY** / trends SQL).
- **Unclear naming** — resources are `records`, `users`, `dashboard`; roles match enums in Prisma.

---

## Tradeoffs

- **Helmet CSP** disabled globally so Swagger UI works easily in local/demo; for production, scope relaxed CSP to `/api-docs` only or serve docs separately.
- **Org-wide** read access to records; tightening to per-user rows would be a schema + filter change on `listRecords` / dashboard `where` clauses.

---

## License

Assessment / portfolio use.
