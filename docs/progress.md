# Progress Log

What has been built, decided and left unfinished, newest first. Format and rules: see "Keep a progress log" in `CLAUDE.md`.

## 2026-12-11: notifications: bell with alerts
- **Done:** A bell in the top-right of every logged-in page (in the phone top bar; floating on wider screens) with a count and a panel of alerts: lot full / no room for a car, overdue payments, expired rentals (for renewal), rentals expiring within 7 days. Each alert opens the fix: Parking Spaces, or the tenant's Payments, details or Renew dialog via `/tenants?payment|view|renew=<id>`.
- **Files:** `frontend/app/(app)/notification-bell.tsx` (new), `components/app-shell.tsx` (`bell` slot), `app/(app)/layout.tsx` (tenant store now wraps the shell), `tenants/tenants-list.tsx` (link params), `lib/tenants.ts` (`overdueDays`, `overdueAmount`, `lotAlert` + tests), docs `notifications/notifications.md`, `tenants-list.md`.
- **Decisions:** User chose all four alert types, a floating bell (no new desktop bar) and alerts that stay until fixed, so nothing is stored and there's no read state. Overdue deadlines per arrangement (upfront = start date, daily = each day, pay later = last day) were my reading of `new-tenant.md` §7; confirm with the owner. The count badge is solid neutral with `rounded-md` corners (UI rules).
- **Not done / known issues:** In memory; the backend needs one alerts endpoint (counts + first items) so the bell doesn't load every tenant. The empty state ("Nothing needs attention") wasn't seen in the browser because the sample data always has alerts. Checked in headless Chrome at 1600×1000 and 390×844.
- **Next:** Placement API, then the tenants API and an alerts endpoint.

## 2026-12-11: app: tab icon uses the logo
- **Done:** The browser tab shows the navbar's "P" logo mark instead of the default Next.js icon.
- **Files:** `frontend/app/icon.svg` (new), `frontend/app/favicon.ico` (removed).
- **Decisions:** Next picks up `app/icon.svg` by itself, so no metadata change. The colour is the primary green written into the file (an icon can't read theme variables); a lighter green is used in dark mode so it stays visible on dark tabs. If the logo or brand colour changes, update this file too.
- **Not done / known issues:** No PNG fallback or apple-touch-icon; old browsers without SVG favicon support show no icon.

## 2026-12-11: parking spaces: renewal marks on vehicles
- **Done:** Vehicles on the lot show a small red "!" when the rental has expired (For renewal) and an amber clock when it expires within 7 days. The same mark is on the vehicle's row in "Parked here now"; hover text and screen-reader labels say "for renewal, expired N days ago" / "renews in N days". The Spaces panel has a legend.
- **Files:** `frontend/app/(app)/parking-spaces/parking-map.tsx` (`RenewalMark`, `renewalNote`, `SpaceList` legend, `SpaceDetails`), `parking-space-layout.md` §4.
- **Decisions:** Reuses `renewalStatus` (same 7-day rule as Tenants). Solid discs instead of the Tenants outline icons, which don't show on the dark lot; red and amber keep the meaning they already have on Tenants.
- **Not done / known issues:** Checked in headless Chrome at 1600×1000 only, not on a phone (marks are 16px). The drag preview doesn't show the mark.
- **Next:** Same as below.

## 2026-12-11: parking spaces: Remove tenant for expired rentals
- **Done:** The tenant panel on Parking Spaces shows "Rental expired N days ago" and a red **Remove tenant** button when the rental is expired. It goes to `/tenants?remove=<id>`, where that tenant's existing Remove confirmation opens. Cancel or Remove closes it and clears the link; removing frees the space and the stay shows "No longer renting" in History.
- **Files:** `frontend/app/(app)/parking-spaces/parking-map.tsx` (`VehicleDetails`), `frontend/app/(app)/tenants/tenants-list.tsx` (`?remove=` handling, `TenantsListSkeleton`), `tenants/page.tsx` (Suspense), docs `parking-space-layout.md` §7, `tenants-list.md` §4.6.
- **Decisions:** The link is read with `useSearchParams` inside a Suspense boundary (required by `cacheComponents`), so /tenants stays a static page; the fallback reuses the list's loading skeleton. Next keeps visited pages alive, so the handled link id is forgotten once the URL has no `?remove=`; otherwise a second Remove from Parking Spaces wouldn't open the confirmation (found in testing).
- **Not done / known issues:** Shown to everyone until roles exist (Super Admin only per §4.6). The Remove confirmation still has no reason field (§4.6 open item).
- **Next:** Same as below.

## 2026-12-11: parking spaces: confirm drag moves, Spaces tab resets after History
- **Done:** Dropping a vehicle on a space with room opens a daisyUI confirmation modal (who, from, to, units after); the move is saved only on "Move". Drops without room still show the error right away. Opening the History tab (tab or "See all") now closes the open space or tenant, so going back to Spaces shows the grouped list.
- **Files:** `frontend/app/(app)/parking-spaces/parking-map.tsx` (`ConfirmMove`, `pendingMove`, `showHistory`), `parking-space-layout.md` §5.1.
- **Decisions:** The "Move to" picker skips the modal: it is already an explicit button press. "Move" runs the capacity check again, in case the space changed while the modal was open. Clicking a current tenant in History still opens their details in Spaces.
- **Not done / known issues:** Not tested with a screen reader or on touch.
- **Next:** Same as below.

## 2026-12-11: parking spaces: fill the screen height on wide screens
- **Done:** From 1280px wide, the lot and the side panel now reach the bottom of the screen instead of leaving empty space. The lot grows to the largest size that fits its box (was capped at 1024px wide), and the History list stretches to the panel's full height and scrolls inside it.
- **Files:** `frontend/app/(app)/parking-spaces/parking-map.tsx` (row, lot box, aside, tab panel, history list classes), `parking-spaces/page.tsx` (`xl:min-h-0`).
- **Decisions:** The lot box is a CSS size container; the lot's width is `min(100cqw, 100cqh × 82/54)`, so it keeps its shape whichever side is the limit. The page is capped at the screen height on xl, otherwise the history list made the row grow and pushed the lot off screen. The row keeps a 32rem minimum, so short screens scroll instead of shrinking the lot too far. Below 1280px nothing changed (panel under the lot).
- **Not done / known issues:** Checked at 1920×1000, 1440×900 and 1280×720 in headless Chrome only.
- **Next:** Same as below.

## 2026-12-11: parking spaces: clearer space and tenant views in the panel
- **Done:** The "All spaces" and "Back to Space X" buttons are replaced by a breadcrumb trail (All spaces › Space A2 › tenant). A space now shows its status dot, a 4-block capacity bar, "Parked here now" as a bordered list (vehicle icon, name, vehicle and plate, ›), and "Earlier in this space" with a small "See all" link instead of the "See full history" button.
- **Files:** `frontend/app/(app)/parking-spaces/parking-map.tsx` (`Trail`, `SpaceDetails`, `VehicleDetails`), `vehicle-icon.tsx` (`tone`: light on the lot, dark in the panel).
- **Follow-up (same day):** A grey divider line now separates the current state (status, bar, parked here now) from "Earlier in this space".
- **Decisions:** User found the buttons and the plain text list confusing. Breadcrumbs (daisyUI) show where you are and lead back from any level. The icon is placed straight on the row, not in a box (UI rules).
- **Next:** Same as below.

## 2026-12-11: parking spaces: history search, dates and endless scrolling
- **Done:** History tab has a search (name or plate), the space picker, "Parked on" date and optional "Until" date (overlap rules in `parking-space-layout.md` §7A), a match count and "Clear filters". The list loads 6 stays, then 6 more each time you scroll to its end.
- **Files:** `frontend/lib/tenants.ts` (`filterPlacements` + test), `frontend/app/(app)/parking-spaces/parking-map.tsx` (`History`), `frontend/components/date-picker.tsx` (optional `min`, `placeholder`, `disabled`, `alignEnd`), `tenants-store.tsx` (editing a tenant's name or plate updates their current stay).
- **Decisions:** "Within the range" read as overlapping it (parked at any point in it), matching the one-day rule. Filters live in the page, not the tab, so they survive switching tabs. Scrolling uses `IntersectionObserver` (no package); it is re-attached after each batch so a short list keeps filling. Search is not debounced because it filters in memory.
- **Not done / known issues:** In memory; the backend needs a cursor-paginated history endpoint (6 per request, filters as query params, debounced search, index on space + from/to). Not checked on a phone.
- **Next:** Same as below.

## 2026-12-11: parking spaces: status colours
- **Done:** Each space's painted lines on the lot are green (Available), amber (Partially occupied) or red (Full); the Spaces panel has a matching dot beside each group name. A blocked drop now fills the space solid red with "No room" (was a red outline, which looked like Full).
- **Files:** `frontend/app/globals.css` (`--color-lot-available/partial/full`), `frontend/app/(app)/parking-spaces/parking-map.tsx` (`STATUS_COLOR`), `parking-space-layout.md` §2.1.
- **Decisions:** Colour asked for by the user, which the UI rules allow on the element asked about; kept to Parking Spaces only. Muted tones (not neon) with about 3:1 contrast on both white and the dark lot; text labels stay. Dots use daisyUI `status`.
- **Next:** Same as below.

## 2026-12-11: parking spaces: grouped space list and History tab
- **Done:** Side panel now has Spaces and History tabs. Spaces groups the spaces into Available, Partially occupied (with units left) and Full as small buttons. A selected space shows "Earlier in this space" (last 3) and "See full history". History lists every stay (name, vehicle, plate, from–to and days, "Parked here now" / "Moved to Space X" / "No longer renting"), filter by space, 10 at a time.
- **Files:** `frontend/lib/tenants.ts` (`Placement`, `openPlacement`, `closePlacement`, `sortPlacements`, `stayText`, `samplePlacements` + test), `frontend/app/(app)/tenants/tenants-store.tsx` (`placements`), `frontend/app/(app)/parking-spaces/parking-map.tsx`, `parking-space-layout.md` §7A.
- **Decisions:** The store records stays itself on add, space change and remove, so every page that moves or removes a tenant keeps the history right without extra calls. Each stay copies the name and plate so removed tenants still show.
- **Not done / known issues:** In memory only; sample past tenants are made up. Backend will need a `space_placements` table (tenant id, space, from, to, moved to) written in the same transaction as the move/removal.
- **Next:** Same as below.

## 2026-12-11: parking spaces: lot map with drag-and-drop (frontend, sample data)
- **Done:** `/parking-spaces`: counts (spaces, available, partially occupied, full, tenants parked); the lot drawn as in the reference image (C column sideways, A row on top, B row below, all spaces equal size) with top-down car / tricycle / motorcycle icons; drag a vehicle to another space (green "Fits" or red "No room" on the space under it, toast after). Side panel: all spaces with status and units, one space's occupants, or one vehicle's tenant (§7 fields) with a "Move to" picker. Space names are now A1–C5 on every page.
- **Files:** `frontend/app/(app)/parking-spaces/*` (new), `frontend/lib/tenants.ts` (`SPACE_NAMES`, `spaceStatus`, `unitsText`, `moveTenant` + tests), `frontend/app/(app)/layout.tsx` (tenant store now wraps all logged-in pages; `tenants/layout.tsx` removed), `docs/business/modules/tenants/parking-space-layout.md`.
- **Decisions:** User picked A1–C5 names everywhere and own pointer-event dragging (mouse and touch, no new package) plus the "Move to" picker for keyboards. Space numbers 1–16 stay in the data and map to names. The store moved up so a move shows in Tenants too. A space is drawn as four quarters: car = all, tricycle = front or back half, motorcycle = a quarter.
- **Not done / known issues:** In memory only; no placement API, audit log, or locking yet. Vehicle icons are placeholders until the real ones arrive. A tenants-page toast can reappear if you leave the page within 4 seconds (store is now shared). Drag tested with scripted mouse in headless Chrome, not on a real touch screen or with a screen reader.
- **Next:** Placement API (transaction + `lockForUpdate` on the destination space's tenants, audit log), then swap the sample store for real fetching.

## 2026-12-07: tenants: compact payment checklist
- **Done:** The Payment modal's 30 large day boxes are now a small calendar (Su–Sa columns, one square per day with only the date; ✓ and grey fill = paid, green = selected, bold underlined = today, month name on the 1st). Price per day shown once in the header. On wide screens the calendar sits left; totals, select buttons, the record box and payment details sit right. History shows the latest 3 with "Show all".
- **Files:** `frontend/app/(app)/tenants/payment-checklist.tsx`.
- **Decisions:** Each day's full date and amount moved to the square's label and tooltip, since the calendar position already shows the date. A note explains outlined days when a paid day belongs to a multi-day payment (asked about earlier).
- **Not done / known issues:** Not checked with a screen reader.
- **Follow-up (same day):** The record box and the payment details box now span the full width under the calendar (one row on wide screens: days and total, method, Record), so the right column no longer leaves a gap under a short calendar.
- **Next:** Same as below.

## 2026-12-07: tenants: View details redesign
- **Done:** Details modal now opens with a status strip (Renewal with the amber/red icon, Balance, Parking space with units used), then the rental as a progress bar ("Day 10 of 30", start and expiry dates), then short Contact (tap-to-call number) and Vehicle columns and a one-line Payment summary. Buttons: Close, Payments, Renew, Edit.
- **Files:** `frontend/app/(app)/tenants/tenant-dialog.tsx` (`Details`, `Fact`), `frontend/app/(app)/tenants/renewal-icons.tsx` (icons moved out of `tenants-list.tsx` so both use them).
- **Decisions:** Labels dropped where the value explains itself (address, plate). Overdue shows once (in Renewal), not again under Balance. Payments and Renew buttons added so the details act as a hub; Remove stays in the ⋮ menu only.
- **Not done / known issues:** First name and surname are shown as one "Surname, First name" line, not separately.
- **Next:** Same as below.

## 2026-12-07: tenants: coloured renewal icons
- **Done:** In "Days before renewal", the clock icon (renew soon, 7 days or less) is now amber and the warning icon (expired) is red. Only the icons changed; text stays neutral.
- **Files:** `frontend/app/globals.css` (theme `--color-warning` from grey to `#b45309`), `frontend/app/(app)/tenants/tenants-list.tsx`.
- **Decisions:** Colour asked for by the user on these icons, which the UI rules allow. Set through the theme's warning colour (nothing else used it) instead of a one-off Tailwind colour. Dark amber keeps 5:1 contrast on white.
- **Next:** Same as below.

## 2026-12-07: tenants: Payment opens the Daily Payment Checklist
- **Done:** ⋮ → Payment opens a modal: paid, balance, days paid; one box per rental day (✓ paid / ✗ unpaid, date, day's amount, "Today"); select unpaid days (or "Select unpaid up to today" / "Select all unpaid"), pick method, "Record ₱X". Selecting a paid day shows its payment and "Mark as unpaid" (needs a reason, voids the whole payment, keeps it in the history). Payment history list at the bottom. View details now shows "Last payment".
- **Files:** `frontend/app/(app)/tenants/payment-checklist.tsx` (new), `frontend/lib/tenants.ts` (`Payment`, `payments` on `Tenant`, `dayAmounts`, `recordPayment`, `voidPayment`, `initialPayments`, `amountPaid`; tests), `rental-fields.tsx`, `tenant-dialog.tsx`, `new-tenant-form.tsx`, `tenants-list.tsx`, docs `tenants-list.md` §4.5, `new-tenant.md` §5B.
- **Decisions:** Tenant now has a list of payments instead of one "amount paid" number, because a checklist must know which days each payment covers; paid and balance are summed from it (docs §6 rule). Money summed in centavos. Pay daily in Add/Renew is now "Days paid today" instead of a typed amount, so the first payment maps to whole days. The checklist reads the tenant from the store by id, so it updates live after each record.
- **Not done / known issues:** In memory only; "Recorded by" is always "Admin" (no login yet). Renew still drops old payments (needs backend history). Payments can be recorded for future days (advance payment) on purpose. Not checked with a screen reader.
- **Next:** Answer the open questions in the docs; Remove reason; then the tenants API.

## 2026-12-07: docs: Tenants does the work, Revenue is read-only
- **Done:** Agreed split written into the docs. Tenants = all actions (add, edit, renew, Payment, Remove). Revenue and Analytics = read-only (summary cards, charts, payment history, past tenants, reports). The Daily Payment Checklist moved from Revenue §4 to `tenants-list.md` §4.5 as the Payment action. Remove (§4.6) now moves a tenant to Past Tenants with a reason and date, frees the space, keeps balance and history.
- **Files:** `docs/business/modules/revenue-and-analytics/revenue-and-analytics.md`, `docs/business/modules/tenants/tenants-list.md`, `docs/business/modules/dashboard/dashboard.md`.
- **Decisions:** Kept Revenue's section numbers (§4 left as a "moved" pointer) so existing references like "Revenue §5" still work.
- **Not done / known issues:** Open questions, not decided: past tenant balance collection (Revenue §12, recommended A: one "record payment" action in Revenue); whether Admin can Remove too; whether expired, not-renewed tenants move to Past Tenants automatically (tenants-list §6). Code not changed yet: Payment button still does nothing, Remove dialog has no reason field.
- **Next:** Answer the open questions, then build the Payment checklist modal and the Remove reason.

## 2026-12-07: tenants: Payment item in the row menu (placeholder)
- **Done:** Added "Payment" to the ⋮ menu between Renew and Remove. Clicking it only closes the menu, as asked.
- **Files:** `frontend/app/(app)/tenants/tenants-list.tsx` (`RowMenu`), `docs/business/modules/tenants/tenants-list.md`.
- **Not done / known issues:** No payment modal or rules yet.
- **Next:** Define what Payment does (likely record a payment against the balance, which would also let tenants with a balance be renewed).

## 2026-12-07: tenants: Renew action, Delete renamed to Remove
- **Done:** ⋮ menu is now View details, Edit, Renew, Remove. Renew opens a modal: plan (starts on current plan), start date (starts on the current expiration date, any date allowed), new expiration date and fee, then the same payment choices as Add tenant. A tenant with an unpaid balance gets "Can't renew yet" with the amount owed. "Delete" is now "Remove" in the menu, confirm dialog and toast.
- **Files:** `frontend/app/(app)/tenants/rental-fields.tsx` (new: plan, date and payment fields shared by Add and Renew), `tenant-dialog.tsx` (`RenewForm`), `new-tenant-form.tsx`, `tenants-list.tsx`, `frontend/lib/tenants.ts` (`rentalSummary`, `validateRental` + test), `docs/business/modules/tenants/tenants-list.md` (4.4 Renew, 4.5 Remove).
- **Decisions:** Renewal rules picked by the user: block while a balance is unpaid, plan can change, renew any time with a chosen start date. Moved the Add form's rental and payment fields into a shared file so both forms use the same code. Internal code still calls Remove `delete`.
- **Not done / known issues:** In memory, renew overwrites the old period (no history yet); the backend must keep it. No "record payment" screen yet, so tenants with a balance can't be renewed at all for now. Not checked on a phone.
- **Next:** Record payment action, then the tenants API.

## 2026-12-07: tenants: small-screen layout
- **Done:** On phones the whole page now fits the screen (before, it was wider than the screen and the "Add tenant" button and pagination were cut off). Below 768px each tenant is a stacked block: name and plan, plate and contact, address, days before renewal; tap it to view details, ⋮ for the menu. Search and "Add tenant" share the top row below 1280px, filters go under them. Tenant modals open as a bottom sheet on phones. Toast is centered on phones.
- **Files:** `frontend/components/app-shell.tsx` (`min-w-0` on the drawer content), `frontend/app/(app)/tenants/tenants-list.tsx` (stacked rows, `RowMenu`, toolbar order), `tenants/page.tsx`, `tenant-dialog.tsx`.
- **Decisions:** The cut-off was caused by the sidebar layout's content column growing to fit the wide table (grid items default to `min-width: auto`); fixed once in `app-shell.tsx`, so every page gets it. On phones the list grows and the page scrolls once; from 768px up it fills the screen and scrolls inside with the header pinned, as before. The table is wrapped in a `hidden md:block` div because daisyUI's `table` class overrides `hidden`.
- **Not done / known issues:** Checked with headless Chrome at 375, 800 and 1440px, not on a real phone. 768–1023px still uses the table, which scrolls sideways.
- **Next:** Same as below: tenants API, then real fetching.

## 2026-12-07: tenants: add tenant opens in a modal
- **Done:** "Add tenant" (toolbar and empty state) now opens the add form in a daisyUI modal over the tenants list instead of going to `/tenants/new`. Same fields, checks and toast as before. The `/tenants/new` page is removed.
- **Files:** `frontend/app/(app)/tenants/new-tenant-form.tsx` (moved from `new/`), `tenant-dialog.tsx` (new `add` kind), `tenants-list.tsx`.
- **Decisions:** Reused the existing `TenantDialog` instead of a second modal. Clicking outside does not close the add form, so a half-filled form isn't lost by accident; Esc and Cancel still close it. The form starts empty each time it opens.
- **Not done / known issues:** Frontend only, still sample data. Not checked in a browser or on a phone, only built.
- **Next:** Same as below: tenants API, then real fetching.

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
