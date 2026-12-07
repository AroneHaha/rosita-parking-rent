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
  payments: Payment[]; // amount paid and balance are always worked out from these
};

// One payment covers one or more rental days (day 1 = start date). A voided payment stays in the history.
export type Payment = {
  id: number;
  days: number[];
  amount: number;
  method: string;
  paidAt: string; // ISO date and time
  recordedBy: string;
  voided: { at: string; reason: string } | null;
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

// Money is added in centavos so ₱33.33 + ₱33.33 + ... never drifts.
function toPesos(centavos: number) {
  return centavos / 100;
}

export function sumPesos(amounts: number[]) {
  return toPesos(amounts.reduce((sum, a) => sum + Math.round(a * 100), 0));
}

export function amountPaid(tenant: Pick<Tenant, "payments">) {
  return sumPesos(tenant.payments.filter((p) => !p.voided).map((p) => p.amount));
}

export function balance(tenant: Pick<Tenant, "fee" | "payments">) {
  return Math.max(sumPesos([tenant.fee, -amountPaid(tenant)]), 0);
}

// The fee split across the rental days. Centavos that don't divide evenly go on the last day, so the days add up to the fee.
export function dayAmounts(fee: number, plan: Plan): number[] {
  const days = PLAN_DAYS[plan];
  const total = Math.round(fee * 100);
  const each = Math.floor(total / days);
  return Array.from({ length: days }, (_, i) => toPesos(i === days - 1 ? total - each * (days - 1) : each));
}

export function dayDate(startDate: string, day: number) {
  return addDays(startDate, day - 1);
}

export function paidDays(tenant: Pick<Tenant, "payments">) {
  return new Set(tenant.payments.filter((p) => !p.voided).flatMap((p) => p.days));
}

export function lastPayment(tenant: Pick<Tenant, "payments">) {
  return tenant.payments.filter((p) => !p.voided).at(-1) ?? null;
}

// "Days 1–3, 5" / "Day 4"
export function formatDays(days: number[]) {
  const sorted = [...days].sort((a, b) => a - b);
  const parts: string[] = [];
  for (let i = 0; i < sorted.length; i++) {
    const from = sorted[i];
    while (sorted[i + 1] === sorted[i] + 1) i++;
    parts.push(from === sorted[i] ? `${from}` : `${from}–${sorted[i]}`);
  }
  return `${sorted.length === 1 ? "Day" : "Days"} ${parts.join(", ")}`;
}

export function formatDateTime(iso: string) {
  return new Date(iso).toLocaleString("en-PH", { month: "short", day: "numeric", year: "numeric", hour: "numeric", minute: "2-digit" });
}

function nextPaymentId(tenant: Pick<Tenant, "payments">) {
  return Math.max(0, ...tenant.payments.map((p) => p.id)) + 1;
}

// Records one payment for the chosen unpaid days. The amount is always the days' share of the fee, never typed in.
// Returns an error message instead when the days are invalid or already paid (e.g. a second click or stale screen).
export function recordPayment(tenant: Tenant, days: number[], method: string, paidAt: string, recordedBy: string): Tenant | string {
  const unique = [...new Set(days)].sort((a, b) => a - b);
  const total = PLAN_DAYS[tenant.plan];
  if (unique.length === 0) return "Select at least one unpaid day.";
  if (unique.some((d) => !Number.isInteger(d) || d < 1 || d > total)) return "One of the selected days is not part of this rental.";
  if (!method) return "Choose the payment method.";
  const paid = paidDays(tenant);
  const already = unique.filter((d) => paid.has(d));
  if (already.length) return `${formatDays(already)} ${already.length === 1 ? "is" : "are"} already paid.`;
  const shares = dayAmounts(tenant.fee, tenant.plan);
  const payment: Payment = { id: nextPaymentId(tenant), days: unique, amount: sumPesos(unique.map((d) => shares[d - 1])), method, paidAt, recordedBy, voided: null };
  return { ...tenant, payments: [...tenant.payments, payment] };
}

// Marks a payment's days unpaid again by voiding the payment; the record and the reason stay in the history.
export function voidPayment(tenant: Tenant, paymentId: number, reason: string, at: string): Tenant | string {
  const trimmed = reason.trim();
  if (!trimmed) return "Enter the reason for the correction.";
  if (trimmed.length > MAX_REASON) return `Keep the reason under ${MAX_REASON} characters.`;
  const payment = tenant.payments.find((p) => p.id === paymentId);
  if (!payment || payment.voided) return "This payment was already marked unpaid.";
  return { ...tenant, payments: tenant.payments.map((p) => (p.id === paymentId ? { ...p, voided: { at, reason: trimmed } } : p)) };
}

export const MAX_REASON = 255;

// The first payment saved with a new or renewed rental: upfront covers every day, pay daily covers the first days paid now.
export function initialPayments(summary: RentalSummary, method: string, paidAt: string, recordedBy: string): Payment[] {
  if (summary.payDays === 0) return [];
  const days = Array.from({ length: summary.payDays }, (_, i) => i + 1);
  return [{ id: 1, days, amount: summary.payNow, method, paidAt, recordedBy, voided: null }];
}

// The plan, start date and payment part of the add tenant and renew forms.
export type RentalValues = { plan: Plan | ""; startDate: string | null; arrangement: Arrangement | ""; paymentMethod: string; daysPaid: string };
export type RentalErrors = Partial<Record<"plan" | "startDate" | "arrangement" | "paymentMethod" | "daysPaid", string>>;
// payDays: how many days (from day 1) the first payment covers; payNow: their share of the fee.
export type RentalSummary = { start: string | null; fee: number | null; expiration: string | null; payDays: number; payNow: number; perDay: number[] };

// Fee, dates and amount paid now; a null means a choice is still missing.
export function rentalSummary(values: RentalValues, vehicleType: VehicleType | "", fallbackStart: string | null): RentalSummary {
  const start = values.startDate ?? fallbackStart;
  const fee = vehicleType && values.plan ? RATES[vehicleType][values.plan] : null;
  const expiration = start && values.plan ? addDays(start, PLAN_DAYS[values.plan]) : null;
  const perDay = fee !== null && values.plan ? dayAmounts(fee, values.plan) : [];
  const typed = Number(values.daysPaid);
  const validDays = Number.isInteger(typed) && typed >= 0 && typed <= perDay.length ? typed : 0;
  const payDays = values.arrangement === "upfront" ? perDay.length : values.arrangement === "daily" ? validDays : 0;
  return { start, fee, expiration, payDays, payNow: sumPesos(perDay.slice(0, payDays)), perDay };
}

// Keys come out in form order, so the first one is the field to focus.
export function validateRental(values: RentalValues, summary: RentalSummary): RentalErrors {
  const found: RentalErrors = {};
  if (!values.plan) found.plan = "Choose a rental plan.";
  if (!summary.start) found.startDate = "Pick the start date.";
  if (!values.arrangement) found.arrangement = "Choose how the tenant will pay.";
  if (values.arrangement === "daily" && values.daysPaid.trim()) {
    const days = Number(values.daysPaid);
    const max = summary.perDay.length;
    if (!Number.isInteger(days) || days < 0 || (max > 0 && days > max)) {
      found.daysPaid = max ? `Enter a whole number of days from 0 to ${max}.` : "Enter a whole number of days.";
    }
  }
  if (summary.payNow > 0 && !values.paymentMethod) found.paymentMethod = "Choose the payment method.";
  return found;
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
  return `₱${amount.toLocaleString("en-PH", { minimumFractionDigits: Number.isInteger(amount) ? 0 : 2, maximumFractionDigits: 2 })}`;
}

export function formatDate(iso: string) {
  return new Date(toUTC(iso)).toLocaleDateString("en-PH", { month: "short", day: "numeric", year: "numeric", timeZone: "UTC" });
}

type Sample = [string, string, string, string, VehicleType, string, number, Plan, number, Arrangement, number | "full"];

// shortcut: hardcoded sample tenants so the screens can be reviewed without a backend; remove once the tenants API exists.
// Fields: first name, surname, address, contact, vehicle, plate, space, plan, days until expiry, arrangement, amount paid.
// "full" is one payment on the start date; a number is paid one day at a time, each on its own day.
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
    const startDate = addDays(expirationDate, -PLAN_DAYS[plan]);
    const method = PAYMENT_METHODS[i % PAYMENT_METHODS.length];
    const shares = dayAmounts(fee, plan);
    const at = (day: number) => `${dayDate(startDate, day)}T09:${String(10 + day).padStart(2, "0")}:00`;
    let payments: Payment[];
    if (paid === "full") {
      const paidOn = startDate <= today ? startDate : today; // a rental starting soon was paid today, not in the future
      payments = [{ id: 1, days: shares.map((_, d) => d + 1), amount: fee, method, paidAt: `${paidOn}T09:11:00`, recordedBy: "Admin", voided: null }];
    } else {
      const count = shares.findIndex((_, d) => sumPesos(shares.slice(0, d + 1)) > paid);
      payments = Array.from({ length: count === -1 ? shares.length : count }, (_, d) => ({ id: d + 1, days: [d + 1], amount: shares[d], method, paidAt: at(d + 1), recordedBy: "Admin", voided: null }));
    }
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
      startDate,
      expirationDate,
      fee,
      arrangement,
      payments,
    };
  });
}
