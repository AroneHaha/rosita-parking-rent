// Run with: node --test lib/tenants.test.mts
import assert from "node:assert/strict";
import { test } from "node:test";
import { addDays, daysLeft, filterTenants, isValidContact, renewalStatus, sampleTenants, usedUnits, SPACE_CAPACITY } from "./tenants.ts";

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
