# Progress Log

What has been built, decided and left unfinished, newest first. Format and rules: see "Keep a progress log" in `CLAUDE.md`.

## 2026-12-07: tenants: tenants list and add tenant (frontend, sample data)
- **Done:** `/tenants`: table (name as "Surname, First name", address, contact, plate, days before renewal, plan, ⋮ menu), search by name or contact, filters for renewal status and vehicle type, "Clear filters", empty states, 12 per page. ⋮ menu: View details, Edit, Delete (each opens a daisyUI modal); double-clicking a row opens details. `/tenants/new`: personal info, vehicle type, plate, parking space (shows units used, blocks spaces without room), plan, start date (calendar), auto expiration date and fee, payment arrangement (upfront / daily / later) with method and amount. Toast after add, edit and delete.
- **Files:** `frontend/lib/tenants.ts` (types, rates, search/filter/date helpers, sample data), `frontend/lib/tenants.test.mts`, `frontend/app/(app)/tenants/*`, `frontend/components/date-picker.tsx`, `frontend/components/text-field.tsx`.
- **Decisions:** 14 hardcoded sample tenants, held in memory by `tenants-store.tsx` so adds and edits show up until reload; dates are relative to today so every renewal state shows. Added `react-day-picker` for the date picker (daisyUI Calendar needs a library; project rule). Edit covers name, address, contact and plate only; space moves belong to Parking Spaces. A Daily plan expires 1 day after the start date. Tests run with `npm test` (Node's built-in runner, no new test package).
- **Not done / known issues:** No backend: nothing is saved, reload resets the list. Delete is shown to everyone (no roles yet). Payment methods "Cash" and "GCash" are placeholders: the docs don't list them. Overdue = expired with unpaid balance; no payment history list yet. Not checked in a browser or on a phone.
- **Next:** Confirm payment methods and the Daily plan expiry rule; build the tenants API, then swap the sample store for real fetching with server-side search, filters and pagination.

## 2026-12-07: dashboard: navbar, dashboard page, login redirect
- **Done:** Login now goes to `/dashboard` when the form is filled in correctly (no real check, there is no backend). Added a left sidebar for the logged-in pages (daisyUI drawer): logo, links with icons Dashboard, Tenants, Parking Spaces, Revenue, Settings (current page in green), "Log out" at the bottom (asks "Log out?" in a daisyUI modal first). On small screens the sidebar is hidden behind a menu button in a top bar. Added a plain `/dashboard` page and a "Page not found" page.
- **Files:** `frontend/components/app-shell.tsx`, `frontend/app/(app)/layout.tsx`, `frontend/app/(app)/dashboard/page.tsx`, `frontend/app/not-found.tsx`, `frontend/app/login/login-form.tsx`.
- **Decisions:** Logged-in pages live in the `(app)` route group so they share the sidebar and login doesn't get it. The "Log in" button shows a spinner and is disabled while the page changes, so it can't be clicked twice.
- **Not done / known issues:** Any email and password logs you in. Pages are not protected: anyone can open `/dashboard` directly. "Log out" just goes back to `/login`. Tenants, Parking Spaces, Revenue and Settings pages don't exist yet, so they show "Page not found". Account Management link left out until users have roles. Dashboard has no content yet.
- **Next:** Backend auth, then protect the `(app)` pages; build the dashboard content from `docs/business/modules/dashboard/dashboard.md`.

## 2026-12-07: auth: login page frontend and brand theme
- **Done:** Turned on daisyUI with one custom theme `rosita` (green `#1F6B45` primary, white and pale grey-green base, red error). Built `/login`: centered card with logo, email, password with show/hide, "Keep me logged in", "Forgot password?" link and "Log in" button. Checks the form on the page (empty email, bad email format, empty password), shows the error under each field and keeps what the user typed. `/` now redirects to `/login`.
- **Files:** `frontend/app/globals.css`, `frontend/app/layout.tsx`, `frontend/app/login/page.tsx`, `frontend/app/login/login-form.tsx`, `frontend/components/logo.tsx`.
- **Decisions:** Logo is option 10 from the logo canvas (a "P" whose stem turns into an arrow), chosen by the user. Layout is the "Simple green" option from the login design canvas. Font switched from Geist to Inter. Darkened daisyUI's default input and checkbox border in `globals.css`, because the default was below the 3:1 contrast form controls need.
- **Not done / known issues:** Frontend only: submitting the form shows "Login isn't connected to the server yet." No backend, no Sanctum, no session handling. `/forgot-password` doesn't exist yet, so that link goes to the default 404 page. No `error.tsx` / `not-found.tsx` yet. Not checked on a phone or in a browser, only built.
- **Next:** Backend auth (Sanctum, login/logout endpoints, rate limit, activity log), then connect the form and add the forgot password page.

## 2026-12-06: docs: dashboard spec, parking layout counts
- **Done:** Wrote `docs/business/modules/dashboard/dashboard.md` from the tenants and revenue docs. Added the layout reference image and an availability/tenant counts section to `tenants/parking-space-layout.md`.
- **Decisions:** Dashboard is read-only (no drag-and-drop, no payment edits) and links to each module. It reuses those modules' definitions and calculations so numbers match across pages.
- **Not done / known issues:** Space naming is unresolved: the doc says "Space 01–16" but the image uses A1–A5, B1–B6, C1–C5. `settings/service-rate.md` is still empty.
- **Next:** Settle space naming, write the Settings doc.

## 2026-12-06: setup: project rules and docs
- **Done:** Added `CLAUDE.md` (standing, UI, daisyUI, git rules), `docs/git/git.md`, `docs/api/api.md` (API doc conventions and template), `docs/business/auth-roles.md` (Super Admin and Admin roles, security rules). Installed daisyUI in `frontend/`.
- **Decisions:** No registration; only the Super Admin creates Admin accounts. Deleting an Admin is a soft delete. Five login page design ideas are on a Claude design canvas; none picked yet.
- **Not done / known issues:** `@plugin "daisyui";` not yet added to `frontend/app/globals.css`, so daisyUI classes don't work yet. No brand colour or custom daisyUI theme yet. No API routes or auth package installed yet. Module docs in `docs/business/modules/` (dashboard, revenue, tenants) are empty. Open questions listed at the bottom of `auth-roles.md`.
- **Next:** Pick a login design and brand colour, add the daisyUI plugin and theme, write the Tenants, Parking Slots and Billing module docs.
