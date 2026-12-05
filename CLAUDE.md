# Standing Rules

These rules apply to all work in this repository and must be followed without being restated.

**Migrations first, new files only as last resort.** When adding new data or an input to an existing module that must be saved in the database, check existing migrations first to see if the necessary changes can be made by modifying existing files. Prioritize this to avoid unnecessary migration files and long-term issues. Only create a new migration file if modifying an existing one is not possible or appropriate.

**Optimize data access and system performance.** When adding, modifying, or fixing a feature or module, use an optimized approach for data saving, fetching, processing, and synchronization. Consider indexing, caching, query efficiency, race conditions and concurrency, transactions, batching, pagination, debouncing, validation, API request efficiency, state synchronization, and other relevant performance, reliability, and scalability factors where applicable. Do not introduce unnecessary optimization or complexity when it provides no meaningful benefit.

In practice:
- **Queries:** No N+1 queries: eager load relations (`with()`, `withCount()`) instead of querying inside loops. Select only the columns needed. Filter, sort, count and aggregate in the database, not in PHP or JavaScript after fetching everything. Use `exists()` instead of fetching rows just to check presence. Process large datasets with `chunk()`/`lazy()`, not `all()`.
- **Indexes:** Add indexes for columns used in `WHERE`, `JOIN`, `ORDER BY` and foreign keys, and composite indexes for common filter combinations. Use unique constraints to enforce uniqueness in the database, not only in code.
- **Pagination:** Every list endpoint that can grow is paginated. Never return a whole table to the frontend.
- **Concurrency:** Wrap multi-step writes in a transaction. When two users can claim the same resource at once (e.g. the same parking slot), use row locking (`lockForUpdate()`) or an atomic conditional update so double-booking is impossible.
- **Caching:** Cache data that is read often and changes rarely (settings, rates, reference lists), and clear or update the cache whenever that data changes. Never cache per-user or permission-dependent data under a shared key.
- **Frontend fetching:** No request waterfalls: run independent requests in parallel. Don't refetch data that is already loaded and still valid. Debounce search and filter inputs. Disable submit buttons while a request is pending to prevent duplicate submissions. Fetch on the server (Server Components) where it fits the existing approach.
- **Rate limiting:** Apply Laravel's `throttle` middleware to API routes, with stricter limits on login, registration, password reset, OTP and booking/payment endpoints, to block brute-force attempts and request floods. Return a clear 429 message the frontend can show.
- **Limits on input size:** Cap `per_page` (e.g. max 100) so a client can't request thousands of rows. Set max lengths on text fields, max sizes and allowed types on file uploads, and max item counts on array/bulk inputs. Never let a single request trigger unbounded work.
- **Heavy work off the request:** Send emails, notifications, report/export generation and other slow tasks to a queue (Laravel jobs) instead of making the user wait. Insert or update many rows in batches, not one query per row.
- **Timeouts:** Set timeouts on calls to external services (payment, SMS, maps) and handle their failure without crashing the request (see Handle exceptions properly).
- **No self-inflicted load:** No polling faster than needed (prefer reasonable intervals, or events where already set up). No automatic retries without a limit and backoff. Make sure effects (`useEffect`) have correct dependencies so they don't fire requests in a loop.
- **Payloads:** Return only the fields the screen needs (API Resources), keep responses small, and never send hidden or sensitive fields just because they are on the model.

Performance never overrides security: no skipping validation, authorization, or per-user scoping to make something faster.

**Preserve existing data-handling approach when modifying.** When modifying an existing module or feature, preserve the current approach for handling data, including how it is fetched and saved. Do not change the existing architecture, structure, API approach, or data-handling strategy unless necessary for the requested change. Strictly modify only what is instructed to maintain the system's integrity and existing structure.

**Fix root causes, not symptoms.** Do not apply superficial or easy fixes. Fully understand the issue and identify its root cause first. Ensure the solution addresses the underlying problem and consider its impact on related features or modules so the fix doesn't cause problems elsewhere.

**Stay strictly within scope.** Do not change existing structure, architecture, or implementation approach unless the instruction explicitly requires it. Follow given instructions strictly and keep changes within the requested scope. Avoid unrelated changes, unrelated refactoring, modifying other features/modules, or introducing new approaches outside the task's scope. Only make additional changes when necessary to properly implement the requested functionality, fix its root cause, or maintain system integrity.

**Do not duplicate existing functionality.** Before creating a new function, hook, service, utility, API endpoint, query, component, or validation rule, search the codebase for an existing implementation that can be reused or extended appropriately.

**Validate error and edge cases.** Do not test only the normal/success path. Consider relevant failure states, loading states, empty states, duplicate actions, concurrent requests, stale data, network interruptions, authentication/authorization, and other edge cases related to the change.

**Do not silently change requirements.** If an implementation detail conflicts with the existing architecture or the requested behavior, do not silently reinterpret the requirement. Explain the conflict and determine the appropriate approach before making a broader change.

**Document important implementation decisions.** For non-obvious fixes, briefly explain what caused the issue, what was changed, why that change addresses the root cause, and any relevant side effects or limitations.

**Verify the diagnosis before implementing the fix.** If a suspected root cause or solution is provided, treat it as a hypothesis unless the code confirms it. Verify the actual behavior and root cause before modifying anything. Do not force the implementation to match an assumed diagnosis.

**Check related flows before finalizing.** After making a change, inspect related functionality that uses the same API, state, component, service, database data, or shared logic. Make sure the fix does not unintentionally affect other user roles, pages, devices, or workflows.

**Protect existing data.** Never run or suggest destructive commands (`migrate:fresh`, `migrate:reset`, `db:wipe`, dropping tables or columns, mass deletes) without asking first and saying what data will be lost. A migration that has already run on a shared or production database must not be edited; add a new migration instead. Prefer soft deletes or archiving for records users may need later.

**Validate and authorize on the backend.** Treat every request from the frontend as untrusted. Validate input on the backend (Laravel Form Requests or the validation approach already in use) even if the frontend also validates. Check that the user is authenticated and allowed to perform the action on that specific record, not just that they are logged in. Use Eloquent or parameter binding, never raw string-built SQL.

**Handle exceptions properly.** Every failure should be caught somewhere it can be handled, logged, and shown to the user clearly, without crashing the app or leaking internals.
- **Never swallow errors:** No empty `catch` blocks and no catching just to ignore. Catch a specific exception only where you can actually handle it (retry, fallback, a meaningful message); otherwise let it reach the central handler.
- **Centralize on the backend:** Map exceptions to responses in one place, `withExceptions` in `backend/bootstrap/app.php`, not with scattered try/catch in every controller. Use custom exception classes for expected business errors (e.g. slot already taken, booking expired).
- **Correct status codes and one error format:** 422 validation, 401 unauthenticated, 403 forbidden, 404 not found, 409 conflict, 429 too many requests, 500 server error. All API errors return the same JSON shape so the frontend can read them the same way.
- **Keep data consistent on failure:** Multi-step writes run inside `DB::transaction()` so a failure rolls everything back. Never leave half-saved records, or a payment recorded without its booking.
- **Log usefully and safely:** Log unexpected errors with context (user id, record id, action), but never passwords, tokens, or full card/personal details. `APP_DEBUG` must be `false` in production so stack traces never reach users.
- **Frontend requests:** `fetch` does not throw on 4xx/5xx; always check `response.ok` (or use the existing API helper that does). Every request handles its loading, error and empty states. Show 422 errors next to the matching fields, keep the user's input when a submit fails, and offer a retry where it makes sense. No unhandled promise rejections.
- **Frontend crashes:** Use Next.js `error.tsx`, `not-found.tsx` and `global-error.tsx` so a rendering error shows a fallback screen instead of a blank page.

**Keep secrets out of code.** API keys, passwords, tokens and connection strings go in `.env`, never in source files, commits, logs or frontend code. Only expose values to the browser that are meant to be public (`NEXT_PUBLIC_*`). When adding a new environment variable, add it to `.env.example` with a placeholder.

**Keep frontend and backend in sync.** When changing an API endpoint's request, response shape, field names, status codes or validation messages, update every frontend caller in the same change. Keep error responses consistent so the frontend can show a clear message instead of failing silently.

**No new dependencies without reason.** Use what the framework and existing packages already provide. Only add a package when it solves something non-trivial, and say which package was added and why.

**Follow existing conventions.** Match the naming, folder structure, formatting and patterns already used in the surrounding code (Laravel conventions in `backend/`, Next.js App Router conventions in `frontend/`). Don't mix in a different style.

**Verify before reporting done.** Run the relevant checks (lint, type check, tests, build, or the affected page/endpoint) before saying a change works. If something was not tested or a check fails, say so plainly instead of claiming success.

# UI Rules

These apply to every UI change.

**No transparent fills.** Buttons, toggles, filter options, cards, panels and badges use solid backgrounds. Don't use low-opacity fills such as `bg-white/5`, `bg-amber-500/20` or `bg-transparent` with a border to make a control look tinted or see-through. A secondary action gets a solid neutral surface with a border; the selected/primary one gets the solid primary brand colour. Modal scrims (`bg-black/50`) are the only exception.

**No neon colours.** No glow shadows (`shadow-blue-500/30`, coloured `shadow-*`), saturated neon accents or gradient text. Nothing should look neon: no bright saturated text or icons on dark backgrounds (`text-emerald-400`, `text-sky-400`), no coloured rings around icons, and no glowing or `animate-ping` effects. Use the project's primary brand colour and neutral greys.

**No colour coding.** Don't give items, categories, payment methods, status options or menu entries their own colour. Tell them apart with labels, plain neutral text, and an icon where it adds meaning. The primary brand colour marks the selected or primary item only. Red is kept for errors and destructive actions. Use any other colour only when the user explicitly asks for it on that element.

**No neon or see-through pill tags.** Don't use pill or capsule tags (`rounded-full` labels, chips, status or category badges) in neon colours or with transparent/tinted fills such as `bg-emerald-500/15 text-emerald-300 border border-emerald-500/30`. Show a status or category as plain text, with an icon where it adds meaning. If a tag is genuinely needed, give it a solid neutral surface and `rounded-md` corners, not a capsule.

**No boxed icons.** Don't put an icon inside a tile, circle or square container (`w-12 h-12 rounded-full bg-red-500/10`, `rounded-xl` icon boxes) to decorate a modal header, empty state, success screen or list row. Place the icon directly on the surface and size it up instead (around 28-40px in a modal header), in neutral or the one meaningful colour (primary brand colour for primary, red for errors/destructive). Avatars, photos and real buttons are not icon boxes.

## daisyUI

**daisyUI first.** The frontend uses daisyUI (v5, on Tailwind v4). Use a daisyUI component whenever one fits (button, input, fieldset, select, checkbox, toggle, modal, dropdown, table, tabs, menu, navbar, drawer, toast, loading, pagination). Build from scratch only when daisyUI has nothing fitting. Where daisyUI only provides styling, integrate a library underneath and style it with daisyUI, e.g. a date picker is daisyUI's Calendar on react-day-picker (or Cally), opened from a daisyUI dropdown.

**The UI rules above override daisyUI's defaults.** These daisyUI variants are banned, with what to use instead:

| Banned | Breaks | Use instead |
|---|---|---|
| `btn-ghost`, `btn-outline`, `btn-soft`, `btn-dash` | No transparent fills | `btn` (solid neutral) for secondary, `btn-primary` for the primary action. `btn-link` only for text links. |
| `badge-soft`, `badge-outline`, `badge-dash`, `badge-ghost`, `alert-soft`, `alert-outline`, `alert-dash` | No transparent fills | Solid neutral `badge` / `alert` |
| `badge` with the default capsule shape | No pill tags | Plain text; if a tag is genuinely needed, a solid neutral `badge` with `rounded-md` |
| `badge-success`, `badge-warning`, `badge-info`, `badge-accent`, `badge-secondary`, `alert-success`, `alert-warning`, `alert-info`, coloured `status-*`, `btn-accent`, `btn-secondary`, `btn-success`, `btn-warning`, `btn-info` | No colour coding | Neutral text labels and icons. Only `primary` (selected/primary) and `error` (errors/destructive) carry colour. |
| Built-in themes (`synthwave`, `cyberpunk`, `dracula`, etc.) | No neon colours | One custom theme only: brand colour as `primary`, neutral greys for base/neutral, red as `error`. Don't switch or add themes unless asked. |

Customise through the theme, not by overriding daisyUI classes with one-off Tailwind colours on each element.

# Git

NEVER add Claude as author or co-author when committing, pushing, opening a PR, or merging.

Read docs/git/git.md entirely and follow it for authorship, branches, commit messages and PR format:

@docs/git/git.md

# Project Docs

Project documentation lives in `docs/`: `business/` (business rules, `modules/` one doc per module), `api/`, `git/`, and later `design/`, `test-cases/<MM_DD_YYYY>/`.

**Keep a progress log so the next agent or teammate can pick up where you left off.** At the start of a task, read the latest entries of `docs/progress.md`. After any change that builds, fixes or changes a feature (not after pure questions or reading), add an entry at the top:

```
## YYYY-MM-DD: <module>: <short title>
- **Done:** what was built or changed, in plain words.
- **Files:** the key files touched (not every file).
- **Decisions:** non-obvious choices and why (e.g. soft delete instead of hard delete).
- **Not done / known issues:** what is unfinished, untested or broken.
- **Next:** the logical next step.
```

Keep entries short (5–10 lines). Also update the related docs in the same change: the module's doc in `docs/business/modules/` when a business rule or flow changes, and `docs/api/` when an endpoint changes. If code and docs disagree, fix the docs.

Every API endpoint must be documented. When adding, changing or removing an endpoint, update its module doc in `docs/api/` in the same change, following the conventions and template in `docs/api/api.md`.

Read only the intro of `docs/api/api.md` (everything above `## Contents`), not the whole file. Open a specific section only when the task needs it (e.g. the per-module template when creating a new module doc).
