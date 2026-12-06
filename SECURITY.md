# Security Policy

## Reporting a vulnerability

Please **do not open a public issue** for security problems. Report them privately through
GitHub: **Security → Report a vulnerability** on this repository. You will get a reply within a
few days, and a fix will be released as soon as possible.

## How TaskFlow protects users

| Area           | Measure                                                                                      |
| -------------- | -------------------------------------------------------------------------------------------- |
| Passwords      | bcrypt (cost 12); constant-time login for unknown emails                                     |
| Access tokens  | HS256 JWT, 15 minutes, kept in memory by the client (never in localStorage)                  |
| Refresh tokens | Random 384-bit, httpOnly + Secure + SameSite=Strict cookie scoped to `/api/v1/auth`          |
| Token storage  | Only SHA-256 hashes are stored; expired tokens are purged daily                              |
| Session theft  | Rotation on every refresh; replaying a used token revokes the whole session family           |
| Authorization  | Central role checks; non-members get 404 so ids cannot be enumerated                         |
| Input          | Every request validated with Zod; 100 kb JSON body limit                                     |
| Abuse          | Rate limiting (strict on credential endpoints)                                               |
| Headers        | Helmet defaults (CSP, HSTS, nosniff, frame protection); CSP relaxed only for `/api/docs`     |
| Errors         | No stack traces or internal messages in production responses; request ids for correlation    |
| Secrets        | Validated at boot, never logged (`authorization`, `cookie` and password fields are redacted) |
| Supply chain   | Locked dependencies (`npm ci`), Dependabot updates, CodeQL `security-extended` scanning      |
