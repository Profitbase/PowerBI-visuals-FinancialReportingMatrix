import { test } from "node:test";
import assert from "node:assert/strict";
import { areaOf, isAllowedDocPath, parseSectionIndex, parseBugIndex } from "../src/doc-index.mjs";

test("areaOf keeps user-docs and bugs-history pages only", () => {
  assert.equal(areaOf("documentation/user-docs/how-to/hide-row.md"), "user-docs");
  assert.equal(areaOf("documentation/user-docs/HANDBOOK.md"), "user-docs");
  assert.equal(areaOf("documentation/bugs-history/0141-grand-total-shows-0-zero.md"), "bugs-history");
  assert.equal(areaOf("documentation/user-docs/wiki-mirror/Home.md"), null);
  assert.equal(areaOf("documentation/user-docs/mockups/x.md"), null);
  assert.equal(areaOf("documentation/user-docs/audit-user-links.mjs"), null);
  assert.equal(areaOf("documentation/bugs-history/_tools/lib/a.md"), null);
  assert.equal(areaOf("documentation/code-docs/components/App.md"), null);
  assert.equal(areaOf("src/index.ts"), null);
});

test("isAllowedDocPath rejects traversal", () => {
  assert.equal(isAllowedDocPath("documentation/user-docs/how-to/hide-row.md"), true);
  assert.equal(isAllowedDocPath("documentation/user-docs/../code-docs/x.md"), false);
  assert.equal(isAllowedDocPath("documentation/user-docs/./wiki-mirror/Home.md"), false);
  assert.equal(isAllowedDocPath("documentation/bugs-history/./_tools/x.md"), false);
  assert.equal(isAllowedDocPath("documentation/user-docs//how-to/hide-row.md"), false);
  assert.equal(isAllowedDocPath("/documentation/user-docs/how-to/hide-row.md"), false);
});

test("parseSectionIndex maps wikilinks to summaries", () => {
  const md = [
    "# How-to guides",
    "- [[user-docs/how-to/activate-licensing-for-premium-features]] — enter, feed from the data model, or remove a Premium license key",
    "- [[user-docs/how-to/frequently-asked-questions-(FAQ)]] — the short-answer entry point",
    "- [[code-docs/_index|Code documentation]] — not user docs",
    "plain line",
  ].join("\n");
  const map = parseSectionIndex(md);
  assert.equal(map.size, 2);
  assert.equal(
    map.get("documentation/user-docs/how-to/activate-licensing-for-premium-features.md"),
    "enter, feed from the data model, or remove a Premium license key",
  );
  assert.equal(
    map.get("documentation/user-docs/how-to/frequently-asked-questions-(FAQ).md"),
    "the short-answer entry point",
  );
});

test("parseBugIndex reads the bug table", () => {
  const md = [
    "| Bug | Created | Stage | Features | Resolution | Symptom |",
    "| --- | --- | --- | --- | --- | --- |",
    "| [#141](0141-grand-total-shows-0-zero.md) | 2020-08-20 | eaze | subtotals, eaze-calculations | unresolved | With **Row grand total** switched on, the grand-total row renders `0.00`. |",
  ].join("\n");
  const map = parseBugIndex(md);
  assert.deepEqual(map.get("documentation/bugs-history/0141-grand-total-shows-0-zero.md"), {
    id: 141,
    created: "2020-08-20",
    stage: "eaze",
    features: "subtotals, eaze-calculations",
    resolution: "unresolved",
    symptom: "With **Row grand total** switched on, the grand-total row renders `0.00`.",
  });
  assert.equal(map.size, 1);
});

test("parseBugIndex skips short rows and tolerates empty cells and trailing spaces", () => {
  const md = [
    "| [#6](0006-b.md) | 2020-01-01 |",
    "| [#7](0007-c.md) | 2020-02-02 | eaze |  | fixed | Symptom text |   ",
  ].join("\n");
  const map = parseBugIndex(md);
  assert.equal(map.size, 1);
  assert.deepEqual(map.get("documentation/bugs-history/0007-c.md"), {
    id: 7, created: "2020-02-02", stage: "eaze", features: "", resolution: "fixed", symptom: "Symptom text",
  });
});
