// Tenant types, rates and pure helpers. No React and no "@/" imports, so the test file can run it with plain Node.

export type VehicleType = "2" | "3" | "4";
export type Plan = "daily" | "weekly" | "monthly";
export type Arrangement = "upfront" | "daily" | "later";
export type RenewalStatus = "active" | "soon" | "expired";

export type Tenant = {
  id: number;
  firstName: string;
  surname: string;
  address: string;
  contact: string;
  vehicleType: VehicleType;
  plate: string;
  space: number;
  plan: Plan;
  startDate: string; // YYYY-MM-DD
  expirationDate: string; // YYYY-MM-DD
  fee: number;
  arrangement: Arrangement;
  amountPaid: number;
  paymentMethod: string | null;
};

export const VEHICLE_LABELS: Record<VehicleType, string> = { "2": "2-Wheeled", "3": "3-Wheeled", "4": "4-Wheeled" };
export const PLAN_LABELS: Record<Plan, string> = { daily: "Daily", weekly: "Weekly", monthly: "Monthly" };
export const ARRANGEMENT_LABELS: Record<Arrangement, string> = { upfront: "Pay upfront", daily: "Pay daily", later: "Pay later" };
export const RENEWAL_LABELS: Record<RenewalStatus, string> = { active: "Active", soon: "7 days before renewal", expired: "For renewal" };

export const PLAN_DAYS: Record<Plan, number> = { daily: 1, weekly: 7, monthly: 30 };

// From docs/business/modules/tenants/new-tenant.md, section 3.
export const RATES: Record<VehicleType, Record<Plan, number>> = {
  "2": { daily: 40, weekly: 245, monthly: 1000 },
  "3": { daily: 60, weekly: 385, monthly: 1500 },
  "4": { daily: 120, weekly: 770, monthly: 3250 },
};

// Capacity units each vehicle uses; every space holds 4 units (space-service-rate.md).
export const UNITS: Record<VehicleType, number> = { "2": 1, "3": 2, "4": 4 };
export const SPACE_CAPACITY = 4;
export const SPACE_COUNT = 16;

// shortcut: the docs don't list payment methods yet; confirm the real list with the owner.
export const PAYMENT_METHODS = ["Cash", "GCash"];

// Philippine mobile number: 09XXXXXXXXX or +639XXXXXXXXX (spaces and dashes allowed).
export const CONTACT_PATTERN = /^(09|\+639)\d{9}$/;

export function isValidContact(contact: string) {
  return CONTACT_PATTERN.test(contact.replace(/[\s-]/g, ""));
}

export type TenantDetails = Pick<Tenant, "firstName" | "surname" | "address" | "contact" | "plate">;
export type DetailErrors = Partial<Record<keyof TenantDetails, string>>;

export const MAX_LENGTHS: Record<keyof TenantDetails, number> = { firstName: 100, surname: 100, address: 255, contact: 20, plate: 15 };

// Checks the fields shared by the New tenant form and the Edit modal. The backend must repeat these checks.
export function validateDetails(values: TenantDetails): DetailErrors {
  const errors: DetailErrors = {};
  if (!values.firstName.trim()) errors.firstName = "Enter the first name.";
  if (!values.surname.trim()) errors.surname = "Enter the surname.";
  if (!values.address.trim()) errors.address = "Enter the address.";
  if (!values.contact.trim()) errors.contact = "Enter the contact number.";
  else if (!isValidContact(values.contact)) errors.contact = "Enter a mobile number like 0917 123 4567.";
  if (!values.plate.trim()) errors.plate = "Enter the plate number.";
  return errors;
}

export function toISODate(date: Date) {
  const y = date.getFullYear();
  const m = String(date.getMonth() + 1).padStart(2, "0");
  const d = String(date.getDate()).padStart(2, "0");
  return `${y}-${m}-${d}`;
}

export function todayISO() {
  return toISODate(new Date());
}

function toUTC(iso: string) {
  const [y, m, d] = iso.split("-").map(Number);
  return Date.UTC(y, m - 1, d);
}

export function addDays(iso: string, days: number) {
  return new Date(toUTC(iso) + days * 86_400_000).toISOString().slice(0, 10);
}

export function daysLeft(expirationDate: string, today: string) {
  return Math.round((toUTC(expirationDate) - toUTC(today)) / 86_400_000);
}

export function renewalStatus(days: number): RenewalStatus {
  if (days < 0) return "expired";
  if (days <= 7) return "soon";
  return "active";
}

export function fullName(tenant: Pick<Tenant, "firstName" | "surname">) {
  return `${tenant.surname}, ${tenant.firstName}`;
}

export function balance(tenant: Pick<Tenant, "fee" | "amountPaid">) {
  return Math.max(tenant.fee - tenant.amountPaid, 0);
}

function normalize(text: string) {
  return text.trim().replace(/\s+/g, " ").toLowerCase();
}

// Every word of the query must appear in the first name, surname or contact number (digits-only also checked).
export function matchesSearch(tenant: Tenant, query: string) {
  const q = normalize(query);
  if (!q) return true;
  const haystack = `${normalize(`${tenant.firstName} ${tenant.surname} ${tenant.contact}`)} ${tenant.contact.replace(/\D/g, "")}`;
  return q.split(" ").every((word) => haystack.includes(word));
}

export type TenantFilters = { query: string; status: RenewalStatus | null; vehicle: VehicleType | null };

export function filterTenants(tenants: Tenant[], filters: TenantFilters, today: string) {
  return tenants.filter(
    (t) =>
      matchesSearch(t, filters.query) &&
      (!filters.status || renewalStatus(daysLeft(t.expirationDate, today)) === filters.status) &&
      (!filters.vehicle || t.vehicleType === filters.vehicle),
  );
}

export function usedUnits(space: number, tenants: Tenant[], excludeId?: number) {
  return tenants
    .filter((t) => t.space === space && t.id !== excludeId)
    .reduce((sum, t) => sum + UNITS[t.vehicleType], 0);
}

export function spaceLabel(space: number) {
  return `Space ${String(space).padStart(2, "0")}`;
}

export function formatPeso(amount: number) {
  return `₱${amount.toLocaleString("en-PH")}`;
}

export function formatDate(iso: string) {
  return new Date(toUTC(iso)).toLocaleDateString("en-PH", { month: "short", day: "numeric", year: "numeric", timeZone: "UTC" });
}

type Sample = [string, string, string, string, VehicleType, string, number, Plan, number, Arrangement, number | "full"];

// shortcut: hardcoded sample tenants so the screens can be reviewed without a backend; remove once the tenants API exists.
// Fields: first name, surname, address, contact, vehicle, plate, space, plan, days until expiry, arrangement, amount paid.
const SAMPLES: Sample[] = [
  ["Juan", "Dela Cruz", "12 Mabini St., Brgy. San Roque", "0917 123 4567", "4", "NBC 1234", 1, "monthly", 21, "upfront", "full"],
  ["Maria", "Santos", "45 Rizal Ave., Brgy. Poblacion", "0918 234 5678", "2", "123 ABC", 2, "weekly", 3, "daily", 140],
  ["Pedro", "Reyes", "8 Luna St., Brgy. Bagong Silang", "0927 345 6789", "3", "TRY 456", 3, "monthly", -2, "later", 0],
  ["Ana", "Garcia", "77 Bonifacio Rd., Brgy. Malanday", "0939 456 7890", "2", "456 DEF", 2, "daily", 0, "upfront", "full"],
  ["Jose", "Mendoza", "3 Aguinaldo St., Brgy. Santo Niño", "0945 567 8901", "4", "ABJ 7788", 4, "monthly", 12, "upfront", "full"],
  ["Liza", "Bautista", "19 Del Pilar St., Brgy. San Isidro", "0956 678 9012", "3", "TRK 321", 3, "weekly", 6, "upfront", "full"],
  ["Ramon", "Villanueva", "60 Quezon Blvd., Brgy. Maligaya", "0961 789 0123", "4", "DAE 5521", 5, "weekly", -5, "later", 0],
  ["Grace", "Aquino", "5 Burgos St., Brgy. Pag-asa", "0975 890 1234", "2", "789 GHI", 2, "monthly", 25, "upfront", "full"],
  ["Mark", "Castillo", "28 Lapu-Lapu St., Brgy. San Jose", "0908 901 2345", "2", "321 JKL", 6, "weekly", 1, "daily", 210],
  ["Joy", "Ramos", "91 Magsaysay Ave., Brgy. Bagumbayan", "0919 012 3456", "4", "NCA 9090", 7, "monthly", 15, "later", 0],
  ["Carlo", "Navarro", "14 Mabini St., Brgy. San Roque", "0920 135 7924", "3", "TRC 654", 8, "monthly", -1, "daily", 900],
  ["Rose", "Torres", "33 Rizal Ave., Brgy. Poblacion", "0932 246 8135", "2", "654 MNO", 6, "monthly", 28, "upfront", "full"],
  ["Allan", "Flores", "2 Jacinto St., Brgy. Malanday", "0947 357 9246", "4", "WQR 3141", 9, "weekly", 4, "upfront", "full"],
  ["Nina", "Gonzales", "50 Osmeña St., Brgy. Santo Niño", "0955 468 1357", "3", "TRA 987", 8, "weekly", 9, "upfront", "full"],
];

export function sampleTenants(today: string): Tenant[] {
  return SAMPLES.map(([firstName, surname, address, contact, vehicleType, plate, space, plan, days, arrangement, paid], i) => {
    const fee = RATES[vehicleType][plan];
    const expirationDate = addDays(today, days);
    const amountPaid = paid === "full" ? fee : paid;
    return {
      id: i + 1,
      firstName,
      surname,
      address,
      contact,
      vehicleType,
      plate,
      space,
      plan,
      startDate: addDays(expirationDate, -PLAN_DAYS[plan]),
      expirationDate,
      fee,
      arrangement,
      amountPaid,
      paymentMethod: amountPaid > 0 ? PAYMENT_METHODS[i % PAYMENT_METHODS.length] : null,
    };
  });
}
