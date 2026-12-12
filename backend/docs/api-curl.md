# API test requests (curl, importable into Postman)

## Postman setup

1. Create an environment with:
   - `baseUrl` = `http://localhost:5000/api`
   - `accessToken` = _(empty — filled by the login script below)_
2. Import each curl: **Import → Raw text → paste the curl**.
3. On the **Login** and **Refresh** requests, add this under **Scripts → Post-response** so the
   access token is saved automatically:
   ```js
   const body = pm.response.json();
   if (body.success && body.data && body.data.accessToken) {
     pm.environment.set('accessToken', body.data.accessToken);
   }
   ```
4. The refresh token is an **httpOnly cookie** (`refreshToken`, path `/api/auth`). Postman stores
   and sends it automatically for `localhost`; you can see it under **Cookies** (below the Send button).
5. The access token lives **5 minutes**. When a request returns `401 Access token expired`,
   send **Refresh**, then retry.

Seeded admin: email `SEED_ADMIN_EMAIL`, password `SEED_ADMIN_PASSWORD` from `backend/.env`
(run `npm run seed` first).

> Terminal use: these are bash-style commands. In PowerShell call `curl.exe` (not `curl`), and
> replace `{{baseUrl}}` / `{{accessToken}}` with real values. To keep the cookie between calls in a
> terminal, add `-c cookies.txt -b cookies.txt`.

---

## Health

```bash
curl --location '{{baseUrl}}/health'
```

## Auth

### Register (always creates a MEMBER)

```bash
curl --location '{{baseUrl}}/auth/register' \
--header 'Content-Type: application/json' \
--data-raw '{
  "name": "John Doe",
  "email": "john@example.com",
  "password": "secret123"
}'
```

Rules: `name` 2–50 chars · `email` valid · `password` 8–64 chars with at least one letter and one
number · any other field (e.g. `role`) → 400.

### Login (returns access token, sets refresh cookie)

```bash
curl --location '{{baseUrl}}/auth/login' \
--header 'Content-Type: application/json' \
--data-raw '{
  "email": "john@example.com",
  "password": "secret123"
}'
```

### Login as seeded admin

```bash
curl --location '{{baseUrl}}/auth/login' \
--header 'Content-Type: application/json' \
--data-raw '{
  "email": "admin@example.com",
  "password": "<SEED_ADMIN_PASSWORD from backend/.env>"
}'
```

### Current user

```bash
curl --location '{{baseUrl}}/auth/me' \
--header 'Authorization: Bearer {{accessToken}}'
```

### Refresh (uses the refreshToken cookie, rotates it)

```bash
curl --location --request POST '{{baseUrl}}/auth/refresh'
```

### Logout (this device only)

```bash
curl --location --request POST '{{baseUrl}}/auth/logout' \
--header 'Authorization: Bearer {{accessToken}}'
```

### Logout from all devices

```bash
curl --location --request POST '{{baseUrl}}/auth/logout-all' \
--header 'Authorization: Bearer {{accessToken}}'
```

## Users

### List users (ADMIN, MANAGER)

```bash
curl --location '{{baseUrl}}/users?search=john&role=MEMBER&page=1&limit=20' \
--header 'Authorization: Bearer {{accessToken}}'
```

Query: `search` (name/email, optional) · `role` ADMIN|MANAGER|MEMBER (optional) · `page` ≥1 ·
`limit` 1–100.

### Change a user's role (ADMIN only)

```bash
curl --location --request PATCH '{{baseUrl}}/users/<userId>/role' \
--header 'Content-Type: application/json' \
--header 'Authorization: Bearer {{accessToken}}' \
--data-raw '{
  "role": "MANAGER"
}'
```

The user is logged out everywhere and must log in again. Changing your own role → 400.

---

## Error cases worth trying

| Request                                      | Expected                                     |
| -------------------------------------------- | -------------------------------------------- |
| Register the same email again                | 409 `Email is already registered`            |
| Register with `"role": "ADMIN"` in body      | 400 (unknown field)                          |
| Login with wrong password                    | 401 `Invalid email or password`              |
| `/auth/me` without the Authorization header  | 401 `Access token is missing`                |
| `/auth/me` after logout with the old token   | 401 `Session has ended, please log in again` |
| `/users` as a MEMBER                         | 403                                          |
| `PATCH /users/123/role`                      | 400 (invalid id)                             |
| Refresh twice using the **old** cookie value | 401, and that session is revoked             |
