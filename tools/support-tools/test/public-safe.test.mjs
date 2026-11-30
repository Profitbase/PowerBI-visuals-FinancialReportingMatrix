import { test } from "node:test";
import assert from "node:assert/strict";
import { findSensitive } from "../src/public-safe.mjs";

const kinds = (text) => findSensitive(text).map((f) => f.kind);

test("finds customer emails but allows the public support address", () => {
  assert.deepEqual(kinds("Write to ola.nordmann@example.com"), ["email"]);
  assert.deepEqual(kinds("Write to pbi.visuals@profitbase.com"), []);
});

test("finds phone numbers but not dates or versions", () => {
  assert.deepEqual(kinds("Call +47 912 34 567"), ["phone"]);
  assert.deepEqual(kinds("Fixed on 2025-03-12 in 4.0.1"), []);
});

test("finds invoice and order numbers in several languages", () => {
  assert.deepEqual(kinds("Invoice no. 20231145"), ["invoice-or-order"]);
  assert.deepEqual(kinds("Faktura 88812"), ["invoice-or-order"]);
  assert.deepEqual(kinds("Rechnung Nr. INV-2024-0042"), ["invoice-or-order"]);
});

test("finds amounts with a currency", () => {
  assert.deepEqual(kinds("We refunded 1 250 NOK"), ["amount"]);
  assert.deepEqual(kinds("Price €499 per year"), ["amount"]);
});

test("finds license-key-like strings", () => {
  assert.deepEqual(kinds("Key ABCDE-12345-FGHIJ-67890"), ["license-key"]);
});

test("reports the line number", () => {
  const [f] = findSensitive("ok line\nmail me: a@example.com");
  assert.deepEqual(f, { kind: "email", match: "a@example.com", line: 2 });
});

test("plain policy text is clean", () => {
  assert.deepEqual(findSensitive("A Premium license is per tenant. Renewals are yearly."), []);
  assert.deepEqual(findSensitive("As we said, the visual is per tenant."), []);
});

test("finds tenant GUIDs", () => {
  assert.deepEqual(kinds("Tenant a1b2c3d4-e5f6-47a8-b9c0-d1e2f3a4b5c6"), ["guid"]);
});

test("finds Norwegian and other price forms", () => {
  assert.deepEqual(kinds("Pris kr 1 200,-"), ["amount"]);
  assert.deepEqual(kinds("Det koster 4990,- kr"), ["amount"]);
  assert.deepEqual(kinds("Price CHF 1200"), ["amount"]);
  assert.deepEqual(kinds("It was 499 dollars"), ["amount"]);
  assert.deepEqual(kinds("Kosten 1.200 Euro"), ["amount"]);
});

test("finds compound invoice, order and customer number labels", () => {
  assert.deepEqual(kinds("Fakturanr. 12345"), ["invoice-or-order"]);
  assert.deepEqual(kinds("Rechnungsnummer 778899"), ["invoice-or-order"]);
  assert.deepEqual(kinds("Ordrenummer 55501"), ["invoice-or-order"]);
  assert.deepEqual(kinds("Kundenummer 4711"), ["invoice-or-order"]);
  assert.deepEqual(kinds("customer number 4711"), ["invoice-or-order"]);
});

test("finds company names with a legal suffix, but not our own", () => {
  assert.deepEqual(kinds("Thanks to Acme Consulting AS for the report"), ["company"]);
  assert.deepEqual(kinds("Nordic Data GmbH asked again"), ["company"]);
  assert.deepEqual(kinds("Profitbase AS sells the visual"), []);
});
