# Deploying to Vercel

TaskFlow deploys as **one Vercel project**:

| Path               | Served by                                                        |
| ------------------ | ---------------------------------------------------------------- |
| `/`, `/w/...`, ... | React app, static files from `apps/web/dist` (SPA fallback)      |
| `/api/*`, `/health`| Express API as a Node.js serverless function (`api/index.js`)    |

Serving both from the same domain matters: the refresh token is an `httpOnly`, `SameSite=Strict`
cookie, which only works when the browser talks to the API on the same site.

## 1. Import the repository

1. Open https://vercel.com/new and import `Alyeldin22/taskflow`.
2. Leave **Root Directory** as `./` (the repo root). The framework preset can stay "Other":
   `vercel.json` already defines the install command, build command and output directory.
3. Don't deploy yet. First add a database (step 2).

## 2. Add a PostgreSQL database

In the Vercel project go to **Storage → Create Database → Neon (Postgres)** and connect it to the
project for all environments. Neon injects:

- `DATABASE_URL`: pooled connection, used by the running API
- `DATABASE_URL_UNPOOLED`: direct connection, used by `prisma migrate deploy` during the build

> Any PostgreSQL provider works. If yours has no unpooled URL, `DATABASE_URL` is used for migrations too.

## 3. Set environment variables

**Settings → Environment Variables** (Production and Preview):

| Name                     | Value                                                             |
| ------------------------ | ----------------------------------------------------------------- |
| `JWT_ACCESS_SECRET`      | a random string of at least 32 characters (see the command below) |
| `COOKIE_SECURE`          | `true`                                                            |
| `CORS_ORIGINS`           | `https://<your-project>.vercel.app`                               |
| `LOG_LEVEL`              | `info`                                                            |

Generate a secret:

```bash
node -e "console.log(require('crypto').randomBytes(48).toString('base64url'))"
```

## 4. Deploy

Click **Deploy** (or push to `main`). The build:

1. builds `@taskflow/shared`
2. generates the Prisma client and compiles the API
3. applies pending migrations (`prisma migrate deploy`)
4. builds the React app

Check that it works:

- `https://<your-project>.vercel.app/health` → `{"status":"ok"}`
- `https://<your-project>.vercel.app/health/ready` → `{"status":"ready"}` (database reachable)

Every pull request gets its own Preview deployment automatically.

### Optional: demo data

Run the seed once against the production database from your machine:

```bash
DATABASE_URL="<unpooled url>" npm run db:seed
```

## Notes and limits

- **Rate limiting** uses in-memory counters, which are per function instance on serverless. For strict
  limits across instances, switch `express-rate-limit` to a shared store (for example Upstash Redis).
- **Cold starts**: the first request after idle time is slower while Prisma connects.
- **Docker** (`docker compose up`) is still the way to run the full stack anywhere else.
