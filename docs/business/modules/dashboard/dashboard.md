# Dashboard

## 1. Overview

The Dashboard is the first page Admin and Super Admin users see after logging in. It gives a quick overview of today's parking operations and shows what needs attention right now.

The Dashboard summarises data from the other modules. It does not replace them:
- **Tenants** (`tenants/tenants-list.md`, `tenants/new-tenant.md`): tenant records, renewal status, overdue status, and the Daily Payment Checklist where payments are recorded.
- **Parking Space Layout** (`tenants/parking-space-layout.md`): spaces, occupants, capacity.
- **Revenue and Analytics** (`revenue-and-analytics/revenue-and-analytics.md`): read-only financial reports, charts, payment history, Past Tenants.

The Dashboard is read-only. Every change (adding a tenant, moving a vehicle, recording a payment) happens in its own module. The Dashboard links to that module.

All values must come from actual database records. No hardcoded or sample values.

## 2. Summary Cards

Show these cards at the top of the page.

### Parking
- **Available Spaces**: spaces with no vehicles, out of 16.
- **Partially Occupied Spaces**: spaces with vehicles and some capacity left.
- **Full Spaces**: spaces with 4 of 4 units used.
- **Tenants Parked**: active tenants currently assigned to a space.

### Today
- **Today's Revenue**: total of successful, verified payments recorded today.
- **Payments Due Today**: number of tenants with a payment due today that is not yet marked Paid in the Daily Payment Checklist.

### Needs Attention
- **Overdue Tenants**: number of overdue tenants and their total outstanding balance.
- **7 Days Before Renewal**: tenants with 7 days or fewer left whose rental has not expired.
- **For Renewal**: tenants whose rental has expired and needs renewal.

Selecting a card opens the matching module with the right filter already applied. For example, **Overdue Tenants** opens the Tenants list filtered to overdue tenants.

## 3. Available Capacity by Vehicle Type

Show how many more vehicles of each type the facility can take right now:
- 2-Wheeled: number of 2-wheeled vehicles that still fit.
- 3-Wheeled: number of 3-wheeled vehicles that still fit.
- 4-Wheeled: number of 4-wheeled vehicles that still fit.

Calculate this from the remaining capacity of every space, using the capacity rules in `tenants/space-service-rate.md` (2-wheeled = 1 unit, 3-wheeled = 2 units, 4-wheeled = 4 units, 4 units per space). Do not just count empty spaces. A space with 2 units left fits two 2-wheeled vehicles or one 3-wheeled vehicle, but no 4-wheeled vehicle.

This must use the same calculation as the Parking Space Occupancy section of Revenue and Analytics, so both pages show the same numbers.

## 4. Parking Space Overview

Show a small, read-only version of the parking layout with all 16 spaces in the same arrangement as the Parking Space Layout page (see the reference image in `tenants/parking-space-layout-reference.png`).

For each space, show:
- The space identifier.
- Number of vehicles in the space.
- Capacity used, e.g. "3 / 4 units".
- Status as a text label: Available, Partially occupied, or Full.

Requirements:
- No drag-and-drop on the Dashboard. Moving vehicles happens only on the Parking Space Layout page.
- Selecting a space or the overview opens the Parking Space Layout page.
- Show statuses as plain text labels, not colour coding.

## 5. Needs Attention Lists

Show short lists of tenants who need action. Each list shows at most 5 rows and has a **View all** link to the full filtered list in the Tenants module.

### 5.1 Overdue Tenants
- Columns: Full Name (`Surname, First Name`), Plate Number, Parking Space, Outstanding Balance, Days Overdue.
- Sorted by days overdue, longest first.

### 5.2 Upcoming Renewals
- Tenants in **7 Days Before Renewal** status.
- Columns: Full Name, Plate Number, Plan, Expiration Date, Days Before Renewal.
- Sorted by expiration date, soonest first.

### 5.3 For Renewal
- Tenants whose rental has expired.
- Columns: Full Name, Plate Number, Plan, Expiration Date.
- Sorted by expiration date, oldest first.

### 5.4 Payments Due Today
- Tenants with a payment due today that is not yet marked Paid in the Daily Payment Checklist.
- Columns: Full Name, Plate Number, Amount Due.
- Selecting a row opens that tenant's Daily Payment Checklist (the Payment action in the Tenants list).

Double-clicking a tenant row opens the tenant's details, the same as in the Tenants list.

## 6. Recent Payments

Show the 5 most recent successful payments:
- Tenant Name, Amount, Payment Method, Date and Time, Recorded By.

Include a **View all** link to Payment History in Revenue and Analytics.

## 7. Quick Actions

Provide buttons for common tasks:
- **Add New Tenant**: opens the New Tenant form.
- **Parking Layout**: opens the Parking Space Layout page.
- **Payment Checklist**: opens the Tenants list, where each tenant's Payment action opens their Daily Payment Checklist.

## 8. Shared Definitions

The Dashboard must use the same definitions and calculations as the other modules, so the same number never differs between pages:

| Term | Definition | Source |
|---|---|---|
| Active Tenant | Tenant currently renting and assigned to a parking space. | Revenue and Analytics |
| Overdue | Required payment not completed by the rental deadline. | New Tenant §7 |
| 7 Days Before Renewal | 7 days or fewer left, rental not yet expired. | Tenants List §3.1 |
| For Renewal | Rental period has expired. | Tenants List §3.1 |
| Revenue | Total of successful and verified payments only. Unpaid balances are never counted as revenue. | Revenue and Analytics §10 |
| Past Tenants | Not counted in any Dashboard number except where stated. | Revenue and Analytics §5 |

"Today" means the current calendar day in the facility's local time (Philippine Standard Time), not the server's or browser's time zone.

## 9. Data Loading and Refresh

- Load the Dashboard data when the page opens.
- Show when the data was last updated, and provide a **Refresh** button.
- After the user returns from an action in another module (e.g. adding a tenant), the Dashboard must show the updated values.
- Do not refresh automatically more often than needed. Fast polling is not allowed.
- Calculate all counts, totals and capacity on the backend. The frontend only displays them.
- Lists are limited to the rows shown (at most 5). Never send the full tenant or payment table to the Dashboard.

## 10. Loading, Empty and Error States

- **Loading:** show placeholders for each card and list while data loads.
- **Empty system:** when there are no tenants yet, show a clear message and the **Add New Tenant** button instead of empty cards and lists.
- **Empty list:** when a list has no rows (e.g. no overdue tenants), show a short message such as "No overdue tenants."
- **Error:** if the data fails to load, show a clear error message with a **Try again** button. One failing section must not blank the whole page.

## 11. Security and Permissions

- Both Admin and Super Admin can view the Dashboard.
- Both roles see the same Dashboard content. Account management is not shown on the Dashboard.
- Only authenticated administrative users can access the Dashboard and its data. The backend must enforce this.
- Return only the fields the Dashboard displays. Do not send sensitive or unused tenant details (e.g. full address) to the Dashboard.

## 12. Technical Requirements

- Follow the existing project architecture and coding standards.
- Reuse the existing tenant, parking space, rental and payment records and calculations. Do not create separate dashboard tables or duplicate fields.
- Reuse the same backend calculations as Revenue and Analytics and the Parking Space Layout for shared numbers.
- Load independent sections in parallel, not one after another.
- Index the fields the Dashboard filters and sorts by (e.g. rental expiration date, payment date, payment status).
- Avoid unnecessary full page reloads.

## 13. Non-Negotiable Requirements

- The Dashboard is the landing page after login for both Admin and Super Admin.
- The Dashboard is read-only. All changes happen in their own modules.
- Show available, partially occupied and full spaces, and tenants parked.
- Show available capacity by vehicle type based on the remaining capacity of every space, not empty-space counts.
- Show today's revenue from verified payments only.
- Show overdue tenants, upcoming renewals, expired rentals and payments due today.
- Every number must match the same number on the Tenants, Parking Space Layout and Revenue and Analytics pages.
- All values come from actual database records, calculated on the backend.
