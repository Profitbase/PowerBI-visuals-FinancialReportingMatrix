// Usage: node tools/support-tools/scripts/check-common-issues.mjs [dir]   (default: common-issues)
import { existsSync } from "node:fs";
import { checkCommonIssues } from "../src/common-issues-check.mjs";

const dir = process.argv[2] ?? "common-issues";
if (!existsSync(dir)) {
  console.error(`Folder not found: ${dir}`);
  process.exit(2);
}
const problems = checkCommonIssues(dir);
for (const p of problems) console.log(`${p.file}: ${p.problem}`);
console.log(problems.length ? `\n${problems.length} problem(s).` : "All files are dated and public-safe.");
process.exit(problems.length ? 1 : 0);
