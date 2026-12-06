# Progress Log

What has been built, decided and left unfinished, newest first. Format and rules: see "Keep a progress log" in `CLAUDE.md`.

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
