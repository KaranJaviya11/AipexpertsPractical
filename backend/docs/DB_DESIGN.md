# Database design

MongoDB (local), accessed through Mongoose. Schemas live in `backend/src/models/`. MongoDB has no
migrations; the Mongoose schemas are the schema definition and indexes are created from them when
the app starts.

## Collections and relationships

```mermaid
erDiagram
    USER ||--o{ SESSION : "has (one per login)"
    USER ||--o{ PROJECT : "creates (createdBy)"
    USER }o--o{ PROJECT : "is member of (members[])"
    PROJECT ||--o{ ISSUE : contains
    USER ||--o{ ISSUE : "reports (reporter)"
    USER |o--o{ ISSUE : "is assigned (assignee)"
    ISSUE ||--o{ COMMENT : has
    USER ||--o{ COMMENT : writes
    ISSUE ||--o{ ACTIVITY : has
    USER ||--o{ ACTIVITY : "performs (actor)"
```

| Collection   | Purpose                                         | Relationships (foreign keys)                                            |
| ------------ | ----------------------------------------------- | ----------------------------------------------------------------------- |
| `users`      | Accounts and global role (ADMIN/MANAGER/MEMBER) | —                                                                       |
| `sessions`   | One document per login (refresh token)          | `user` → users                                                          |
| `projects`   | Projects and their members                      | `createdBy` → users, `members[]` → users (many-to-many)                 |
| `issues`     | Issues/tasks of a project                       | `project` → projects, `reporter` → users, `assignee` → users (nullable) |
| `comments`   | Comments on an issue                            | `issue` → issues, `project` → projects, `author` → users                |
| `activities` | History of important issue changes              | `issue` → issues, `project` → projects, `actor` → users                 |

## Primary and foreign keys

- **Primary key:** every document has MongoDB's `_id` (ObjectId).
- **Foreign keys:** stored as ObjectId references (`ref` in Mongoose) and joined with `populate`.
  MongoDB does not enforce them, so the API enforces them instead:
  - an assignee must exist and be a member of the project (400 otherwise)
  - adding a project member checks that the user exists (404)
  - a member with assigned issues cannot be removed from the project (409)
  - deleting an issue also deletes its comments and activity (no orphans)
- **Project membership** is a many-to-many relation stored as an array of user ids on the project
  (`members[]`). Projects have a handful of members, so an array is simpler than a join collection
  and lets one query answer "projects this user belongs to" (`{ members: userId }`, indexed).
- `comments.project` and `activities.project` repeat the issue's project id on purpose
  (denormalised) so access checks and per-project queries do not need to load the issue first.

## Unique constraints

| Collection | Unique field(s)          | Notes                                                                 |
| ---------- | ------------------------ | --------------------------------------------------------------------- |
| `users`    | `email`                  | Stored lowercase, so `John@x.com` and `john@x.com` are the same email |
| `projects` | `key`                    | Stored uppercase (`ECOM`); immutable after creation. Duplicate → 409  |
| `issues`   | `key`                    | e.g. `ECOM-101`; immutable                                            |
| `issues`   | `(project, issueNumber)` | Compound; no two issues in a project share a number                   |
| `sessions` | `refreshTokenHash`       | SHA-256 of the refresh token                                          |

The API checks for duplicates first to return a clear message; the unique index is the final
guarantee if two requests arrive at the same time (duplicate key errors are returned as 409).

## Indexes

| Collection   | Index                                      | Used by                                                 |
| ------------ | ------------------------------------------ | ------------------------------------------------------- |
| `users`      | `email` (unique)                           | Login, registration                                     |
| `users`      | `role`                                     | User list filtered by role                              |
| `sessions`   | `user`                                     | Logout-all, role change (delete all sessions of a user) |
| `sessions`   | `refreshTokenHash` (unique)                | Refresh                                                 |
| `sessions`   | `previousRefreshTokenHash`                 | Refresh token reuse detection                           |
| `sessions`   | `expiresAt` (TTL, `expireAfterSeconds: 0`) | MongoDB deletes expired sessions automatically          |
| `projects`   | `key` (unique)                             | Duplicate check, issue key generation                   |
| `projects`   | `members`                                  | "Projects I belong to" (list, dashboard, access checks) |
| `projects`   | `status`                                   | Status filter, active project count                     |
| `issues`     | `key` (unique)                             | Search by key, uniqueness                               |
| `issues`     | `(project, issueNumber)` (unique)          | Uniqueness inside a project                             |
| `issues`     | `(project, status, createdAt -1, _id -1)`  | Board columns and cursor pagination                     |
| `issues`     | `(project, createdAt -1, _id -1)`          | Default issue list order                                |
| `issues`     | `(project, assignee)`                      | Assignee filter, "has assigned issues" check            |
| `issues`     | `(project, priority)`, `(project, type)`   | Priority and type filters                               |
| `issues`     | `(status, dueDate)`                        | Dashboard open/overdue/due-today counts                 |
| `comments`   | `(issue, createdAt 1, _id 1)`              | Comments of an issue, oldest first                      |
| `activities` | `(issue, createdAt -1, _id -1)`            | Issue history, newest first                             |
| `activities` | `(project, createdAt -1)`                  | Per-project activity queries                            |

Search (`key`, `title`, `description`) uses a case-insensitive regular expression inside one
project. It also finds partial words (e.g. "logi"); it is not index-backed, which is fine for the
number of issues one project has.

## How issue numbers are generated

1. Each project has an internal counter, `issueCounter`, starting at **100** (hidden from API
   responses).
2. Creating an issue increases it in one atomic operation and reads the new value:
   `findByIdAndUpdate(projectId, { $inc: { issueCounter: 1 } }, { returnDocument: 'after' })`.
3. The issue gets `issueNumber = issueCounter` and `key = "<PROJECT KEY>-<issueNumber>"`, so the
   first issue of `ECOM` is `ECOM-101`, then `ECOM-102`, ...

Because `$inc` is atomic, two issues created at the same moment always get different numbers (tested
with 10 simultaneous requests). Numbers of deleted issues are never reused. Validation and
permission checks run before the counter is touched, so rejected requests do not use up a number.

## How comments are associated with issues

- Each comment stores `issue` (the issue's `_id`), `project`, `author`, `content`, `createdAt`,
  `updatedAt` and `editedAt` (null until edited).
- Comments are a separate collection rather than an array inside the issue, so an issue document
  stays small, comments can be paginated, and edits do not rewrite the whole issue.
- Listing: `{ issue: issueId }` sorted by `createdAt` ascending (oldest first).
- Deleting an issue deletes its comments.
- The author can edit within `COMMENT_EDIT_WINDOW_MINUTES` (20) of `createdAt`. Mongoose makes
  `createdAt` immutable, so the window cannot be reset.

## How activity/history is stored

- One document in `activities` per important change: `issue`, `project`, `actor`, `action`,
  `from`, `to`, `createdAt`.
- Actions recorded: `ISSUE_CREATED`, `ASSIGNEE_CHANGED`, `PRIORITY_CHANGED`, `STATUS_CHANGED`,
  `COMMENT_ADDED`.
- `from`/`to` hold the old and new value: the enum value for status and priority
  (`TODO` → `IN_PROGRESS`), and the user's name at the time for assignee changes (null means
  unassigned).
- Rows are written by the services right after the change is saved, from the actual old and new
  values, so the history always reflects real actions. Sending a field with its current value does
  not create a row.
- The readable sentence is built when history is read, not stored, e.g.
  `"Sarah Lee changed ECOM-101 status from TO DO to IN PROGRESS"`.
- If writing an activity row fails, the change itself still succeeds (HTTP 200) and the failure is
  written to `logs/error.log`.
- Deleting an issue deletes its activity.

## Users and sessions (authentication data)

- `users.password` is a bcrypt hash (cost 10, random salt per password stored inside the hash) and
  is excluded from queries by default (`select: false`) and from every API response.
- `users.tokenVersion` is copied into each access token; increasing it (logout-all, role change)
  invalidates all existing access tokens of that user.
- `sessions` stores only a SHA-256 hash of the refresh token, the user, `expiresAt` (fixed at
  login, 7 days by default) and the previous token hash for reuse detection. Logout deletes the
  session; expired sessions are removed automatically by the TTL index.

## Transactions

The local MongoDB runs as a single server (not a replica set), which does not support
multi-document transactions. Multi-step operations are ordered so the important write happens
first: the issue is saved, then activity is written; an issue is deleted, then its comments and
activity. The atomic counter and unique indexes protect against duplicates. See "Known
limitations" in the README.
