# Progress Log

What has been built, decided and left unfinished, newest first. Format and rules: see "Keep a progress log" in `CLAUDE.md`.

## 2026-12-06: setup: project rules and docs
- **Done:** Added `CLAUDE.md` (standing, UI, daisyUI, git rules), `docs/git/git.md`, `docs/api/api.md` (API doc conventions and template), `docs/business/auth-roles.md` (Super Admin and Admin roles, security rules). Installed daisyUI in `frontend/`.
- **Decisions:** No registration; only the Super Admin creates Admin accounts. Deleting an Admin is a soft delete. Five login page design ideas are on a Claude design canvas; none picked yet.
- **Not done / known issues:** `@plugin "daisyui";` not yet added to `frontend/app/globals.css`, so daisyUI classes don't work yet. No brand colour or custom daisyUI theme yet. No API routes or auth package installed yet. Module docs in `docs/business/modules/` (dashboard, revenue, tenants) are empty. Open questions listed at the bottom of `auth-roles.md`.
- **Next:** Pick a login design and brand colour, add the daisyUI plugin and theme, write the Tenants, Parking Slots and Billing module docs.
