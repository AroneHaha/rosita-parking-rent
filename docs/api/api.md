# Rosita Parking API

Reference for the Laravel backend in `backend/`. Start here: this page covers the conventions every endpoint shares, then indexes every route and links to the per-module docs.

**Every module's API must be documented.** When you add, change or remove an endpoint, update its module doc in `docs/api/` in the same PR: the route, who can call it, the request fields, the response, and the errors it can return. A module is not done until its API doc is. If a module has no doc yet, create one using the [per-module template](#per-module-doc-template) below and add it to the table.

The source of truth is always the code. Routes live in `backend/routes/api.php`, request rules in `backend/app/Http/Requests/`, and response shapes in the controllers, API Resources and services. When you change one of those, update the matching doc. If the doc and the code disagree, the code wins and the doc gets fixed.

> **Status:** the API is not set up yet (no `routes/api.php`, no auth package). Sections marked _TBD_ are filled in as each part is built.

## Contents

- [Architecture: how a request reaches Laravel](#architecture-how-a-request-reaches-laravel)
- [Base URL and versioning](#base-url-and-versioning)
- [Authentication](#authentication)
- [Request conventions](#request-conventions)
- [Response envelope](#response-envelope)
- [Error responses](#error-responses)
- [Pagination](#pagination)
- [Rate limits](#rate-limits)
- [Shared enums](#shared-enums)
- [Endpoint index](#endpoint-index)
- [Known quirks](#known-quirks)
- [Per-module doc template](#per-module-doc-template)

**Per-module docs:**

| Doc | Covers | Status |
|-----|--------|--------|
| _e.g._ `auth.md` | _Login, logout, current user, registration, password reset_ | _Not started / In progress / Done_ |

Add one row per module as it is built. Status is **Done** only when every endpoint of the module is documented and matches the code.

## Architecture: how a request reaches Laravel

_TBD._ Describe the path a request takes from the browser to Laravel, e.g. whether the browser calls Laravel directly or goes through Next.js route handlers (`frontend/app/api/**/route.ts`), and where the auth token is stored (httpOnly cookie vs. client storage). Include a small diagram:

```
Browser ──► <Next.js handler?> ──► Laravel /api/...
```

## Base URL and versioning

| Environment | Base URL |
|-------------|----------|
| Local | _TBD (e.g. `http://localhost:8000/api`)_ |
| Deployed | _TBD_ |

_TBD:_ state whether routes are versioned (e.g. `/api/v1`) and where the prefix is set (`backend/bootstrap/app.php`). List any routes outside the prefix, such as `GET /up` (Laravel health check, already enabled).

## Authentication

_TBD._ Document:
- The auth method (e.g. Laravel Sanctum tokens or cookie sessions) and how to send credentials on each request.
- When a token/session stops working (logout, password reset, expiry, account disabled) and what status the client gets.

### Roles

| Role | Route prefixes / access |
|------|-------------------------|
| _e.g._ `ADMIN` | _e.g. `/admin/*`_ |
| _e.g._ `DRIVER` | _e.g. `/driver/*`_ |

State what a wrong role gets (e.g. `403` with the standard error body).

## Request conventions

Fill in as they are decided. Typical items:
- Always send `Accept: application/json` so validation and auth failures come back as JSON, not a redirect.
- `Content-Type: application/json` for JSON bodies, `multipart/form-data` for file uploads. PHP doesn't parse multipart on `PUT`/`PATCH`: send `POST` with `_method=PUT`.
- ID format (auto-increment integers or UUIDs).
- Timestamp format (ISO-8601) and timezone. The app timezone is currently `UTC` (`backend/config/app.php`); say if it changes to `Asia/Manila` and where day boundaries ("today") are computed.
- Money format (e.g. pesos as decimals `50.00`).
- Shared validation rules (phone number format, password strength, plate number format) and the rule class that enforces each.

## Response envelope

_TBD._ Show the one JSON shape every endpoint returns, e.g.:

```json
{
  "success": true,
  "data": {},
  "message": "Human-readable summary",
  "errors": null
}
```

| Field | Meaning |
|-------|---------|
| `success` | |
| `data` | |
| `message` | |
| `errors` | |

Name the class/trait that builds it. Per-module docs then describe only the contents of `data`, unless an endpoint breaks the envelope.

## Error responses

All errors use the same shape (see CLAUDE.md, "Handle exceptions properly"), mapped centrally in `withExceptions` in `backend/bootstrap/app.php`. Show an example error body here once it exists, and list any endpoint that deliberately returns a different body.

### Status codes used across the API

| Code | Meaning in this codebase |
|------|--------------------------|
| 200 | Success |
| 201 | Created |
| 401 | Not logged in, or token/session ended |
| 403 | Logged in but not allowed (wrong role, not the owner, account disabled) |
| 404 | Record not found |
| 409 | State conflict (e.g. slot already booked) |
| 422 | Validation failed, or a business rule refused the input |
| 429 | Rate limited |
| 500 | Unexpected server error |

Edit this table to match what the code actually returns.

## Pagination

_TBD._ Show the pagination format list endpoints use (e.g. Laravel's paginator, rows at `data.data`), the query parameters (`?page=N&per_page=M`), and the `per_page` limit. Use one format for every list endpoint.

## Rate limits

_TBD._ List each limiter, where it is defined, what it applies to, and its limit:

| Limiter | Applies to | Limit |
|---------|-----------|-------|
| _e.g._ `login` | `POST /auth/login` | _e.g. 5 per minute per IP + email_ |

## Shared enums

_TBD._ List every status/type value the API sends or accepts, so the frontend and backend use the same strings:

| Enum | Values | Used by |
|------|--------|---------|
| _e.g._ booking status | _e.g. `pending`, `active`, `completed`, `cancelled`_ | _e.g. `booking.md`_ |

## Endpoint index

Every route, grouped by module. Keep it in step with `php artisan route:list --path=api`.

| Method | Path | Auth / role | Purpose | Doc |
|--------|------|-------------|---------|-----|
| _e.g._ `POST` | `/auth/login` | Public | Log in | `auth.md` |

## Known quirks

Anything surprising that a client developer must know: inconsistent responses, legacy behaviour, workarounds. Add an entry instead of leaving it as tribal knowledge.

## Per-module doc template

Copy this into `docs/api/<module>.md` for each module:

````markdown
# <Module> API

What this module does, in one or two sentences, and which roles use it.

## <METHOD> <path>

<What it does, in one line.>

- **Auth:** Public / any logged-in user / <role>
- **Rate limit:** <limiter name, or none>

**Request**

| Field | Type | Required | Rules |
|-------|------|----------|-------|
| `plate_number` | string | yes | max 10, format `ABC 1234` |

**Response `200`** (contents of `data`)

```json
{ }
```

**Errors**

| Code | When |
|------|------|
| 422 | Invalid input |
| 409 | <conflict case> |

**Notes:** side effects (emails sent, records changed, cache cleared), and anything the frontend must handle.
````
