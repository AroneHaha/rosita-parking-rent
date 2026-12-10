# Tenants List

## 1. Tenant Table

Display all registered parking tenants in a table with the following columns:

| Column | Description |
|---|---|
| Full Name | Display the tenant's complete name by combining their Surname and First Name from the database. |
| Address | Tenant's registered residential address. |
| Contact Number | Tenant's registered contact number(s). |
| Plate Number | Registered vehicle plate number. |
| Days Before Renewal | Number of days remaining before the tenant's rental expires. |
| Plan | Rental plan: Daily, Weekly, or Monthly. |
| Actions | A grouped three-dot menu containing available tenant actions. |

### 1.1 Full Name Formatting

- The database stores the Surname and First Name separately.
- The frontend must combine them when displaying the tenant's full name.
- Display the name in the following format: `Surname, First Name`.

### 1.2 Days Before Renewal

Display the remaining days before the tenant's rental expiration.

- Show the actual number of days remaining.
- Clearly indicate tenants who are approaching their renewal date.
- Tenants whose rental has already expired must be identified accordingly.
- The displayed value must be calculated using the rental expiration date, not manually entered.

---

## 2. Search Functionality

Provide a search bar that allows users to search for tenants using:

- Surname
- First Name
- Contact Number

### Search Rules

- Searching must support partial matches.
- Searching must work regardless of whether the user enters uppercase or lowercase letters.
- Ignore unnecessary leading and trailing spaces.
- Handle multiple consecutive spaces properly.
- Searching must still work when the search input contains spaces.
- The search must support matching either the surname or first name independently.
- Contact numbers must also be searchable using partial or complete numbers.

**Examples:**

| Search Input | Expected Result |
|---|---|
| `Dela Cruz` | Finds tenants with the surname Dela Cruz. |
| `Dela` | Finds tenants with Dela in their surname or first name. |
| `Juan` | Finds tenants named Juan. |
| `0917` | Finds tenants with matching contact numbers. |
| `  Juan  ` | Should still find Juan despite extra spaces. |
| `Juan Dela Cruz` | Should find the matching tenant even when the full name is entered. |

---

## 3. Filters

Provide filters to help administrators organize and locate tenants.

### 3.1 Renewal Status

- **Active** – Tenants with more than 7 days remaining before renewal.
- **7 Days Before Renewal** – Tenants with exactly 7 days or fewer remaining, but whose rental has not yet expired.
- **For Renewal** – Tenants whose rental period has already expired and requires renewal.

### 3.2 Vehicle Type

Provide filters based on the tenant's registered vehicle type:

- 2-Wheeled
- 3-Wheeled
- 4-Wheeled

### 3.3 Filter Behavior

- Filters must work together with the search bar.
- Multiple filters must be combinable.
- Provide an option to clear all active filters.
- The table must update based on the selected filters.
- Display an appropriate empty state when no tenants match the selected criteria.

---

## 4. Tenant Row Actions

The last column of every tenant row must contain a grouped three-dot (⋮) action button.

When clicked, display a dropdown menu containing:

1. **View Details** – Opens the tenant's detailed information modal.
2. **Edit** – Opens the tenant editing modal.
3. **Renew** – Opens the renewal modal to start a new rental period.
4. **Payment** – Opens the tenant's Daily Payment Checklist to record or correct payments (§4.5).
5. **Remove** – Moves the tenant to Past Tenants after a confirmation with a reason (§4.6).

### 4.1 Double-Click Row Behavior

- Double-clicking anywhere on a tenant's row must open that tenant's details modal.
- This behavior must not interfere with the three-dot action button.
- Clicking the action menu must not accidentally trigger the row's double-click event.
- The row must provide a clear visual indication that it can be opened.

### 4.2 View Details

The tenant details modal must display the tenant's complete registered information, including their personal information, contact details, vehicle information, rental plan, rental dates, and payment-related information when available.

### 4.3 Edit

Allow administrators to update the tenant's editable information.

- Changes must be validated before saving.
- The updated information must reflect in the tenant list after a successful save.
- Do not allow unauthorized modifications to protected records.

### 4.4 Renew

- Available for every tenant at any time, not only when the rental is close to expiring or expired.
- A tenant with an unpaid balance on the current rental cannot be renewed. Show how much is owed and ask the admin to collect it first. The backend must enforce this too.
- The admin chooses the rental plan (starts on the current plan) and the start date (starts on the current expiration date; any date can be picked).
- The new expiration date and rental fee are calculated from the plan, start date and vehicle type, as when adding a tenant.
- The admin records the payment arrangement, payment method and amount paid now, as when adding a tenant.
- Vehicle and parking space stay the same.
- The previous rental period and its payments must be kept as history, not overwritten.

### 4.5 Payment (Daily Payment Checklist)

The **Payment** action opens the tenant's Daily Payment Checklist in a modal. This is where all payments are recorded and corrected. (Moved here from Revenue and Analytics, which is now read-only.)

The checklist lets Admin and Super Admin users see and record whether the tenant has paid according to their rental plan.

#### How It Works

The system must generate payment indicators based on the tenant's rental plan.

Examples:

- **7-Day Plan:** Display 7 payment indicators, one for each day.
- **30-Day Plan:** Display 30 payment indicators, one for each day.
- **Daily Plan:** Display the applicable daily payment period.

Each indicator must have two possible states:

- **Paid (✓):** The payment for that day has been received and recorded.
- **Unpaid (✗):** The payment for that day has not yet been received.

#### Admin Actions

Both Admin and Super Admin users must be able to:
- Mark a payment day as Paid.
- Mark a payment day as Unpaid when correcting an incorrectly recorded payment, subject to the system's payment correction rules.
- View the payment date and time.
- View the amount expected for each day.
- View the amount actually paid.
- View the payment method.
- See which admin recorded or updated the payment.

#### Important Rules
- Each indicator must correspond to an actual rental day.
- A checkmark must only be recorded when a payment has been successfully received and verified.
- Marking a day as Paid must create or reference an actual payment record.
- Marking a day as Unpaid must not silently delete an existing payment record.
- Payment corrections must be recorded in the audit log.
- The system must prevent duplicate payments for the same rental obligation.
- The checklist must update the tenant's total paid amount and outstanding balance.
- The checklist must follow the tenant's actual rental start and expiration dates.

**Important:** The checklist is a payment tracking interface, not a replacement for the payment records. Every payment must still have its own database record.

#### How payments map to days

- **Amount per day:** the rental fee divided by the plan's days. Centavos that don't divide evenly go on the last day, so the days always add up to the fee (e.g. ₱1,000 monthly: ₱33.33 a day, last day ₱33.43).
- **One payment can cover several days.** The admin selects one or more unpaid days, picks the payment method and records one payment. The amount is the selected days' share of the fee; it is never typed in.
- **Pay upfront** is one payment covering every day. **Pay later** is usually one payment covering every day at the end. **Pay daily** is usually one payment per day.
- **Mark as unpaid** voids the whole payment the day belongs to (all its days become unpaid). A reason is required. The voided payment stays in the history with the reason and time.
- Paid amount and balance are always the sum of the tenant's non-voided payments.
- The checklist also shows the tenant's payment history, newest first.

### 4.6 Remove

Remove ends the tenant's active rental and moves them to **Past Tenants** (`revenue-and-analytics/revenue-and-analytics.md` §5). It does not delete their history.

- The confirmation asks for the **reason**: completed the rental and did not renew, overdue, stopped renting, or other (with a short note).
- Save the date the tenant was marked as a past tenant.
- Release the tenant's parking space capacity.
- Keep the outstanding balance, rental history and payment history.
- The tenant no longer appears in the Tenants list. Past tenants are viewed in Revenue and Analytics.
- **Only Super Admin accounts are allowed to remove tenants. Dont show the Remove option for non-super admin** (see Open Questions §6.1).
- Regular Admin accounts must not see or access the Remove action.
- The backend must enforce this restriction, even if an Admin attempts to access the remove endpoint directly.
- Parking Spaces can send you here for an expired tenant: `/tenants?remove=<id>` opens this confirmation for that tenant (`parking-space-layout.md` §7). Closing it drops the `?remove=` from the address.
- The notification bell links here the same way: `/tenants?view=<id>` (details), `?renew=<id>` (Renew) and `?payment=<id>` (Payments) open that dialog for the tenant (`notifications/notifications.md`). Closing or switching the dialog drops the link from the address.
- Display a confirmation dialog before proceeding, clearly identifying the tenant being removed.
- Prevent accidental removal through an immediate confirmation requirement.
- Refresh the tenant list after a successful removal.
- Record removals in the audit logs, including the Super Admin who performed the action, the reason and the timestamp.

---

## 5. General Requirements

1. All tenant information must come from the backend/database.
2. Search and filtering must work together.
3. Renewal status must be based on the actual rental expiration date.
4. The tenant list must reflect updated records without requiring a full page reload.
5. Loading, empty, and error states must be handled properly.
6. All create, update, and delete operations must be validated by the backend.
7. Do not rely exclusively on frontend filtering or validation for security-sensitive operations.
8. Follow the existing project architecture, UI components, and coding conventions.
9. Preserve existing functionality unless a change is explicitly required.

## 6. Open Questions

1. **Who can remove.** §4.6 keeps Remove for Super Admin only. Revenue and Analytics §5 also counts tenants who stopped renting or finished without renewing as past tenants, which is routine work. Should Admin accounts also be able to move a tenant to Past Tenants?
2. **Rental ended, not renewed.** Does such a tenant move to Past Tenants automatically, or only when an admin uses Remove? (Overdue tenants must never be removed automatically: `new-tenant.md` §7.)
