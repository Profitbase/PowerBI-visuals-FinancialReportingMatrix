import { test } from "node:test";
import assert from "node:assert/strict";
import { mkdtempSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { checkCommonIssues } from "../src/common-issues-check.mjs";

function folder(files) {
  const dir = mkdtempSync(join(tmpdir(), "ci-"));
  for (const [name, text] of Object.entries(files)) writeFileSync(join(dir, name), text);
  return dir;
}

test("a dated, clean file passes; README is skipped", () => {
  const dir = folder({
    "README.md": "format description, mail pbi.visuals@profitbase.com",
    "license-transfer.md": "---\ndate: 2025-03-12\n---\n# Moving a license\nA license can move to a new tenant.",
  });
  assert.deepEqual(checkCommonIssues(dir), []);
});

test("missing date and sensitive data are reported per file", () => {
  const dir = folder({
    "refund.md": "# Refund\nWe refunded 1 250 NOK to ola@example.com",
  });
  assert.deepEqual(checkCommonIssues(dir), [
    { file: "refund.md", problem: "no date" },
    { file: "refund.md", problem: "email on line 2: ola@example.com" },
    { file: "refund.md", problem: "amount on line 2: 1 250 NOK" },
  ]);
});
