# Notifications

## 1. Overview

A bell in the top-right corner of every logged-in page shows what needs the admin's attention right now. The number on the bell is how many alerts are open. Opening it lists the alerts in groups; each one links to the place where it is fixed.

Alerts come from the tenant and space records. They are not messages that get saved: an alert disappears as soon as its problem is solved, and there is no "mark as read". The number on the bell always means "things to do".

## 2. Alerts

| Group | Shows when | Text | Opens |
|---|---|---|---|
| Parking lot | Every space is full, or no space has the 4 free units a car needs | "Lot is full" / "No room left for a car" | Parking Spaces |
| Overdue payments | A tenant has unpaid rental days past their deadline (see 2.1) | Space, amount overdue and which days | That tenant's Payments (`/tenants?payment=<id>`) |
| For renewal | The rental has expired | Space, how many days ago | That tenant's details, to renew or remove (`/tenants?view=<id>`) |
| Expiring within 7 days | 0 to 7 days left (same rule as the Tenants list and the lot marks) | Space, days left and the date | That tenant's Renew form (`/tenants?renew=<id>`) |

A tenant can be in more than one group, e.g. expired with an unpaid balance (the balance has to be collected before renewing, `tenants-list.md`).

Order: overdue by largest amount first, for renewal by longest expired first, expiring by fewest days left first.

### 2.1 When a payment is overdue

A rental day is overdue from the day after its deadline (`new-tenant.md` §7):
- **Pay upfront:** every day is due on the start date.
- **Pay daily:** each day is due on that day.
- **Pay later:** every day is due on the last rental day.

## 3. Placement

- Phones: at the right end of the top bar.
- Wider screens (no top bar): floating in the page's top-right corner; it scrolls away with the page.

## 4. Not done yet

- Worked out in the browser from the in-memory tenant data. Once the tenants API exists, the backend should return the alerts from one endpoint (counts per group plus the first few items), so the bell doesn't load every tenant.
- No alerts by SMS or email.
- Same for every admin until roles exist.
