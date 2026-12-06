# TaskFlow

A full-stack project management platform (a small Jira/Linear) built as a **TypeScript monorepo**:
an Express 5 + Prisma + PostgreSQL REST API and a React 19 + Vite + TanStack Query client, sharing
one set of validation schemas and types.

**Live demo:** https://taskflow-bice-five.vercel.app · **API docs:** https://taskflow-bice-five.vercel.app/api/docs

![Node](https://img.shields.io/badge/node-%3E%3D20-339933?logo=node.js&logoColor=white)
![TypeScript](https://img.shields.io/badge/TypeScript-strict-3178C6?logo=typescript&logoColor=white)
![React](https://img.shields.io/badge/React-19-61DAFB?logo=react&logoColor=black)
![PostgreSQL](https://img.shields.io/badge/PostgreSQL-16-4169E1?logo=postgresql&logoColor=white)

## Features

- **Auth**: register and login, short-lived JWT access tokens, httpOnly **rotating refresh tokens with reuse detection**
- **Workspaces** with role-based access (Owner / Admin / Member), invites and member management
- **Projects** with keyed task identifiers (`WEB-42`)
- **Kanban board** with drag & drop, optimistic updates and fractional ordering
- **Task details**: inline editing, assignees, priorities, due dates and comments
- **Server-side filtering** (search, priority, assignee) stored in the URL so views can be shared
- Docker images, docker-compose, and a GitHub Actions pipeline

## Tech stack

| Layer    | Tools                                                                                     |
| -------- | ----------------------------------------------------------------------------------------- |
| API      | Node 22, Express 5, Prisma 6, PostgreSQL 16, Zod 4, JWT, bcrypt, Pino, Helmet, rate limit |
| Web      | React 19, Vite 6, TanStack Query 5, React Router 7, Zustand, React Hook Form, Tailwind 4  |
| Shared   | `@taskflow/shared`: Zod schemas, enums and DTO types used by both sides                   |
| Quality  | Vitest, Supertest, Testing Library, ESLint 9, Prettier, Husky, lint-staged, commitlint    |
| Delivery | Multi-stage Dockerfiles, nginx, docker-compose, GitHub Actions, Dependabot                |

## Repository layout

```
taskflow/
├── apps/
│   ├── api/                  # REST API
│   │   ├── prisma/           # schema, migrations, seed
│   │   ├── src/
│   │   │   ├── config/       # validated environment
│   │   │   ├── core/         # AppError, response + validation helpers
│   │   │   ├── middlewares/  # auth, errors, logging, rate limiting
│   │   │   ├── modules/      # feature modules (see below)
│   │   │   ├── container.ts  # composition root (dependency injection)
│   │   │   ├── routes.ts     # /api/v1 router assembly
│   │   │   ├── app.ts        # side-effect-free Express factory
│   │   │   └── server.ts     # process lifecycle + graceful shutdown
│   │   └── tests/            # unit + HTTP pipeline tests
│   └── web/                  # React client
│       └── src/
│           ├── app/          # providers, router, error boundary
│           ├── components/   # ui kit + layout
│           ├── features/     # auth, workspaces, projects, tasks
│           ├── lib/          # api client, query client, query keys
│           └── stores/       # zustand (auth session)
└── packages/
    └── shared/               # contracts shared by API and web
```

Read [docs/ARCHITECTURE.md](docs/ARCHITECTURE.md) for the design decisions.

## Getting started

### Prerequisites

- Node.js 20.11+ (22 recommended, see `.nvmrc`)
- Docker (for PostgreSQL)

### Option A: run everything in Docker

```bash
docker compose up --build
```

Open http://localhost:8080. Migrations run automatically when the API starts.

### Option B: deploy to Vercel

One Vercel project serves the React app and runs the API as a serverless function on the same domain.
See [docs/DEPLOYMENT.md](docs/DEPLOYMENT.md).

### Option C: local development with hot reload

```bash
# 1. Install dependencies
npm install

# 2. Start PostgreSQL
docker compose up -d db

# 3. Configure the API
cp apps/api/.env.example apps/api/.env

# 4. Create the schema and demo data
npm run db:migrate
npm run db:seed

# 5. Run shared, API and web together
npm run dev
```

- Web: http://localhost:5173
- API: http://localhost:4000 (health check at `/health`)
- Demo login: `demo@taskflow.dev` / `Password123`

## Scripts

| Command              | Description                              |
| -------------------- | ---------------------------------------- |
| `npm run dev`        | Shared (watch) + API (tsx watch) + Vite  |
| `npm run build`      | Production build of all packages         |
| `npm test`           | Run every test suite                     |
| `npm run typecheck`  | Strict type checking across the monorepo |
| `npm run lint`       | ESLint                                   |
| `npm run format`     | Prettier                                 |
| `npm run db:migrate` | Create/apply migrations in development   |
| `npm run db:seed`    | Seed the demo workspace                  |

## API overview

All endpoints are under `/api/v1`. Interactive documentation (OpenAPI 3.1, generated from the shared Zod schemas) is served at `/api/docs`, and the raw spec at `/api/openapi.json`.

Responses use one envelope:

```jsonc
// success
{ "success": true, "data": { ... }, "meta": { "page": 1, "limit": 20, "total": 42, "totalPages": 3 } }
// error
{ "success": false, "error": { "code": "VALIDATION_ERROR", "message": "...", "details": { "email": ["Invalid email address"] }, "requestId": "..." } }
```

| Method | Path                                                                     | Auth role         |
| ------ | ------------------------------------------------------------------------ | ----------------- |
| POST   | `/auth/register`, `/auth/login`                                          | public            |
| POST   | `/auth/refresh`, `/auth/logout`                                          | refresh cookie    |
| GET    | `/auth/me`                                                               | any user          |
| GET    | `/workspaces`                                                            | any user          |
| POST   | `/workspaces`                                                            | any user          |
| GET    | `/workspaces/:id`                                                        | member            |
| PATCH  | `/workspaces/:id`                                                        | admin             |
| DELETE | `/workspaces/:id`                                                        | owner             |
| GET    | `/workspaces/:id/members`                                                | member            |
| POST   | `/workspaces/:id/members`                                                | admin             |
| PATCH  | `/workspaces/:id/members/:userId`                                        | owner             |
| DELETE | `/workspaces/:id/members/:userId`                                        | admin or self     |
| GET    | `/workspaces/:id/projects`                                               | member            |
| POST   | `/workspaces/:id/projects`                                               | admin             |
| GET    | `/projects/:id`                                                          | member            |
| PATCH  | `/projects/:id`, DELETE `/projects/:id`                                  | admin             |
| GET    | `/projects/:id/tasks?status=&priority=&assigneeId=&search=&page=&limit=` | member            |
| POST   | `/projects/:id/tasks`                                                    | member            |
| GET    | `/tasks/:id`, PATCH `/tasks/:id`                                         | member            |
| PATCH  | `/tasks/:id/move`                                                        | member            |
| DELETE | `/tasks/:id`                                                             | reporter or admin |
| GET    | `/tasks/:id/comments`, POST `/tasks/:id/comments`                        | member            |
| DELETE | `/comments/:id`                                                          | author or admin   |

## Testing

```bash
npm test
```

- **API unit tests** cover services against typed in-memory fakes (no database needed), including refresh-token rotation and reuse detection, role checks and task rules.
- **API HTTP tests** use Supertest against the real middleware pipeline: envelopes, validation errors, malformed JSON, 404s, async errors and security headers.
- **API integration tests** (`npm run test:integration -w @taskflow/api`) run full HTTP flows against a real PostgreSQL database: refresh-token reuse detection, role enforcement, concurrent task numbering, cascades. CI runs them against a Postgres service.
- **Web tests** use Vitest and Testing Library for UI components, route guards, error mapping and board ordering math.

## Conventions

- [Conventional Commits](https://www.conventionalcommits.org/) are enforced by commitlint (`feat(api): ...`, `fix(web): ...`).
- Pre-commit hooks run ESLint and Prettier on staged files.
- Every schema change ships with a Prisma migration.

## License

MIT
