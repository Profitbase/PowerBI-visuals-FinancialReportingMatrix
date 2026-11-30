import { readdirSync, readFileSync } from "node:fs";
import { join } from "node:path";
import { hasDate } from "./common-issues-format.mjs";
import { findSensitive } from "./public-safe.mjs";

export function checkCommonIssues(dir) {
  const problems = [];
  const files = readdirSync(dir, { recursive: true })
    .map(String)
    .filter((f) => f.endsWith(".md") && f !== "README.md")
    .sort();
  for (const file of files) {
    const text = readFileSync(join(dir, file), "utf8");
    const name = file.replaceAll("\\", "/");
    if (!hasDate(text)) problems.push({ file: name, problem: "no date" });
    for (const f of findSensitive(text)) {
      problems.push({ file: name, problem: `${f.kind} on line ${f.line}: ${f.match}` });
    }
  }
  return problems;
}
