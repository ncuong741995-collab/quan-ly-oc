import test from "node:test";
import assert from "node:assert/strict";
import { dateBoundary, searchTerm, nextStatuses, pageNumber, moneyField } from "../lib/operations.ts";

test("inclusive end date covers the whole day in Vietnam", () => {
  assert.equal(dateBoundary("2026-01-01", true), "2026-01-01T17:00:00.000Z");
  assert.equal(dateBoundary("2026-01-01"), "2025-12-31T17:00:00.000Z");
  assert.equal(dateBoundary("2026-02-30"), null);
});
test("bounds page and protects PostgREST filter syntax", () => {
  assert.equal(pageNumber("-2"), 1);
  assert.equal(pageNumber("1.9"), 1);
  assert.equal(pageNumber("4"), 4);
  assert.equal(searchTerm('Ốc,()_*%'), "Ốc");
});
test("terminal orders have no available transitions", () => {
  assert.deepEqual(nextStatuses("cancelled"), []);
  assert.deepEqual(nextStatuses("completed"), []);
  assert.deepEqual(nextStatuses("shipping"), ["completed", "cancelled"]);
});
test("money fields accept zero and reject decimal, negative or missing value", () => {
  assert.equal(moneyField("0"), 0);
  for (const value of ["", "-2", "0.1", "1e2", "9999999999999"]) assert.equal(moneyField(value), null);
});
