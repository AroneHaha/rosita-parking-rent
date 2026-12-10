# Parking Space Layout & Vehicle Placement

## 1. Overview

Implement a visual parking space management interface based on the provided reference image.

The purpose of this feature is to allow administrators to visually monitor all 16 parking spaces, identify their current occupants, and manage vehicle placements through a drag-and-drop interface.

**Important:** The provided image is a reference for the actual arrangement and placement of the parking spaces. The dimensions shown in the reference image are not the actual dimensions. All 16 parking spaces must have equal sizes in the implementation.

![Parking space layout reference](parking-space-layout-reference.png)

## 2. Parking Space Layout

- Display all 16 parking spaces following the arrangement and positioning shown in the reference image.
- All parking spaces must have equal dimensions.
- Maintain the same general placement, orientation, and arrangement as the reference.
- Each parking space has a unique name, as painted in the reference image: A1–A5, B1–B6, C1–C5 (shown as "Space A1" etc. on every page). Decided 2026-12-11, replacing "Space 01–16".
- The page is **Parking Spaces** in the sidebar (`/parking-spaces`). Clicking a space name shows its status and occupants; clicking a vehicle shows its tenant (§7) with a **Move to** picker that does the same move as dragging, for keyboards and small screens. On phones the lot scrolls sideways instead of shrinking.
- Clearly distinguish individual parking spaces.
- Display the current occupancy status of each space.
- The layout must remain readable and usable across different screen sizes.

### 2.1 Availability & Tenant Counts

The layout must show how many spaces are available and how many tenants are parked, both overall and per space.

**Summary (above the layout):**
- Total parking spaces (16).
- Available spaces: spaces with no vehicles.
- Partially occupied spaces: spaces with vehicles but remaining capacity.
- Full spaces: spaces with no remaining capacity (4 of 4 units used).
- Total tenants currently assigned to a space.

**Per parking space:**
- Number of tenants/vehicles in the space.
- Capacity used and remaining, in units (e.g. "3 / 4 units, 1 left").

Requirements:
- All counts must be computed from the actual tenant records in the database, not from the visual layout.
- Counts must update immediately after a successful vehicle move, for both the original and destination spaces.
- Show status as text labels (Available, Partially occupied, Full). Each status also has a colour (asked for on 2026-12-11): green = Available, amber = Partially occupied, red = Full. The colour is used for the painted lines of each space on the lot and the dot beside each group name in the Spaces panel. The text label is always shown too, so colour is never the only signal.
- While dragging, the space under the vehicle fills solid green with "Fits" or solid red with "No room".

## 3. Vehicle Icons

Implement custom vehicle icons to represent parked vehicles visually.

**Vehicle icons will be provided later.**

Requirements:
- All vehicle icons must use a top-down (bird's-eye) perspective.
- Provide separate icons for:
  - 2-wheeled vehicles (motorcycles).
  - 3-wheeled vehicles (tricycles).
  - 4-wheeled vehicles (cars).
- Icons must have transparent backgrounds.
- Icons must maintain consistent visual proportions and style.
- Icons must be properly scaled to fit inside their assigned parking spaces.
- Vehicle icons must be visually distinguishable from one another.
- Do not use temporary vehicle illustrations as the final icons once the provided assets are available.

## 4. Vehicle Placement

Vehicle icons must represent actual tenant records from the database.

Requirements:
- Each displayed vehicle must correspond to an existing tenant and their registered vehicle.
- Vehicle placement must reflect the tenant's actual assigned parking space.
- Display vehicles in their appropriate positions within each parking space.
- Automatically load existing vehicle placements when the page opens or refreshes.
- Mark each vehicle whose rental needs attention, using the same rule as the Tenants list: a red "!" when it has expired ("For renewal"), an amber clock when it expires within 7 days (0–7 days left). The mark is also on the vehicle's row in "Parked here now", its hover text and screen-reader label say why (e.g. "renews in 3 days"), and the Spaces panel shows a legend.
- Do not use hardcoded vehicle placements or dummy records in the production implementation.

## 5. Drag-and-Drop Functionality

Administrators must be able to drag vehicle icons between parking spaces.

### 5.1 Moving Vehicles

- Clicking and dragging a vehicle icon must allow it to be moved.
- Administrators must be able to move a vehicle from one parking space to another.
- The destination parking space must be visually highlighted while dragging.
- The system must validate the destination space before allowing the vehicle to be placed.
- Invalid placements must be rejected.
- Dropping a vehicle on a space with room opens a confirmation ("Move to Space B5?", who moves from where to where, and the space's units after the move). The vehicle stays in its old space until **Move** is pressed; Cancel, Esc or clicking outside keeps it there. A drop on a space without room shows the reason straight away, with no confirmation. The **Move to** picker in the panel needs no confirmation, since it already takes a button press.
- Once a vehicle is successfully moved, its assigned parking space must automatically update in the database.
- The interface must immediately reflect the updated placement after a successful operation.

### 5.2 Placement Validation

The system must enforce the existing parking capacity and vehicle combination rules.

Each parking space has a maximum capacity of 4 units:

| Vehicle Type | Capacity Used |
|---|---:|
| 2-wheeled | 1 unit |
| 3-wheeled | 2 units |
| 4-wheeled | 4 units |

Examples:
- 4-wheeled + any other vehicle = Invalid.
- 3-wheeled + 2 two-wheeled = Valid.
- 2-wheeled + 1 three-wheeled = Valid.
- 3 two-wheeled + 1 two-wheeled = Valid.
- 2 three-wheeled = Valid.

The backend must validate every placement before saving it. Frontend validation alone is not sufficient.

### 5.3 Moving Vehicles Between Occupied Spaces

- Moving a vehicle must consider the existing occupants of the destination space.
- The system must calculate the destination's remaining capacity before accepting the move.
- A vehicle must not be allowed to exceed the destination's capacity.
- The original parking space must automatically reflect the vacancy after a successful move.
- If the operation fails, the vehicle must remain assigned to its original space.

## 6. Automatic Tenant Information Synchronization

Vehicle placement must be directly connected to the tenant's actual database record.

When an administrator successfully moves a vehicle:

1. Identify the tenant associated with the selected vehicle.
2. Retrieve the tenant's current parking space assignment.
3. Validate the new destination.
4. Update the tenant's assigned parking space in the database.
5. Refresh the occupancy information of both the original and destination spaces.
6. Update the visual layout to reflect the new placement.

The system must never update only the visual position while leaving the database unchanged.

## 7. Vehicle Information

When selecting or clicking a vehicle icon, display its associated tenant information.

The information should include:
- Tenant's Full Name.
- Contact Number.
- Vehicle Type.
- Plate Number.
- Assigned Parking Space.
- Rental Plan.
- Rental Expiration Date.
- Renewal Status.

The displayed information must come from the actual tenant record.

When the tenant's rental has expired ("For renewal"), the panel also shows "Rental expired N days ago" and a **Remove tenant** button. It opens the Tenants page with that tenant's Remove confirmation already open (`/tenants?remove=<id>`, `tenants-list.md` §4.6); nothing is removed until it is confirmed there. Cancel closes it and stays on Tenants. Same permission as Remove in Tenants (Super Admin only once roles exist).

## 7A. Space History

The side panel has two tabs: **Spaces** and **History**.

- **Spaces** groups the spaces into Available (room for any vehicle), Partially occupied (shows units left) and Full. Selecting a space shows its status, a 4-block capacity bar, "Parked here now" (each vehicle as a row with its icon; select one for its tenant) and the last 3 people who parked there before ("Earlier in this space", with a **See all** link to the History tab). A trail at the top (All spaces › Space A2 › tenant) leads back.
- **History** lists every stay in a space: tenant name, vehicle and plate, from and to dates with the number of days, and how it ended: "Parked here now", "Moved to Space B5" or "No longer renting". Current stays come first, then past ones with the latest end first.
- Filters (combine freely; **Clear filters** resets them all; they are kept when switching tabs):
  - **Search** by name or plate (every word must match; spaces in the plate are ignored).
  - **Space** picker, or click a space on the map while the tab is open.
  - **Parked on** (date): shows every stay that covers that day, including the day the tenant moved or left.
  - **Until** (optional, needs Parked on first; can't be earlier): shows every stay that overlaps the range, even partly. A stay still going counts up to today. Picking a Parked on date after the Until date clears Until.
  - A line above the list says how many stays match, e.g. "11 stays parked between Dec 1, 2026 and Dec 5, 2026".
- The list scrolls inside the panel: 6 stays at first, then 6 more each time you scroll to the end, until "End of history".

A stay is recorded automatically:
- Adding a tenant starts a stay in their space from the rental start date.
- Moving a vehicle ends the stay in the old space and starts one in the new space, both dated the day of the move.
- Removing a tenant ends their stay; the record stays in the history with the tenant's name and plate as they were.

History records are never edited or deleted from this page.

## 8. Security & Permissions

- Both Super Admin and Admin accounts can view the parking layout.
- Both roles can move vehicles between valid parking spaces.
- All placement changes must be validated by the backend.
- Only authenticated administrators can modify vehicle placements.
- Record important placement changes in the audit logs.
- Audit records should identify the administrator who performed the action, the affected tenant, the previous space, the new space, and the timestamp.

## 9. Technical & Implementation Requirements

- Use the existing project architecture and libraries.
- Implement drag-and-drop using an appropriate library or the project's existing drag-and-drop solution.
- Maintain synchronization between the frontend and backend.
- Use database transactions when updating vehicle placements.
- Prevent conflicting updates when multiple administrators modify parking spaces simultaneously.
- Provide loading, success, and error feedback during placement changes.
- Avoid unnecessary full-page reloads.
- Preserve existing tenant information and rental records when changing parking assignments.

## 10. Non-Negotiable Rules

1. There are exactly 16 parking spaces.
2. All parking spaces must have equal dimensions.
3. Follow the actual arrangement and positioning from the provided reference image.
4. Vehicle icons must use a top-down perspective.
5. Vehicle icons must represent actual tenant records.
6. Vehicle placements must always reflect database assignments.
7. Dragging a vehicle must update its actual tenant parking space assignment.
8. Never allow invalid vehicle combinations or overcapacity.
9. Both Super Admin and Admin can manage vehicle placements.
10. Never treat a frontend-only placement change as a successful database update.

**Final Principle:** The parking layout is a visual representation of the actual parking records. Every vehicle shown must correspond to a real tenant, and every successful drag-and-drop operation must update the tenant's actual assigned parking space in the database.