# New Tenant

## 1. Overview

The New Tenant feature allows Admin and Super Admin users to register a new tenant in the parking management system.

When adding a tenant, the admin must provide the tenant's personal information, vehicle details, parking space assignment, rental plan, and payment arrangement.

All tenant information must be saved in the database and reflected in the Tenants list and Parking Space Layout.

## 2. Tenant Information

The registration form must include the following fields:

### Personal Information
- First Name
- Surname
- Address
- Contact Number

### Vehicle Information
- Vehicle Type:
  - 2-Wheeled
  - 3-Wheeled
  - 4-Wheeled
- Plate Number
- Assigned Parking Space

### Rental Information
- Rental Plan:
  - Daily
  - Weekly (7 days)
  - Monthly (30 days)
- Rental Start Date
- Rental Expiration Date
- Total Rental Fee

The expiration date must be calculated based on the selected rental plan and rental start date.

## 3. Rental Rates

The system must automatically calculate the rental fee based on the vehicle type and selected rental plan.

| Vehicle Type | Daily | 7 Days | 30 Days |
|---|---:|---:|---:|
| 2-Wheeled | ₱40 | ₱245 | ₱1,000 |
| 3-Wheeled | ₱60 | ₱385 | ₱1,500 |
| 4-Wheeled | ₱120 | ₱770 | ₱3,250 |

### Rental Rate Rules
- Weekly rates only apply when the tenant avails the complete 7-day package.
- Monthly rates only apply when the tenant avails the complete 30-day package.
- The discounted monthly rate applies only to the complete 30-day plan.
- The system must automatically calculate and display the correct rental fee.
- The admin must not be able to enter an incorrect or manually altered rental fee without proper authorization.

## 4. Parking Space Assignment

During registration, the admin must assign the tenant to an available parking space.

The system must:
- Display the available parking spaces.
- Show the current occupancy of each space.
- Prevent assigning a vehicle to a space that would exceed its maximum capacity.
- Automatically calculate the remaining capacity after the vehicle is assigned.
- Update the Parking Space Layout after successful registration.

### Parking Space Capacity

Each parking space has a maximum capacity of 4 units:

| Vehicle Type | Capacity Used |
|---|---:|
| 2-Wheeled | 1 unit |
| 3-Wheeled | 2 units |
| 4-Wheeled | 4 units |

The backend must validate the available capacity before saving the assignment.

## 5. Payment Arrangement

The admin must be able to select how the tenant will pay for their rental.

The system must provide three payment arrangements:

### A. Pay Upfront
- The tenant pays the full rental fee before or at the start of the rental period.
- The payment must be recorded immediately.
- The system must save the payment amount, payment method, date, and time.

### B. Pay Daily
- The tenant pays their rental fee daily.
- When adding or renewing, the admin can enter how many days the tenant pays for now (counted from the start date). The amount is those days' share of the fee (see `tenants-list.md` §4.5). Later days are recorded with the Payment action.
- Each payment must be recorded separately.
- The system must track how much has been paid and how much remains unpaid.
- The payment record must include the payment amount, payment method, date, and time.

### C. Pay Later
- The tenant is allowed to pay the rental fee at a later date, such as the last day of the rental period.
- The system must keep track of the unpaid amount.
- Once the tenant pays, the payment must be recorded with its actual payment date and time.
- The tenant must remain marked as having an outstanding balance until the required payment is completed.

## 6. Payment Records

Every successful payment must have its own record, regardless of the selected payment arrangement or payment method.

Each payment record must include:

- Tenant ID
- Amount Paid
- Payment Method
- Payment Date
- Payment Time
- Payment Status
- Recorded By (Admin ID)

### Important Rules
- Every payment must have an accurate date and time.
- Multiple payments from the same tenant must be stored as separate records.
- The system must not overwrite previous payment records when a new payment is made.
- The total amount paid must be calculated from the tenant's recorded payments.
- The remaining balance must be calculated automatically.
- Payment records must remain available even after the tenant's rental period expires.
- Only successful or verified payments should be included in the total amount paid.

## 7. Overdue Tenant Alerts

Tenants who have not completed their required payment by the applicable rental deadline must remain in the system and be marked as overdue.

The system must:
- Keep overdue tenants visible in the Tenants list.
- Display a clear overdue alert or status.
- Show the tenant's outstanding balance.
- Retain the tenant's personal information, vehicle information, rental details, and payment history.
- Allow admins to view the tenant's overdue details.
- Update the overdue status when the required payment is completed.

**Important:** Overdue tenants must not be automatically deleted or removed from the records. Their records must remain available for monitoring and payment tracking.

## 8. Form Validation

Before creating a new tenant, the system must validate all required information.

Validation must include:
- Required personal information.
- Valid contact number.
- Valid vehicle type.
- Required plate number.
- Valid rental plan.
- Valid rental dates.
- Available parking space capacity.
- Valid payment arrangement.
- Correct payment amount, when a payment is entered.

The system must display clear error messages when required information is missing or invalid.

## 9. Successful Registration

After successfully adding a tenant, the system must:

1. Save the tenant's information in the database.
2. Save the vehicle information and parking space assignment.
3. Save the rental plan and rental dates.
4. Save the selected payment arrangement.
5. Create a payment record if an initial payment was made.
6. Update the Tenants list.
7. Update the Parking Space Layout.
8. Recalculate the assigned parking space's occupancy.
9. Display a success message.

The system must update the relevant information without requiring a full page reload.

## 10. Security and Permissions

Both Admin and Super Admin users can register new tenants.

The system must:
- Allow only authenticated administrative users to access the feature.
- Validate all submitted information on the backend.
- Enforce parking capacity rules on the backend.
- Prevent unauthorized changes to rental fees and payment records.
- Record important administrative actions in the audit logs.
- Use database transactions when saving related tenant, vehicle, parking space, and payment information to prevent incomplete records.

## 11. Technical Requirements

- Follow the existing project architecture and coding standards.
- Inspect the existing database structure before implementing the feature.
- Reuse existing tenant, vehicle, parking space, and payment structures when available.
- Do not create duplicate tables or fields without checking the current implementation.
- Keep payment records separate from tenant information so multiple payments can be stored.
- Use the backend as the source of truth for rental calculations, payment balances, and parking capacity.
- Prevent duplicate or incomplete payment records.
- Provide loading, success, and error feedback.
- Avoid unnecessary full page reloads.

## 12. Non-Negotiable Requirements

- Both Admin and Super Admin can add new tenants.
- Every tenant must have a valid parking space assignment.
- Parking space capacity must be enforced.
- Rental fees must be calculated based on the selected vehicle type and rental plan.
- Tenants can choose Pay Upfront, Pay Daily, or Pay Later.
- Every successful payment must have its own date and time record.
- Multiple payments must not overwrite previous payment records.
- Outstanding balances must be tracked.
- Overdue tenants must remain in the system and be clearly marked.
- Tenant registration must update the Tenants list and Parking Space Layout.
- All important records must be stored in the database, not just in the frontend.