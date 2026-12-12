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

## Projects

ADMIN can see and manage every project. MANAGER and MEMBER only see projects they are a member of.

### Create project (ADMIN)

```bash
curl --location '{{baseUrl}}/projects' \
--header 'Content-Type: application/json' \
--header 'Authorization: Bearer {{accessToken}}' \
--data-raw '{
  "name": "E-Commerce Platform",
  "key": "ECOM",
  "description": "Online shop rebuild",
  "status": "ACTIVE"
}'
```

Rules: `name` 3–100 chars · `key` 2–10 letters, stored uppercase, unique · `description` max 2000
(optional) · `status` ACTIVE | ON_HOLD | COMPLETED | PENDING (optional, default PENDING). The creator
becomes the first member.

### List projects

```bash
curl --location '{{baseUrl}}/projects?search=ecom&status=ACTIVE&page=1&limit=20' \
--header 'Authorization: Bearer {{accessToken}}'
```

Query: `search` (name or key, optional) · `status` (optional) · `page` ≥1 · `limit` 1–100.

### Project details (with members)

```bash
curl --location '{{baseUrl}}/projects/<projectId>' \
--header 'Authorization: Bearer {{accessToken}}'
```

### Update project (ADMIN)

```bash
curl --location --request PATCH '{{baseUrl}}/projects/<projectId>' \
--header 'Content-Type: application/json' \
--header 'Authorization: Bearer {{accessToken}}' \
--data-raw '{
  "name": "E-Commerce Platform v2",
  "description": "Updated description",
  "status": "ON_HOLD"
}'
```

Send at least one of `name`, `description`, `status`. The `key` cannot be changed.

### Add member (ADMIN)

```bash
curl --location '{{baseUrl}}/projects/<projectId>/members' \
--header 'Content-Type: application/json' \
--header 'Authorization: Bearer {{accessToken}}' \
--data-raw '{
  "userId": "<userId>"
}'
```

### Remove member (ADMIN)

```bash
curl --location --request DELETE '{{baseUrl}}/projects/<projectId>/members/<userId>' \
--header 'Authorization: Bearer {{accessToken}}'
```

Refused with 409 while the user still has issues assigned in this project.

## Issues

Any project member can create and view issues. ADMIN/MANAGER can edit any issue in their projects.
MEMBER can edit (all fields except the assignee) and move only issues assigned to them. Only ADMIN
can delete.

### Create issue

```bash
curl --location '{{baseUrl}}/projects/<projectId>/issues' \
--header 'Content-Type: application/json' \
--header 'Authorization: Bearer {{accessToken}}' \
--data-raw '{
  "title": "Fix login issue",
  "description": "Login fails with valid credentials",
  "type": "BUG",
  "priority": "HIGH",
  "status": "TODO",
  "assigneeId": "<userId>",
  "dueDate": "2026-12-31"
}'
```

Rules: `title` 3–200 (required) · `type` TASK | BUG | STORY (required) · `description` max 5000 ·
`priority` LOW | MEDIUM | HIGH | CRITICAL (default MEDIUM) · `status` TODO | IN_PROGRESS |
IN_REVIEW | DONE (default TODO) · `assigneeId` must be a project member, MEMBER may only use their own
id · `dueDate` ISO date, today or later. The logged-in user becomes the reporter; the key
(`ECOM-101`, ...) is generated.

### List issues (search, filters, sorting, page-based pagination)

```bash
curl --location '{{baseUrl}}/projects/<projectId>/issues?search=login&status=TODO&priority=HIGH&type=BUG&assignee=<userId>&sortBy=priority&order=desc&page=1&limit=20' \
--header 'Authorization: Bearer {{accessToken}}'
```

All query params are optional:

- `search` — matches issue key (`ECOM-101`), title or description, case-insensitive
- `status` TODO | IN_PROGRESS | IN_REVIEW | DONE · `priority` LOW | MEDIUM | HIGH | CRITICAL ·
  `type` TASK | BUG | STORY
- `assignee` — a user id, or `unassigned`
- `sortBy` createdAt (default) | updatedAt | dueDate | priority · `order` desc (default) | asc.
  Priority sorts by rank (Low → Critical); issues without a due date always come last.
- `page` ≥1 (default 1) · `limit` 1–100 (default 20)

Response: `{ success, data: [...], page, limit, total, totalPages }`

### Board — first page of every column

```bash
curl --location '{{baseUrl}}/projects/<projectId>/board?limit=20' \
--header 'Authorization: Bearer {{accessToken}}'
```

Response:
`{ data: { columns: [ { status, total, data: [...], hasMore, nextCursor }, ... ] } }` with the
columns in order TODO, IN_PROGRESS, IN_REVIEW, DONE. Cards are newest first.

### Board — next page of one column (infinite scroll)

```bash
curl --location '{{baseUrl}}/projects/<projectId>/board?status=TODO&cursor=<nextCursor>&limit=20' \
--header 'Authorization: Bearer {{accessToken}}'
```

Pass the column's `nextCursor` from the previous response. Stop when `hasMore` is false. The board
accepts the same `search`, `priority`, `type` and `assignee` filters as the list. `limit` 1–50
(default 20). `cursor` requires `status`.

### Issue details

```bash
curl --location '{{baseUrl}}/issues/<issueId>' \
--header 'Authorization: Bearer {{accessToken}}'
```

### Update issue (any of: title, description, type, priority, status, assigneeId, dueDate)

```bash
curl --location --request PATCH '{{baseUrl}}/issues/<issueId>' \
--header 'Content-Type: application/json' \
--header 'Authorization: Bearer {{accessToken}}' \
--data-raw '{
  "priority": "CRITICAL",
  "assigneeId": "<userId>",
  "dueDate": null
}'
```

`assigneeId: null` unassigns · `dueDate: null` clears the due date.

### Change status (drag and drop)

```bash
curl --location --request PATCH '{{baseUrl}}/issues/<issueId>/status' \
--header 'Content-Type: application/json' \
--header 'Authorization: Bearer {{accessToken}}' \
--data-raw '{
  "status": "IN_PROGRESS"
}'
```

### Delete issue (ADMIN)

```bash
curl --location --request DELETE '{{baseUrl}}/issues/<issueId>' \
--header 'Authorization: Bearer {{accessToken}}'
```

### Issue activity / history

```bash
curl --location '{{baseUrl}}/issues/<issueId>/activity?page=1&limit=20' \
--header 'Authorization: Bearer {{accessToken}}'
```

Newest first. Each row has `action`, `from`, `to`, `actor` and a ready-made `message`, e.g.
`"Sarah changed ECOM-101 status from TO DO to IN PROGRESS"`.

## Comments

Any project member can add and read comments. Only the author can edit, and only within 20 minutes
of posting (`COMMENT_EDIT_WINDOW_MINUTES`). The author can delete their own comment at any time;
ADMIN can delete any comment.

### Add comment

```bash
curl --location '{{baseUrl}}/issues/<issueId>/comments' \
--header 'Content-Type: application/json' \
--header 'Authorization: Bearer {{accessToken}}' \
--data-raw '{
  "content": "I have identified the root cause."
}'
```

`content` 1–2000 characters (trimmed). Adds a "added a comment" entry to the issue activity.

### List comments (oldest first)

```bash
curl --location '{{baseUrl}}/issues/<issueId>/comments?page=1&limit=20' \
--header 'Authorization: Bearer {{accessToken}}'
```

Each comment has `content`, `author` (name, email, role), `createdAt`, `updatedAt` and `editedAt`
(null if never edited).

### Edit own comment (within 20 minutes)

```bash
curl --location --request PATCH '{{baseUrl}}/comments/<commentId>' \
--header 'Content-Type: application/json' \
--header 'Authorization: Bearer {{accessToken}}' \
--data-raw '{
  "content": "Root cause found: expired token."
}'
```

### Delete comment (author or ADMIN)

```bash
curl --location --request DELETE '{{baseUrl}}/comments/<commentId>' \
--header 'Authorization: Bearer {{accessToken}}'
```

## Dashboard

### Stats

```bash
curl --location '{{baseUrl}}/dashboard/stats' \
--header 'Authorization: Bearer {{accessToken}}'
```

Example response `data`:

```json
{
  "totalProjects": 3,
  "activeProjects": 2,
  "totalIssues": 9,
  "openIssues": 6,
  "completedIssues": 3,
  "overdueIssues": 3,
  "byStatus": { "TODO": 3, "IN_PROGRESS": 2, "IN_REVIEW": 1, "DONE": 3 },
  "openByPriority": { "LOW": 1, "MEDIUM": 4, "HIGH": 0, "CRITICAL": 1 },
  "dueToday": {
    "total": 1,
    "issues": [
      {
        "_id": "...",
        "key": "ALP-110",
        "title": "Fix checkout",
        "type": "BUG",
        "status": "IN_PROGRESS",
        "priority": "CRITICAL",
        "dueDate": "2026-12-12T00:00:00.000Z",
        "assignee": { "_id": "...", "name": "John", "email": "john@example.com" },
        "project": { "_id": "...", "name": "Alpha", "key": "ALP" }
      }
    ]
  }
}
```

ADMIN gets numbers for every project; MANAGER and MEMBER only for projects they belong to.

- Open = not DONE · Completed = DONE
- Overdue = not DONE and due date before today (due today is not overdue)
- `openByPriority` = open (not DONE) issues per priority; every priority is listed, even with 0
- `dueToday` = open issues due today (UTC): `total` count plus up to 10 issues, highest priority
  first

Takes no query parameters.

---

## Error cases worth trying

| Request                                                      | Expected                                                       |
| ------------------------------------------------------------ | -------------------------------------------------------------- |
| Register the same email again                                | 409 `Email is already registered`                              |
| Register with `"role": "ADMIN"` in body                      | 400 (unknown field)                                            |
| Login with wrong password                                    | 401 `Invalid email or password`                                |
| `/auth/me` without the Authorization header                  | 401 `Access token is missing`                                  |
| `/auth/me` after logout with the old token                   | 401 `Session has ended, please log in again`                   |
| `/users` as a MEMBER                                         | 403                                                            |
| `PATCH /users/123/role`                                      | 400 (invalid id)                                               |
| Refresh twice using the **old** cookie value                 | 401, and that session is revoked                               |
| Create a project with an existing key (any case)             | 409 `Project key "ECOM" already exists`                        |
| Create a project as MANAGER or MEMBER                        | 403                                                            |
| `PATCH /projects/<id>` with `"key"` in body                  | 400 `Project key cannot be changed`                            |
| Project details for a project you are not in                 | 403 `You are not a member of this project`                     |
| `GET /projects/<unknown id>`                                 | 404 `Project not found`                                        |
| Add a user who is already a member                           | 409                                                            |
| Remove a user who is not a member                            | 404                                                            |
| Remove a member who still has assigned issues                | 409                                                            |
| Create an issue with an assignee who is not a project member | 400 `Assignee must be a member of this project`                |
| MEMBER creates an issue assigned to someone else             | 403                                                            |
| MEMBER updates an issue not assigned to them                 | 403                                                            |
| MEMBER changes the assignee                                  | 403 `Members cannot change the assignee`                       |
| `PATCH /issues/<id>/status` with `"status": "BLOCKED"`       | 400                                                            |
| `dueDate` in the past                                        | 400 `dueDate cannot be in the past`                            |
| Delete an issue as MANAGER                                   | 403                                                            |
| `GET /issues/<unknown id>`                                   | 404 `Issue not found`                                          |
| List with `sortBy=title` or `assignee=bob`                   | 400                                                            |
| Board with `cursor` but no `status`                          | 400 `status is required when cursor is used`                   |
| Board with a made-up cursor                                  | 400 `Invalid cursor`                                           |
| List or board of a project you are not in                    | 403                                                            |
| Add a comment with blank `content`                           | 400 `content cannot be empty`                                  |
| Edit someone else's comment (ADMIN included)                 | 403 `You can only edit your own comments`                      |
| Edit your comment more than 20 minutes after posting         | 403 `Comments can only be edited within 20 minutes of posting` |
| MEMBER or MANAGER deletes someone else's comment             | 403 `You can only delete your own comments`                    |
| `PATCH /comments/<unknown id>`                               | 404 `Comment not found`                                        |
| `GET /dashboard/stats?projectId=x`                           | 400 (no query parameters allowed)                              |
