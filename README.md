# Mini JIRA – Project Management System

A web-based project and issue tracker inspired by JIRA: projects with members, issues with a
JIRA-style board (drag and drop between status columns), comments, activity history, search,
filters, pagination and a dashboard, with role-based access (ADMIN, MANAGER, MEMBER).

| Part     | Stack                                                        | Status      |
| -------- | ------------------------------------------------------------ | ----------- |
| Backend  | Node.js 20+, Express 5, MongoDB (local) + Mongoose, Joi, JWT | Done        |
| Frontend | React.js                                                     | In progress |

```
/
├── backend/            Express REST API
│   ├── src/
│   │   ├── config/       env validation, MongoDB connection, Winston logger
│   │   ├── constants/    roles, statuses, priorities, types, activity actions
│   │   ├── models/       User, Session, Project, Issue, Comment, Activity
│   │   ├── validators/   Joi schemas for every body, param and query
│   │   ├── middlewares/  authenticate/authorize, validate, error handler, 404
│   │   ├── services/     business logic
│   │   ├── controllers/  HTTP in/out only
│   │   ├── routes/       routers mounted under /api
│   │   ├── utils/        ApiError, responses, pagination/cursor, tokens, cookies
│   │   ├── app.js        Express app
│   │   └── server.js     starts the server
│   ├── scripts/seed.js   sample data
│   └── docs/             DB_DESIGN.md, api-curl.md, postman_collection.json
├── frontend/           React app (in progress)
└── CLAUDE.md
```

---

## Setup

### Prerequisites

- Node.js 20 or newer
- MongoDB running locally on `mongodb://127.0.0.1:27017` (Community Server or Docker:
  `docker run -d -p 27017:27017 mongo`)

### Database setup

Nothing to create by hand: the database (`mini_jira` by default) and its collections and indexes
are created automatically on first start. Load the sample data with the seed script (below).

### Backend setup

```bash
cd backend
npm install
cp .env.example .env        # Windows PowerShell: Copy-Item .env.example .env
```

Edit `.env`: at least set `JWT_ACCESS_SECRET` (long random string) and `SEED_ADMIN_PASSWORD`.

```bash
npm run seed    # creates the admin, sample users, projects, issues and comments
npm run dev     # http://localhost:5000/api  (npm start for production mode)
```

Check it: `GET http://localhost:5000/api/health` → `{ "status": "ok", "database": "connected" }`.

| Script           | What it does                                 |
| ---------------- | -------------------------------------------- |
| `npm run dev`    | Start with auto-restart (nodemon)            |
| `npm start`      | Start                                        |
| `npm run seed`   | Seed admin + sample data (safe to run again) |
| `npm run lint`   | ESLint                                       |
| `npm run format` | Prettier                                     |

### Seeded accounts

**The ADMIN account is created only by the seed script** — registration always creates a MEMBER,
and only an ADMIN can change roles. The admin's email and password come from `SEED_ADMIN_EMAIL` /
`SEED_ADMIN_PASSWORD` in `backend/.env`.

| Role    | Email                     | Password                                     |
| ------- | ------------------------- | -------------------------------------------- |
| ADMIN   | `admin@example.com`       | `SEED_ADMIN_PASSWORD` from `.env`            |
| MANAGER | `mia.manager@example.com` | `SEED_USER_PASSWORD` (default `Password123`) |
| MEMBER  | `john@example.com`        | `SEED_USER_PASSWORD`                         |
| MEMBER  | `sarah@example.com`       | `SEED_USER_PASSWORD`                         |
| MEMBER  | `alex@example.com`        | `SEED_USER_PASSWORD`                         |
| MEMBER  | `priya@example.com`       | `SEED_USER_PASSWORD`                         |

Sample data: projects **ECOM** (E-Commerce Platform, 14 issues), **MOB** (Mobile App, 6 issues) and
**HRP** (HR Portal, 2 issues) with issues in every status, priority and type, overdue / due-today /
future due dates, comments, and the matching activity history. The seed is idempotent: existing
users (by email) and projects (by key) are skipped. To reseed from scratch, drop the `mini_jira`
database first.

### Frontend setup

_To be added with the frontend._

---

## Environment variables (`backend/.env`)

| Variable                      | Default                              | Description                                                   |
| ----------------------------- | ------------------------------------ | ------------------------------------------------------------- |
| `NODE_ENV`                    | `development`                        | `development` / `production` / `test`                         |
| `PORT`                        | `5000`                               | API port                                                      |
| `CLIENT_URL`                  | —                                    | Frontend origin allowed by CORS, e.g. `http://localhost:3000` |
| `MONGO_URI`                   | —                                    | e.g. `mongodb://127.0.0.1:27017/mini_jira`                    |
| `MONGO_URI_TEST`              | —                                    | Database used when `NODE_ENV=test`                            |
| `JWT_ACCESS_SECRET`           | —                                    | Secret for signing access tokens (min 32 chars)               |
| `JWT_ACCESS_EXPIRES_IN`       | `5m`                                 | Access token lifetime (`s`, `m`, `h`, `d`)                    |
| `JWT_ISSUER` / `JWT_AUDIENCE` | `mini-jira-api` / `mini-jira-client` | `iss` / `aud` claims, checked on every request                |
| `REFRESH_TOKEN_EXPIRES_IN`    | `7d`                                 | Session / refresh token lifetime (fixed from login)           |
| `REFRESH_COOKIE_NAME`         | `refreshToken`                       | Name of the httpOnly refresh cookie                           |
| `REFRESH_COOKIE_SECURE`       | `false`                              | `true` when served over HTTPS                                 |
| `REFRESH_COOKIE_SAMESITE`     | `strict`                             | `strict` / `lax` / `none` (`none` requires secure=true)       |
| `COMMENT_EDIT_WINDOW_MINUTES` | `20`                                 | How long after posting a comment can be edited                |
| `LOG_LEVEL`                   | `info`                               | Winston level                                                 |
| `SEED_ADMIN_NAME`             | `Admin`                              | Seeded admin name                                             |
| `SEED_ADMIN_EMAIL`            | —                                    | Seeded admin email                                            |
| `SEED_ADMIN_PASSWORD`         | —                                    | Seeded admin password                                         |
| `SEED_USER_PASSWORD`          | —                                    | Password of the sample manager/member accounts                |

All variables are validated at startup; the server refuses to start with a clear message if one is
missing or invalid.

---

## API documentation

- **Postman collection:** [backend/docs/postman_collection.json](backend/docs/postman_collection.json)
  — import it, set the `adminPassword` variable, send a Login request. Tokens and ids are saved
  automatically; the collection runs top to bottom in the Collection Runner.
- **curl examples, rules and error cases:** [backend/docs/api-curl.md](backend/docs/api-curl.md)
- **Database design:** [backend/docs/DB_DESIGN.md](backend/docs/DB_DESIGN.md)

Base URL: `http://localhost:5000/api`. All endpoints except register, login, refresh and health
need `Authorization: Bearer <accessToken>`.

| Method | Endpoint                               | Access                | Description                                   |
| ------ | -------------------------------------- | --------------------- | --------------------------------------------- |
| POST   | `/auth/register`                       | public                | Register (always MEMBER)                      |
| POST   | `/auth/login`                          | public                | Access token in body, refresh token in cookie |
| POST   | `/auth/refresh`                        | refresh cookie        | New access token, rotates refresh token       |
| POST   | `/auth/logout`                         | logged in             | End this session                              |
| POST   | `/auth/logout-all`                     | logged in             | End all sessions of the user                  |
| GET    | `/auth/me`                             | logged in             | Current user                                  |
| GET    | `/users`                               | ADMIN, MANAGER        | List/search users                             |
| PATCH  | `/users/:userId/role`                  | ADMIN                 | Change a user's role                          |
| POST   | `/projects`                            | ADMIN                 | Create project                                |
| GET    | `/projects`                            | logged in             | Accessible projects (search, status, pages)   |
| GET    | `/projects/:projectId`                 | ADMIN or member       | Details with members                          |
| PATCH  | `/projects/:projectId`                 | ADMIN                 | Update name/description/status                |
| POST   | `/projects/:projectId/members`         | ADMIN                 | Add member                                    |
| DELETE | `/projects/:projectId/members/:userId` | ADMIN                 | Remove member                                 |
| POST   | `/projects/:projectId/issues`          | project members       | Create issue                                  |
| GET    | `/projects/:projectId/issues`          | project members       | Search, filter, sort, paginate issues         |
| GET    | `/projects/:projectId/board`           | project members       | Board columns, cursor pagination per column   |
| GET    | `/issues/:issueId`                     | project members       | Issue details                                 |
| PATCH  | `/issues/:issueId`                     | see permissions       | Update issue                                  |
| PATCH  | `/issues/:issueId/status`              | see permissions       | Change status (drag and drop)                 |
| DELETE | `/issues/:issueId`                     | ADMIN                 | Delete issue (+ comments, activity)           |
| GET    | `/issues/:issueId/activity`            | project members       | History, newest first                         |
| GET    | `/issues/:issueId/comments`            | project members       | Comments, oldest first                        |
| POST   | `/issues/:issueId/comments`            | project members       | Add comment                                   |
| PATCH  | `/comments/:commentId`                 | author, within 20 min | Edit comment                                  |
| DELETE | `/comments/:commentId`                 | author or ADMIN       | Delete comment                                |
| GET    | `/dashboard/stats`                     | logged in             | Counts, per status/priority, due today        |
| GET    | `/health`                              | public                | Health check                                  |

Response format: `{ success: true, message, data }`; lists:
`{ success: true, data: [], page, limit, total, totalPages }`; errors:
`{ success: false, message, errors?: [{ location, field, message }] }`. Status codes: 400
validation, 401 not logged in / bad token, 403 not allowed, 404 not found, 409 conflict, 500
server error.

### Permissions

The assignment allows adjusting permissions if documented; this is the implemented matrix.

| Action                                   | ADMIN                             | MANAGER                 | MEMBER                                     |
| ---------------------------------------- | --------------------------------- | ----------------------- | ------------------------------------------ |
| Create / update projects, manage members | ✅                                | ❌                      | ❌                                         |
| See projects                             | all                               | projects they belong to | projects they belong to                    |
| Create issues                            | ✅                                | ✅                      | ✅ unassigned or assigned to themselves    |
| Edit issue fields                        | ✅                                | ✅                      | only issues assigned to them, not assignee |
| Assign / reassign                        | ✅                                | ✅                      | ❌                                         |
| Change status (drag and drop)            | ✅                                | ✅                      | only issues assigned to them               |
| Delete issues                            | ✅                                | ❌                      | ❌                                         |
| Add / read comments                      | ✅                                | ✅                      | ✅                                         |
| Edit comments                            | own, within 20 minutes of posting | same                    | same                                       |
| Delete comments                          | any                               | own                     | own                                        |
| Change user roles                        | ✅                                | ❌                      | ❌                                         |

Issue and comment rights apply only inside projects the user is a member of (ADMIN: all projects).
An assignee must be a member of the project.

---

## Architecture decisions

- **Layers:** routes → `authenticate` / `authorize` → Joi `validate` → controller → service →
  Mongoose model. Controllers only translate HTTP; all rules live in services.
- **Validation everywhere:** every body, param and query has a Joi schema; unknown fields are
  rejected (400). Mongoose schemas repeat the important constraints (required, enums, lengths,
  unique).
- **Central error handling:** one error handler maps `ApiError`, Mongoose validation/cast errors,
  duplicate keys (409), malformed JSON and JWT errors to proper status codes; unexpected errors
  return a plain 500 and are logged with their stack. Express 5 forwards async errors itself.
- **Authentication:**
  - Short-lived **access token** (JWT, 5 min, HS256 pinned) with `sub`, `sid` (session),
    `ver` (token version), `iss`, `aud`. **No role in the token** — the role is read from the
    database on every request, so role changes apply immediately.
  - **Refresh token**: random 48 bytes in an **httpOnly, SameSite=Strict cookie** limited to
    `/api/auth`; only its SHA-256 hash is stored in a `sessions` document. Refreshing rotates it;
    reusing an old one revokes the session (theft detection).
  - **Logout** deletes the session, so the access token stops working immediately.
    **Logout-all** and **role change** delete every session and increase `tokenVersion`.
  - Passwords: bcrypt (cost 10, random salt). Login takes the same time for unknown emails and
    wrong passwords (no account discovery by timing).
- **Issue keys** come from an atomic per-project counter (`$inc`), starting at 101, so concurrent
  creates never collide. See [DB_DESIGN.md](backend/docs/DB_DESIGN.md).
- **Activity history** is written by the services from the real old/new values; the readable
  sentence is built when reading. A failed activity write is logged to `logs/error.log` and does not
  fail the request.
- **Search/filter/pagination on the server:** issue list uses page-based pagination (shape required
  by the brief); priority sorts by rank, missing due dates sort last. The **board** uses
  **cursor (keyset) pagination** per column on `(createdAt, _id)`, so infinite scroll never skips or
  repeats an issue, even while issues move between columns.
- **Dashboard** counts come from one aggregation with `$facet`, scoped to the user's projects.
- **Logging:** Winston — `logs/error.log` (errors), `logs/combined.log` (all), console in
  development, silent in tests. Unhandled rejections and crashes are logged.
- **Security basics:** helmet headers, CORS limited to `CLIENT_URL` with credentials, JSON body
  limit 100 kB, user search input escaped before use in regular expressions, passwords and token
  hashes never returned.

## Known limitations

- **No multi-document transactions:** local single-node MongoDB does not support them. The main
  write always happens first (e.g. issue saved, then activity); a crash in between could leave an
  issue without its activity row. The atomic counter and unique indexes still prevent duplicates.
- **Refresh in several tabs at once:** two simultaneous refreshes with the same cookie look like
  token reuse and end the session. The frontend must send one refresh at a time.
- **Automated tests not included yet** (optional in the brief). Every phase was verified with
  scripted end-to-end checks against a separate throwaway database.
- **Search** uses case-insensitive regular expressions (finds partial words) and is not
  index-backed; fine for the size of one project, would need a text/Atlas Search index at scale.
- **"Today" / "overdue"** use the UTC calendar day.
- Not implemented: password change/reset, email verification, rate limiting, file attachments,
  ordering of cards inside a column.
- Removing a project member who still has assigned issues is refused (409) — reassign first.

## Optional features implemented

None of the optional list (real-time updates, optimistic UI, automated tests, Redis, advanced audit
log, CSV import) yet. Extras beyond the required scope: refresh-token sessions with rotation and
reuse detection, logout from all devices, cursor-based board pagination, dashboard open issues per
priority and today's due issues, 20-minute comment edit window with `editedAt`.
