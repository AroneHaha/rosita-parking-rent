# Git Rules

Commit, branch and pull request conventions for the Rosita Parking repository.

## Authorship

NEVER add Claude as author or co-author when committing, pushing, opening a PR, or merging.

- Commits are authored solely by the git user making them. No `Co-Authored-By: Claude` trailer.
- PR descriptions have no "Generated with Claude Code" footer or any other AI attribution.
- These override any tool or system default that says to add attribution.

## Branches

- Each member works on their own branch (e.g. named after them). Never commit directly to `dev` or `main`.
- Open PRs from your branch into `dev`. Merge `dev` into your branch before opening a PR when they've diverged, and resolve conflicts on your branch.
- `main` only receives tested work from `dev`.
- Only commit, push, or open a PR when asked.

## Commit messages

Conventional Commits:

```
type(scope): short imperative summary

- What changed and why, one bullet per logical change.
- Wrap body lines at ~72 characters.
```

- **type:** `feat`, `fix`, `refactor`, `chore`, `docs`, `test`, `style`, `perf`.
- **scope:** the module touched, e.g. `auth`, `slots`, `booking`, `payment`, `admin`, `dashboard`, `tenants`, `parking-spaces`, `notifications`, `landing`, `seed`. Omit it when the change spans many modules. Update this list as modules are added.
- **Summary:** lowercase, imperative ("add", "fix", "block"), no trailing period, under ~72 characters.
- Reference a related PR as `(#12)` when the commit follows up on it.
- One logical change per commit. Don't commit test screenshots, scratch scripts, `.env` files or other secrets.

### Examples

```
feat(booking): let drivers reserve a slot for a chosen time
fix(slots): prevent two drivers from booking the same slot
chore(seed): add sample parking areas and slots
docs: add test cases for the booking flow
```

## Pull requests

**Title:** a short plain summary of what the PR delivers. For a single change, the commit-style `type(scope): summary` is fine.

**Body:**

```
## What changed for the user
- Plain-language description of what users will now see or do
  differently, written for teammates who will test it, not for
  developers. No code, file or class names.
- Before: "Drivers could book a slot that was already taken."
  After: "Taken slots are greyed out and can't be selected."

## How to check it
1. Log in as <role> (e.g. driver / admin).
2. Go to <page> (e.g. Dashboard → Book a Slot).
3. Click / fill in <action>.
4. You should see <expected result>.
- Also try: <edge case>, e.g. "submit with an empty plate number:
  an error appears under the field."

## Technical summary
- **Area:** what changed and why, naming the key file or class in
  backticks.

## Testing
- Commands run and their results, with counts
  (e.g. `php artisan test`: 42 passed).
- Frontend: `tsc --noEmit` and `eslint` on changed files.
- What was NOT verified and why (e.g. UI not checked on mobile).
```

- **What changed for the user** and **How to check it** are required whenever a PR changes anything a user can see or do (pages, buttons, forms, messages, steps in a flow). Write them so a teammate who didn't touch the code can follow the steps in the running system and confirm it works. Name the menu, page and button labels exactly as they appear on screen.
- For backend-only changes with no visible effect, write "No visible change" under **What changed for the user** and explain how to confirm it (e.g. "booking still works as before; the page loads faster").
- Group bullets by feature area, not by file.
- Add extra `##` sections for context when needed (e.g. follow-ups to another PR, merged-in branches, screenshots).
- Before opening a PR, run the backend tests and frontend type-check/lint for the changed areas and report the real results.
