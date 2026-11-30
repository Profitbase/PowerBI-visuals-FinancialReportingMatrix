import { test } from "node:test";
import assert from "node:assert/strict";
import { buildEntries, searchEntries } from "../src/doc-index.mjs";

const PATHS = [
  "documentation/user-docs/_index.md",
  "documentation/user-docs/how-to/activate-licensing-for-premium-features.md",
  "documentation/user-docs/how-to/show-row-grand-total.md",
  "documentation/user-docs/wiki-mirror/Home.md",
  "documentation/bugs-history/0141-grand-total-shows-0-zero.md",
  "documentation/bugs-history/0181-can-t-display-a-total-row.md",
  "documentation/code-docs/x.md",
];
const SUMMARIES = new Map([
  ["documentation/user-docs/how-to/activate-licensing-for-premium-features.md", "enter or remove a Premium license key; watermark behavior"],
  ["documentation/user-docs/how-to/show-row-grand-total.md", "switch on the row grand total"],
]);
const BUGS = new Map([
  ["documentation/bugs-history/0141-grand-total-shows-0-zero.md",
    { id: 141, created: "2020-08-20", stage: "eaze", features: "subtotals", resolution: "unresolved", symptom: "grand-total row renders 0.00" }],
  ["documentation/bugs-history/0181-can-t-display-a-total-row.md",
    { id: 181, created: "2024-02-01", stage: "eaze", features: "subtotals", resolution: "fixed", symptom: "a total row is not displayed" }],
]);

test("buildEntries keeps allowed pages, skips index files, attaches summaries and bug data", () => {
  const entries = buildEntries(PATHS, SUMMARIES, BUGS);
  assert.deepEqual(entries.map((e) => e.path), [
    "documentation/user-docs/how-to/activate-licensing-for-premium-features.md",
    "documentation/user-docs/how-to/show-row-grand-total.md",
    "documentation/bugs-history/0141-grand-total-shows-0-zero.md",
    "documentation/bugs-history/0181-can-t-display-a-total-row.md",
  ]);
  const bug = entries.find((e) => e.path.endsWith("0141-grand-total-shows-0-zero.md"));
  assert.deepEqual(bug, {
    area: "bugs-history",
    path: "documentation/bugs-history/0141-grand-total-shows-0-zero.md",
    summary: "#141 grand-total row renders 0.00",
    features: "subtotals",
    date: "2020-08-20",
    status: "unresolved",
  });
});

test("searchEntries matches phrases across hyphens and filters by area", () => {
  const entries = buildEntries(PATHS, SUMMARIES, BUGS);
  const all = searchEntries(entries, ["grand total"]);
  assert.deepEqual(all.map((h) => h.path).sort(), [
    "documentation/bugs-history/0141-grand-total-shows-0-zero.md",
    "documentation/user-docs/how-to/show-row-grand-total.md",
  ]);

  const bugsOnly = searchEntries(entries, ["grand total"], { area: "bugs-history" });
  assert.deepEqual(bugsOnly.map((h) => h.area), ["bugs-history"]);
});

test("searchEntries ranks file-name hits above summary-only hits", () => {
  const entries = buildEntries(PATHS, SUMMARIES, BUGS);
  const hits = searchEntries(entries, ["row"]);
  // 0141 mentions "row" only in its summary, the others in their file names
  assert.equal(hits.at(-1).path, "documentation/bugs-history/0141-grand-total-shows-0-zero.md");
  assert.ok(hits.at(-1).score < hits[0].score);
});

test("searchEntries breaks ties by newest date and honours the limit", () => {
  const entries = buildEntries(PATHS, SUMMARIES, BUGS);
  const hits = searchEntries(entries, ["subtotals"], { area: "bugs-history", limit: 1 });
  assert.equal(hits.length, 1);
  assert.equal(hits[0].date, "2024-02-01");
});

test("searchEntries returns nothing for unknown words", () => {
  const entries = buildEntries(PATHS, SUMMARIES, BUGS);
  assert.deepEqual(searchEntries(entries, ["zzzz"]), []);
});

const MORE = buildEntries(
  [
    "documentation/user-docs/how-to/export-to-excel.md",
    "documentation/user-docs/how-to/activate-licensing-for-premium-features.md",
    "documentation/bugs-history/0704-export-to-excel-version-8-3.md",
  ],
  new Map([["documentation/user-docs/how-to/export-to-excel.md", "export the matrix to an Excel workbook"]]),
  new Map([["documentation/bugs-history/0704-export-to-excel-version-8-3.md",
    { id: 704, created: "2025-01-10", stage: "export", features: "", resolution: "fixed", symptom: "export fails" }]]),
);

test("multi-word keywords match their words in any order; short words are ignored", () => {
  const expected = [
    "documentation/user-docs/how-to/export-to-excel.md",
    "documentation/bugs-history/0704-export-to-excel-version-8-3.md",
  ];
  assert.deepEqual(searchEntries(MORE, ["export excel"]).map((h) => h.path), expected);
  assert.deepEqual(searchEntries(MORE, ["export to excel"]).map((h) => h.path), expected);
});

test("all words of one keyword must match", () => {
  assert.deepEqual(searchEntries(MORE, ["excel premium"]), []);
});

test("a keyword matches simple word forms (license → licensing)", () => {
  assert.deepEqual(searchEntries(MORE, ["license"]).map((h) => h.path), [
    "documentation/user-docs/how-to/activate-licensing-for-premium-features.md",
  ]);
});

test("on equal scores, user-docs come before bugs-history", () => {
  const entries = buildEntries(
    ["documentation/bugs-history/0900-pin-columns.md", "documentation/user-docs/how-to/pin-columns.md"],
    new Map(),
    new Map([["documentation/bugs-history/0900-pin-columns.md",
      { id: 900, created: "2026-01-01", stage: "x", features: "", resolution: "fixed", symptom: "" }]]),
  );
  assert.deepEqual(searchEntries(entries, ["pin columns"]).map((h) => h.area), ["user-docs", "bugs-history"]);
});

test("common words are skipped and short plurals are stemmed", () => {
  const entries = buildEntries(PATHS, SUMMARIES, BUGS);
  const paths = searchEntries(entries, ["show the grand total rows"]).map((h) => h.path);
  assert.ok(paths.includes("documentation/user-docs/how-to/show-row-grand-total.md"));
});
