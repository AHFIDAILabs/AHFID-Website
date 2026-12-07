# ADR 0003: Authentication and authorisation

Status: accepted · Date: 2026-12-01

## Decision
- Login returns a signed JWT (7 days) and also sets an httpOnly cookie. Clients may use either. Passwords: bcrypt cost 12.
- On every authenticated request the account is re-read, so deactivation and role changes take effect immediately.
- Roles: `admin` (publish, delete, users) and `editor` (create, edit, move to review). Publishing is refused for editors on every
  route that can set status, not only the status endpoint.
- Login is rate limited, takes equal time for unknown and known emails, and returns one generic error.
- Unknown request fields are stripped (Zod); query filters accept strings only, which blocks operator injection.
- Security events are logged as structured JSON lines (`Services/audit.ts`).

## Consequences
- One extra database read per authenticated request. Acceptable at this scale.
- Cross-site cookie auth is exposed to CSRF in principle. Requests that change data use JSON bodies or non-simple methods,
  which trigger a CORS preflight, and the origin allow-list rejects other sites.
- The admin keeps the token in memory and sessionStorage (XSS tradeoff, documented in `admin/README.md`).
- Audit logs live only as long as the host retains logs. Not tamper-resistant.
