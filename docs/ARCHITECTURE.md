# Architecture

This document explains how TaskFlow is structured and why.

## 1. Monorepo with a shared contract

```
packages/shared  ──►  apps/api   (validates requests with the schemas)
        │
        └──────────►  apps/web   (validates forms with the same schemas, types responses)
```

Request schemas (Zod) and response DTO types live in `@taskflow/shared`. A field that is renamed on
the server becomes a compile error in the client, and both sides enforce the same validation rules
(for example, password strength).

## 2. API: layered, feature-modular design

```
HTTP ─► route ─► controller ─► service ─► repository ─► Prisma ─► PostgreSQL
                     │             │
                  validate()   AccessService (authorization)
```

| Layer          | Responsibility                                                        | Knows about          |
| -------------- | --------------------------------------------------------------------- | -------------------- |
| **Routes**     | Map URL + method to a controller method                               | Express              |
| **Controller** | Parse and validate input, call one service method, shape the response | HTTP, shared schemas |
| **Service**    | Business rules and authorization; HTTP-agnostic                       | Repositories, DTOs   |
| **Repository** | Data access only; the only layer that touches Prisma                  | Prisma               |
| **Mapper**     | Entity → DTO (for example, `passwordHash` never leaves the API)       | Prisma types, DTOs   |

Each feature (`auth`, `workspaces`, `projects`, `tasks`, `comments`) is a folder that contains its own
layers, so a feature can be understood, changed or removed in one place.

### Dependency injection without a framework

`src/container.ts` is the **composition root**: it is the only place that creates concrete classes
and wires them together through constructors. As a result:

- Services never import Prisma, so unit tests pass typed fakes (`tests/helpers/fakes.ts`) and need no database.
- `createApp()` takes the router as a parameter and has no side effects. Supertest can build it with test routes.

### Authorization is centralized

`AccessService.requireRole(userId, workspaceId, minimumRole)` is the single policy check. Projects,
tasks and comments resolve their workspace (task → project → workspace) and then call it.
Non-members get **404 instead of 403**, so the API does not reveal which ids exist.

| Action                                    | Minimum role      |
| ----------------------------------------- | ----------------- |
| Read workspace, projects, tasks           | Member            |
| Create, edit or move tasks; comment       | Member            |
| Manage projects, invite or remove members | Admin             |
| Change roles, delete workspace            | Owner             |
| Delete a task                             | Reporter or Admin |
| Delete a comment                          | Author or Admin   |

### Error handling

- Expected failures throw `AppError` (typed `code` → HTTP status).
- Express 5 forwards rejected promises to the error handler, so controllers have no `try/catch`.
- The error handler maps Prisma errors (`P2002` → 409, `P2025` → 404) and JSON parse errors, and
  logs unexpected errors with the request id. Production responses never leak stack traces or internal messages.

## 3. Authentication design

```
login ──► access token (JWT, 15 min, kept in memory by the client)
      └─► refresh token (random 384-bit, httpOnly + SameSite=strict cookie, path=/api/v1/auth)
             stored server-side ONLY as a SHA-256 hash
```

**Rotation with reuse detection.** Each refresh token works once. `/auth/refresh` revokes the
presented token and issues a new one in the same _family_ (one family per login).
If a token that was already used is presented again, it was most likely stolen, so the **whole family is
revoked** and both the attacker and the victim must log in again. Revocation is an atomic conditional
update (`updateMany where revokedAt is null`), so two concurrent refreshes cannot both succeed.

On the client, a **single-flight** refresh promise makes parallel 401 responses share one refresh call.
Without it, the client itself would trigger reuse detection.

Other hardening: bcrypt cost 12, constant-time login for unknown emails (dummy hash comparison),
strict rate limit on credential endpoints, Helmet headers, a JSON body size limit, environment
validated at boot, and secrets redacted from logs.

## 4. Data model

```
User ─┬─< Membership >─┬─ Workspace ─< Project ─< Task ─< Comment
      │   (role)       │                (key,      (number, status,
      └─< RefreshToken │                 counter)   priority, position)
```

- **Task numbers**: `Project.taskCounter` is incremented inside the task-creation transaction, so
  `WEB-1, WEB-2…` never collide under concurrency (also enforced by `@@unique([projectId, number])`).
- **Board ordering**: `Task.position` is a fractional index. Moving a card sets its position to the midpoint
  of its new neighbours, which is a single-row update rather than renumbering the column.
  The index `(projectId, status, position)` serves the board query directly.

## 5. Web client

```
features/<feature>/
  api.ts         typed HTTP calls (unwraps the response envelope)
  hooks.ts       React Query hooks: cache keys, invalidation, optimistic updates
  components/    feature UI
  pages/         route entry points (lazy-loaded)
```

- **Server state** lives in React Query. **Client state** is small: only the auth session (Zustand)
  and transient UI state. URL state (`?task=`, filters) is used wherever a view should be shareable.
- **Query key factory** (`lib/query-keys.ts`) keeps keys hierarchical, so invalidation targets exactly
  what changed (for example, all task lists of one project across every filter combination).
- **Optimistic board moves**: snapshot → patch every cached list → roll back on error → re-sync when settled.
- **Centralized feedback**: a `MutationCache` shows error and success toasts based on mutation `meta`, so
  components do not repeat toast logic.
- **Accessibility**: native `<dialog>` for modals and the drawer (focus trap and Escape handling come from the browser),
  labelled controls via `Field`, `aria-invalid` and `role="alert"` on errors.
- **Performance**: route-level code splitting, vendor chunks, memoized task cards, `keepPreviousData` on filters.

## 6. Delivery

- Multi-stage Docker builds. The API runtime image contains only production dependencies, runs as a
  non-root user, applies migrations on start and exposes a health check.
- The web image is static files on nginx with an SPA fallback and an `/api` reverse proxy, so the cookie stays same-origin.
- CI runs lint, typecheck, tests and build, then builds both images with layer caching.

## 7. Possible next steps

- Real-time board updates (WebSocket or SSE fan-out per project)
- Email invitations for users who are not registered yet
- Activity log and notifications
- End-to-end tests (Playwright) against the compose stack
- OpenAPI document generated from the shared Zod schemas
