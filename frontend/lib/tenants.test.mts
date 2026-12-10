// Run with: node --test lib/tenants.test.mts
import assert from "node:assert/strict";
import { test } from "node:test";
import { addDays, amountPaid, lotAlert, overdueAmount, overdueDays, balance, dayAmounts, daysLeft, filterTenants, formatDays, formatPeso, initialPayments, isValidContact, closePlacement, filterPlacements, moveTenant, openPlacement, samplePlacements, sortPlacements, stayText, paidDays, recordPayment, rentalSummary, renewalStatus, sampleTenants, spaceLabel, spaceStatus, unitsText, usedUnits, validateRental, voidPayment, SPACE_CAPACITY, type RentalValues, type Tenant } from "./tenants.ts";

const today = "2026-12-07";
const tenants = sampleTenants(today);
const names = (query: string) => filterTenants(tenants, { query, status: null, vehicle: null }, today).map((t) => t.surname);

test("search follows the tenants-list.md examples", () => {
  assert.deepEqual(names("Dela Cruz"), ["Dela Cruz"]);
  assert.deepEqual(names("  Juan  "), ["Dela Cruz"]);
  assert.deepEqual(names("Juan   Dela Cruz"), ["Dela Cruz"]);
  assert.deepEqual(names("MARIA"), ["Santos"]);
  assert.deepEqual(names("0917"), ["Dela Cruz"]);
  assert.deepEqual(names("09171234567"), ["Dela Cruz"]);
  assert.equal(names("").length, tenants.length);
  assert.deepEqual(names("nobody"), []);
});

test("renewal status boundaries", () => {
  assert.equal(renewalStatus(8), "active");
  assert.equal(renewalStatus(7), "soon");
  assert.equal(renewalStatus(0), "soon");
  assert.equal(renewalStatus(-1), "expired");
});

test("dates", () => {
  assert.equal(addDays("2026-12-30", 3), "2027-01-02");
  assert.equal(daysLeft("2026-12-10", today), 3);
  assert.equal(daysLeft("2026-12-05", today), -2);
});

test("filters combine with search", () => {
  const result = filterTenants(tenants, { query: "", status: "expired", vehicle: "4" }, today);
  assert.deepEqual(result.map((t) => t.surname), ["Villanueva"]);
});

test("sample data never overfills a space", () => {
  for (let space = 1; space <= 16; space++) assert.ok(usedUnits(space, tenants) <= SPACE_CAPACITY, `space ${space}`);
});

test("space names, status and units", () => {
  assert.equal(spaceLabel(1), "Space A1");
  assert.equal(spaceLabel(11), "Space B6");
  assert.equal(spaceLabel(16), "Space C5");
  assert.deepEqual([0, 2, 4].map(spaceStatus), ["available", "partial", "full"]);
  assert.equal(unitsText(3), "3 / 4 units, 1 left");
});

test("moving a vehicle follows the capacity rules", () => {
  const id = (surname: string) => (tenants.find((t) => t.surname === surname) as Tenant).id;
  const move = (list: Tenant[], surname: string, to: number) => moveTenant(list, id(surname), to);
  const apply = (list: Tenant[], moved: Tenant | string) => {
    assert.ok(typeof moved !== "string", moved as string);
    return list.map((t) => (t.id === moved.id ? moved : t));
  };

  // Space 1 holds a car (full); space 2 holds three motorcycles (1 left); space 6 holds two motorcycles; space 10 is empty.
  assert.equal(move(tenants, "Santos", 1), "Space A1 is full.");
  assert.match(move(tenants, "Dela Cruz", 2) as string, /1 unit left; a 4-Wheeled vehicle needs 4/);
  assert.match(move(tenants, "Reyes", 2) as string, /needs 2/);
  assert.equal((move(tenants, "Dela Cruz", 10) as Tenant).space, 10);

  // 3-wheeled + 2 two-wheeled is valid and then full.
  const afterTrike = apply(tenants, move(tenants, "Reyes", 6));
  assert.equal(usedUnits(6, afterTrike), 4);
  assert.equal(move(afterTrike, "Santos", 6), "Space B1 is full.");
  // The space it left shows the vacancy.
  assert.equal(usedUnits(3, afterTrike), 2);

  // 3 two-wheeled + 1 two-wheeled is valid.
  assert.equal(usedUnits(2, apply(tenants, move(tenants, "Castillo", 2))), 4);

  assert.match(move(tenants, "Santos", 2) as string, /already in Space A2/);
  assert.equal(move(tenants, "Santos", 17), "Choose a parking space.");
  assert.equal(moveTenant(tenants, 999, 10), "This tenant no longer exists.");
});

test("contact numbers", () => {
  assert.ok(isValidContact("0917 123 4567"));
  assert.ok(isValidContact("+639171234567"));
  assert.ok(!isValidContact("12345"));
});

test("rental summary and checks", () => {
  const empty: RentalValues = { plan: "", startDate: null, arrangement: "", paymentMethod: "", daysPaid: "" };
  assert.deepEqual(Object.keys(validateRental(empty, rentalSummary(empty, "4", null))), ["plan", "startDate", "arrangement"]);

  const weekly: RentalValues = { ...empty, plan: "weekly", startDate: "2026-12-30", arrangement: "upfront" };
  const s = rentalSummary(weekly, "4", today);
  assert.equal(s.expiration, "2027-01-06");
  assert.equal(s.payNow, 770);
  assert.equal(s.payDays, 7);
  assert.deepEqual(Object.keys(validateRental(weekly, s)), ["paymentMethod"]);
  assert.deepEqual(validateRental({ ...weekly, paymentMethod: "Cash" }, s), {});

  // Pay daily: optional number of days paid now, 0 to the plan's days; no method needed when nothing is paid.
  const daily: RentalValues = { ...weekly, arrangement: "daily" };
  assert.deepEqual(validateRental(daily, rentalSummary(daily, "4", today)), {});
  const three = { ...daily, daysPaid: "3" };
  assert.equal(rentalSummary(three, "4", today).payNow, 330);
  for (const bad of ["8", "1.5", "-1"]) {
    const v = { ...daily, daysPaid: bad, paymentMethod: "Cash" };
    assert.ok(validateRental(v, rentalSummary(v, "4", today)).daysPaid, bad);
  }
  assert.equal(rentalSummary({ ...empty, plan: "daily" }, "2", today).start, today);
});

test("fee split per day adds up to the fee", () => {
  assert.deepEqual(dayAmounts(770, "weekly"), [110, 110, 110, 110, 110, 110, 110]);
  const monthly = dayAmounts(1000, "monthly");
  assert.equal(monthly[0], 33.33);
  assert.equal(monthly[29], 33.43);
  assert.equal(Math.round(monthly.reduce((a, b) => a + b, 0) * 100), 100000);
  assert.equal(formatPeso(33.3), "₱33.30");
  assert.equal(formatPeso(1500), "₱1,500");
  assert.equal(formatDays([5, 1, 2, 3]), "Days 1–3, 5");
  assert.equal(formatDays([4]), "Day 4");
});

test("sample balances: full, part paid daily, unpaid", () => {
  const byName = (surname: string) => tenants.find((t) => t.surname === surname) as Tenant;
  assert.equal(balance(byName("Dela Cruz")), 0);
  assert.equal(amountPaid(byName("Santos")), 140); // 4 days of ₱35
  assert.equal(amountPaid(byName("Navarro")), 900); // 18 days of ₱50
  assert.equal(balance(byName("Reyes")), 1500);
});

test("record and void payments", () => {
  const reyes = tenants.find((t) => t.surname === "Reyes") as Tenant; // monthly 3-wheeled, nothing paid
  const at = "2026-12-07T10:00:00";
  const once = recordPayment(reyes, [3, 1, 2, 2], "Cash", at, "Admin");
  assert.ok(typeof once !== "string");
  assert.deepEqual(once.payments[0].days, [1, 2, 3]);
  assert.equal(once.payments[0].amount, 150);
  assert.equal(balance(once), 1350);

  // No paying the same day twice, no days outside the rental, method required.
  assert.match(recordPayment(once, [3, 4], "Cash", at, "Admin") as string, /Day 3 is already paid/);
  assert.equal(typeof recordPayment(once, [31], "Cash", at, "Admin"), "string");
  assert.equal(typeof recordPayment(once, [4], "", at, "Admin"), "string");
  assert.equal(typeof recordPayment(once, [], "Cash", at, "Admin"), "string");

  // Marking unpaid voids the payment but keeps it; a reason is required; can't void twice.
  assert.equal(typeof voidPayment(once, 1, "  ", at), "string");
  const undone = voidPayment(once, 1, "Wrong tenant", at);
  assert.ok(typeof undone !== "string");
  assert.equal(undone.payments.length, 1);
  assert.equal(paidDays(undone).size, 0);
  assert.equal(balance(undone), 1500);
  assert.equal(typeof voidPayment(undone, 1, "Again", at), "string");
});

test("first payment saved with a new or renewed rental", () => {
  const base: RentalValues = { plan: "weekly", startDate: "2026-12-07", arrangement: "upfront", paymentMethod: "Cash", daysPaid: "" };
  const at = "2026-12-07T10:00:00";
  const upfront = initialPayments(rentalSummary(base, "4", today), "Cash", at, "Admin");
  assert.deepEqual(upfront.map((p) => [p.days.length, p.amount]), [[7, 770]]);
  const daily = initialPayments(rentalSummary({ ...base, arrangement: "daily", daysPaid: "2" }, "4", today), "Cash", at, "Admin");
  assert.deepEqual(daily.map((p) => [p.days, p.amount]), [[[1, 2], 220]]);
  assert.deepEqual(initialPayments(rentalSummary({ ...base, arrangement: "daily" }, "4", today), "", at, "Admin"), []);
  assert.deepEqual(initialPayments(rentalSummary({ ...base, arrangement: "later" }, "4", today), "", at, "Admin"), []);
});

test("space history: one current stay per tenant, moves and leaving close it", () => {
  const history = samplePlacements(tenants, today);
  for (const t of tenants) assert.deepEqual(history.filter((p) => p.tenantId === t.id && !p.to).map((p) => p.space), [t.space], t.surname);

  const santos = tenants.find((t) => t.surname === "Santos") as Tenant;
  const moved = openPlacement(closePlacement(history, santos.id, today, 10), { ...santos, space: 10 }, today);
  const mine = moved.filter((p) => p.tenantId === santos.id);
  assert.deepEqual(mine.map((p) => [p.space, p.to, p.movedTo]), [[11, "2026-11-17", 2], [2, today, 10], [10, null, null]]);

  const left = closePlacement(moved, santos.id, today);
  assert.ok(left.filter((p) => p.tenantId === santos.id).every((p) => p.to));
  assert.equal(left.filter((p) => p.tenantId === santos.id).at(-1)?.movedTo, null);

  const sorted = sortPlacements(left);
  assert.equal(sorted[0].to, null); // current stays first
  assert.equal(stayText({ from: "2026-12-01", to: null }), "Since Dec 1, 2026");
  assert.equal(stayText({ from: "2026-12-01", to: "2026-12-11" }), "Dec 1, 2026 – Dec 11, 2026, 10 days");
});

test("history filters: one day, a range, search and space", () => {
  const history = samplePlacements(tenants, today); // today = 2026-12-07
  const names = (f: Partial<Parameters<typeof filterPlacements>[1]>) =>
    filterPlacements(history, { space: null, query: "", from: null, to: null, ...f }, today).map((p) => p.name);

  // Pascual parked in A1 from 200 to 60 days ago (2026-05-21 to 2026-10-08).
  assert.ok(names({ from: "2026-06-01" }).includes("Pascual, Dan"));
  assert.ok(!names({ from: "2026-10-09" }).includes("Pascual, Dan")); // day after he left
  assert.ok(names({ from: "2026-10-08" }).includes("Pascual, Dan")); // the day he left still counts
  // A range overlapping the end of his stay finds him; one entirely after it doesn't.
  assert.ok(names({ from: "2026-10-01", to: "2026-11-01" }).includes("Pascual, Dan"));
  assert.ok(!names({ from: "2026-10-09", to: "2026-11-01" }).includes("Pascual, Dan"));
  // Current stays count up to today.
  assert.ok(names({ from: today }).includes("Dela Cruz, Juan"));

  assert.deepEqual(names({ query: "  pascual " }), ["Pascual, Dan"]);
  assert.deepEqual(names({ query: "NDA2468" }), ["Pascual, Dan"]);
  assert.deepEqual(names({ query: "nobody" }), []);
  assert.ok(names({ space: 1 }).every((n) => ["Pascual, Dan", "Dela Cruz, Juan"].includes(n)));
});

test("overdue days follow each payment arrangement's deadline", () => {
  const today = "2026-12-11";
  const byName = (surname: string) => sampleTenants(today).find((t) => t.surname === surname) as Tenant;
  assert.equal(overdueDays(byName("Reyes"), today).length, 30); // pay later, ended 2 days ago, nothing paid
  assert.equal(overdueAmount(byName("Reyes"), today), 1500);
  assert.deepEqual(overdueDays(byName("Navarro"), today), Array.from({ length: 12 }, (_, i) => 19 + i)); // pay daily, 18 of 30 paid
  assert.equal(overdueAmount(byName("Navarro"), today), 600);
  assert.deepEqual(overdueDays(byName("Santos"), today), []); // pay daily, paid up to yesterday
  assert.deepEqual(overdueDays(byName("Castillo"), today), []); // today's day is not overdue yet
  assert.deepEqual(overdueDays(byName("Ramos"), today), []); // pay later, rental still running
  const upfront = { ...byName("Dela Cruz"), payments: [] };
  assert.equal(overdueDays(upfront, today).length, 30); // pay upfront is due on the start date
  assert.deepEqual(overdueDays({ ...upfront, startDate: today }, today), []);
});

test("lot alert: full, no room for a car, or none", () => {
  const car = (id: number, space: number) => ({ ...sampleTenants("2026-12-11")[0], id, space, vehicleType: "4" as const });
  const bike = (id: number, space: number) => ({ ...car(id, space), vehicleType: "2" as const });
  const cars = Array.from({ length: 16 }, (_, i) => car(i + 1, i + 1));
  assert.equal(lotAlert(cars), "full");
  assert.equal(lotAlert([...cars.slice(1), bike(99, 1)]), "no-car");
  assert.equal(lotAlert(cars.slice(1)), null);
  assert.equal(lotAlert([]), null);
});
