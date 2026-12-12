# CLAUDE.md

Guidance for Claude Code when working in this repository. These rules are **mandatory** and apply to every task.

---

## 1. Project Overview

Full-stack web application with two top-level folders:

```
/
├── backend/     # Node.js + Express.js REST API
├── frontend/    # React.js client
└── CLAUDE.md
```

- **Backend:** Node.js, Express.js
- **Frontend:** React.js
- **Database:** MongoDB (local instance, e.g. `mongodb://127.0.0.1:27017/<db_name>`), accessed via Mongoose

---

## 2. Workflow Rules (MOST IMPORTANT)

### 2.1 Plan first — code only after approval
1. For every feature, change or phase, **first present a written plan** that covers:
   - Goal and scope
   - Files/folders to be created or changed (backend and frontend)
   - API endpoints (method, route, request body, response, status codes)
   - Data models / schema changes
   - Validation rules
   - Test cases to be written
   - Any new dependencies, and why they are needed
2. **Do NOT write, edit or generate any code until the user explicitly approves the plan.**
3. If the plan needs to change during implementation, stop, explain the change, and get approval again.

### 2.2 Work in phases
- Break all work into small, clearly named **phases** (e.g. *Phase 1: Project setup*, *Phase 2: Auth*, ...).
- Complete one phase fully (code + tests + passing test run) before starting the next.
- At the end of each phase, give a short summary: what was built, test results, and what the next phase is.

### 2.3 Testing is required for every feature
- Every feature must include the necessary test cases:
  - **Backend:** unit tests (services, validators, utilities) and integration tests (API routes) — Jest + Supertest. Use a separate test database (e.g. `<db_name>_test`) or `mongodb-memory-server`; never run tests against the development database.
  - **Frontend:** component and behavior tests — Jest/Vitest + React Testing Library.
- Cover success paths, validation failures, error handling and edge cases.

### 2.4 Run all tests before committing a phase
- Before committing a phase, **run the complete test suite** for both backend and frontend:
  ```bash
  cd backend && npm test
  cd frontend && npm test
  ```
- **All tests must pass.** If any test fails, fix it before committing — never skip, delete or disable tests to make the suite pass.
- Report the test results (passed/failed counts) to the user before committing.
- Commit only when the user asks. Use one clear commit message per phase, e.g. `Phase 2: Add user authentication`.

---

## 3. Environment Files

Both `backend/` and `frontend/` must contain:

| File           | Purpose                                                   | Committed to git? |
|----------------|-----------------------------------------------------------|-------------------|
| `.env`         | Real local values                                         | **No** (gitignored) |
| `.env.example` | Same keys as `.env` with placeholder/sample values        | Yes               |

- Whenever a new environment variable is added to `.env`, add the same key to `.env.example`.
- Never hard-code secrets, URLs or ports in source code — read them from environment variables.
- Never commit `.env` files. Make sure `.gitignore` includes `.env`.

### backend/.env.example
```env
NODE_ENV=development
PORT=5000
MONGO_URI=mongodb://127.0.0.1:27017/app_db
MONGO_URI_TEST=mongodb://127.0.0.1:27017/app_db_test
JWT_ACCESS_SECRET=replace_with_a_long_random_secret
JWT_ACCESS_EXPIRES_IN=5m
REFRESH_TOKEN_EXPIRES_IN=7d
# full list of keys: backend/.env.example
CLIENT_URL=http://localhost:3000
```

### frontend/.env.example
```env
# Vite exposes only variables prefixed with VITE_
VITE_API_BASE_URL=http://localhost:5000/api
```

---

## 4. Coding Standards

### 4.1 General
- Use **async/await** for all asynchronous code. Do not use raw `.then()` chains or callbacks.
- Handle every error: wrap async logic in `try/catch` or a shared `asyncHandler` wrapper, and pass errors to the central error handler.
- Use `const`/`let` (never `var`), meaningful names, small single-purpose functions.
- Keep code formatted and linted (ESLint + Prettier).
- No unused code, commented-out code or `console.log` left in committed code (use a logger in the backend).

### 4.2 Backend (Node.js + Express)
- Suggested structure:
  ```
  backend/
  ├── src/
  │   ├── config/        # db connection, env config
  │   ├── models/        # Mongoose schemas
  │   ├── controllers/   # request/response handling
  │   ├── services/      # business logic
  │   ├── routes/        # Express routers
  │   ├── middlewares/   # auth, error handler, validation
  │   ├── validators/    # request validation schemas
  │   ├── utils/
  │   ├── app.js         # Express app (exported for tests)
  │   └── server.js      # starts the server
  ├── tests/
  ├── .env
  └── .env.example
  ```
- **Validation is mandatory** for every request input (body, params, query) using a proper validator library (e.g. `express-validator` or `Joi`). Also define validation in Mongoose schemas (required, types, enums, min/max, unique).
- Return consistent JSON responses, e.g.:
  ```json
  { "success": true, "data": {}, "message": "..." }
  { "success": false, "message": "...", "errors": [] }
  ```
- Use correct HTTP status codes (200, 201, 400, 401, 403, 404, 409, 500).
- Use a centralized error-handling middleware.
- Security basics: `helmet`, `cors` (restricted to `CLIENT_URL`), hash passwords with `bcrypt`, never return passwords or secrets in responses.
- Export `app` separately from `server.js` so Supertest can test it without starting a listener.

### 4.3 Frontend (React)
- Functional components and hooks only.
- Suggested structure:
  ```
  frontend/
  ├── src/
  │   ├── components/    # reusable UI components
  │   ├── pages/         # route-level pages
  │   ├── services/      # API calls (axios instance using env base URL)
  │   ├── hooks/
  │   ├── context/       # global state if needed
  │   ├── utils/
  │   └── App.jsx
  ├── .env
  └── .env.example
  ```
- All API calls go through a single service layer using async/await with `try/catch`.
- Validate forms on the client side (e.g. `react-hook-form` + `yup`/`zod`) and show clear error messages. Client-side validation never replaces backend validation.
- Show loading and error states for every async operation.

---

## 5. Common Commands

```bash
# Backend
cd backend
npm install
npm run dev      # start dev server (nodemon)
npm test         # run all backend tests

# Frontend
cd frontend
npm install
npm start        # or `npm run dev` for Vite
npm test         # run all frontend tests
```

MongoDB must be running locally before starting the backend or running backend tests.

---

## 6. Checklist Before Finishing Any Phase

- [ ] Plan was approved by the user before coding
- [ ] Code follows async/await and validation standards
- [ ] New env variables added to both `.env` and `.env.example`
- [ ] Test cases written for every new feature
- [ ] Full backend and frontend test suites run and **all pass**
- [ ] Phase summary given to the user
- [ ] Commit made only after the user asks
