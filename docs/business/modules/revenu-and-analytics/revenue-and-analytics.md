# Revenue and Analytics

## 1. Overview

The Revenue and Analytics feature provides Admin and Super Admin users with an overview of the parking facility's financial performance, tenant payments, rental activity, and parking space occupancy.

It must include summary cards, charts, payment tracking, and historical tenant records.

All displayed information must come from actual database records and update when new transactions or changes occur.

## 2. Revenue Summary Cards

The dashboard must display summary cards for the following:

### Financial Summary
- **Total Revenue** – Total amount collected from successful and verified payments.
- **Total Paid** – Total amount tenants have already paid.
- **Total Unpaid** – Total outstanding balance from tenants.
- **Overdue Payments** – Total unpaid amount from tenants whose payment deadline has passed.
- **Today's Revenue** – Total payments successfully recorded for the current day.
- **This Month's Revenue** – Total payments successfully recorded within the current month.

### Tenant Summary
- **Active Tenants** – Number of tenants currently renting a parking space.
- **Past Tenants** – Number of tenants whose rental records have ended and who no longer occupy a parking space.
- **Overdue Tenants** – Number of tenants with overdue payments.
- **Upcoming Renewals** – Number of tenants approaching their rental expiration date.

All summary cards must use actual database values. Selecting a card may open the corresponding filtered records when appropriate.

## 3. Revenue Analytics and Charts

The dashboard must include charts to help admins understand the facility's revenue and rental activity.

### A. Revenue Over Time
- Display revenue collected over time.
- Support daily, weekly, monthly, and yearly views.
- Allow admins to identify revenue trends.
- Use actual payment dates when grouping revenue.

### B. Payment Status Distribution
Display the breakdown of:
- Fully Paid
- Partially Paid
- Unpaid
- Overdue

The chart must use the current payment status of tenant rental records.

### C. Revenue by Vehicle Type
Display the total revenue collected from:
- 2-Wheeled Vehicles
- 3-Wheeled Vehicles
- 4-Wheeled Vehicles

This helps identify which vehicle type contributes the most revenue.

### D. Rental Plan Distribution
Display the number of tenants under each rental plan:
- Daily
- Weekly (7 Days)
- Monthly (30 Days)

### E. Parking Space Occupancy
Display the current parking space usage, including:
- Occupied Capacity
- Available Capacity
- Total Parking Spaces
- Overall Occupancy Rate

Also display available capacity based on vehicle type:
- Available spaces for 2-wheeled vehicles.
- Available spaces for 3-wheeled vehicles.
- Available spaces for 4-wheeled vehicles.

The system must calculate availability using the actual remaining capacity of each parking space and the capacity requirements of each vehicle type.

For example, a parking space with 2 remaining capacity units can accommodate two 2-wheeled vehicles or one 3-wheeled vehicle, but not one 4-wheeled vehicle.

**Important:** Available capacity must not be calculated by simply counting empty parking spaces. The system must consider the remaining capacity of every space.

## 4. Daily Payment Checklist

The system must provide a payment tracking feature that allows Admin and Super Admin users to monitor whether tenants have paid according to their selected rental plan.

This feature is called the **Daily Payment Checklist**.

### How It Works

The system must generate payment indicators based on the tenant's rental plan.

Examples:

- **7-Day Plan:** Display 7 payment indicators, one for each day.
- **30-Day Plan:** Display 30 payment indicators, one for each day.
- **Daily Plan:** Display the applicable daily payment period.

Each indicator must have two possible states:

- **Paid (✓):** The payment for that day has been received and recorded.
- **Unpaid (✗):** The payment for that day has not yet been received.

### Admin Actions

Both Admin and Super Admin users must be able to:
- Mark a payment day as Paid.
- Mark a payment day as Unpaid when correcting an incorrectly recorded payment, subject to the system's payment correction rules.
- View the payment date and time.
- View the amount expected for each day.
- View the amount actually paid.
- View the payment method.
- See which admin recorded or updated the payment.

### Important Rules
- Each indicator must correspond to an actual rental day.
- A checkmark must only be recorded when a payment has been successfully received and verified.
- Marking a day as Paid must create or reference an actual payment record.
- Marking a day as Unpaid must not silently delete an existing payment record.
- Payment corrections must be recorded in the audit log.
- The system must prevent duplicate payments for the same rental obligation.
- The checklist must update the tenant's total paid amount and outstanding balance.
- The checklist must follow the tenant's actual rental start and expiration dates.

**Important:** The checklist is a payment tracking interface, not a replacement for the payment records. Every payment must still have its own database record.

## 5. Past Tenants Records

The system must maintain a separate section for Past Tenants.

Past tenants are individuals whose rental arrangements have ended and who no longer occupy a parking space.

This includes tenants who:
- Completed their rental period and did not renew.
- Became overdue and were removed from their assigned parking space.
- Voluntarily stopped renting.
- Were removed from active tenant records by an authorized admin.

### Past Tenant Information

The Past Tenants section must retain:

- Full Name
- Address
- Contact Number
- Plate Number
- Vehicle Type
- Previous Parking Space
- Rental Plan
- Rental Start Date
- Rental Expiration Date
- Total Rental Fee
- Total Amount Paid
- Outstanding Balance
- Payment History
- Date Marked as Past Tenant
- Reason for Removal

### Past Tenant Rules
- Past tenants must no longer occupy a parking space.
- Their previous parking space must become available for other tenants.
- Their tenant and payment history must remain stored in the database.
- Past tenant records must not be permanently deleted during normal tenant removal.
- Admin and Super Admin users must be able to view past tenant records.
- Past tenant records must support searching and filtering.
- Past tenant records must remain available for revenue reports and historical analytics.

### Important Distinction

Removing a tenant from active occupancy must not mean deleting their historical record.

For example, when an overdue tenant is removed from their parking space:
1. Their active occupancy must end.
2. Their parking space capacity must be released.
3. Their tenant record must be moved to Past Tenants.
4. Their outstanding balance must remain recorded.
5. Their previous payment history must remain accessible.

## 6. Payment History

The system must provide a complete record of payments made by current and past tenants.

Each payment record must include:
- Tenant Name
- Payment Amount
- Payment Method
- Payment Date
- Payment Time
- Related Rental Period or Payment Day
- Payment Status
- Recorded By

### Payment History Features
- Search by tenant name or plate number.
- Filter by payment date.
- Filter by vehicle type.
- Filter by rental plan.
- Filter by payment method.
- Filter by payment status.
- View payment details.
- Access payment history of both active and past tenants.

Payment records must not be removed simply because a tenant is no longer active.

## 7. Tenant and Payment Filters

The dashboard must provide filters to make records easier to review.

Suggested filters:
- Date Range
- Tenant Status: Active, Past Tenant, Overdue
- Payment Status: Paid, Partially Paid, Unpaid, Overdue
- Vehicle Type: 2-Wheeled, 3-Wheeled, 4-Wheeled
- Rental Plan: Daily, Weekly, Monthly

Filters must be combinable and must update the displayed records and analytics accordingly.

Provide a clear option to reset all filters.

## 8. Reports and Data Export

The system should allow Admin and Super Admin users to generate and export reports.

Suggested reports:
- Daily Revenue Report
- Weekly Revenue Report
- Monthly Revenue Report
- Yearly Revenue Report
- Unpaid and Overdue Payments Report
- Payment History Report
- Active and Past Tenants Report
- Vehicle Type Distribution Report
- Parking Space Occupancy Report

Reports must use actual database records and respect the selected date range and filters.

## 9. Security and Permissions

Both Admin and Super Admin users can access Revenue and Analytics.

Both roles can:
- View revenue summaries.
- View analytics and charts.
- View active and past tenant records.
- View payment history.
- Update the Daily Payment Checklist.
- Generate reports.

The backend must enforce authentication and authorization for all related actions.

Payment corrections and changes to payment status must be recorded in the audit logs, including:
- Admin ID
- Tenant ID
- Previous payment status
- New payment status
- Date and time of the change
- Reason for correction, when applicable

## 10. Technical Requirements

- Follow the existing project architecture and coding standards.
- Inspect the existing database structure before implementation.
- Reuse existing tenant, rental, payment, and parking space records.
- Do not create duplicate tables or fields without checking the current implementation.
- Calculate revenue using actual successful and verified payment records.
- Do not count unpaid balances as collected revenue.
- Keep historical payment records even after a tenant becomes inactive.
- Use backend calculations as the source of truth.
- Use database transactions for payment updates and related changes.
- Prevent duplicate payment records and conflicting updates.
- Ensure charts and summary cards use consistent data.
- Provide loading, empty, success, and error states.
- Avoid unnecessary full page reloads.

## 11. Non-Negotiable Requirements

- Display revenue, paid, unpaid, and overdue summaries.
- Include charts for revenue trends and payment distribution.
- Show revenue breakdown by vehicle type and rental plan.
- Display current parking occupancy and available capacity by vehicle type.
- Maintain Past Tenants records even after they stop occupying a parking space.
- Preserve historical tenant and payment information.
- Provide a Daily Payment Checklist based on the tenant's rental plan.
- Allow both Admin and Super Admin to update payment indicators.
- Every payment must have an actual payment record with its date and time.
- Payment corrections must be traceable.
- Unpaid balances must remain recorded even after a tenant becomes a Past Tenant.
- All analytics must be based on actual database records, not hardcoded or sample values.