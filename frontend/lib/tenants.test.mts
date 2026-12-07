// Run with: node --test lib/tenants.test.mts
import assert from "node:assert/strict";
import { test } from "node:test";
import { addDays, amountPaid, balance, dayAmounts, daysLeft, filterTenants, formatDays, formatPeso, initialPayments, isValidContact, paidDays, recordPayment, rentalSummary, renewalStatus, sampleTenants, usedUnits, validateRental, voidPayment, SPACE_CAPACITY, type RentalValues, type Tenant } from "./tenants.ts";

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
