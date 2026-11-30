// Usage: node tools/support-tools/scripts/issue-to-markdown.mjs <issue.json> <comments.json>  > issue.md
import { readFileSync } from "node:fs";
import { issueToMarkdown } from "../src/issue-thread.mjs";

const [issuePath, commentsPath] = process.argv.slice(2);
if (!issuePath || !commentsPath) {
  console.error("Usage: issue-to-markdown.mjs <issue.json> <comments.json>");
  process.exit(2);
}
const issue = JSON.parse(readFileSync(issuePath, "utf8"));
const comments = JSON.parse(readFileSync(commentsPath, "utf8"));
process.stdout.write(issueToMarkdown(issue, comments));
