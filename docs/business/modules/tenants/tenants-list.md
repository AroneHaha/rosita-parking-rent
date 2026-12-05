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
3. **Delete** – Opens a confirmation dialog before deleting the tenant.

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

### 4.4 Delete

- **Only Super Admin accounts are allowed to delete tenant records. Dont show delete option for non-super admin**
- Regular Admin accounts must not see or access the Delete action.
- The backend must enforce this restriction, even if an Admin attempts to access the delete endpoint directly.
- Display a confirmation dialog before proceeding.
- Clearly identify the tenant being deleted.
- Prevent accidental deletion through an immediate confirmation requirement.
- Refresh the tenant list after successful deletion.
- Preserve related transaction and payment records when required by database relationships and audit requirements.
- Record tenant deletion activities in the audit logs, including the Super Admin who performed the action and the deletion timestamp.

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