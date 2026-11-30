// Usage: node tools/support-tools/scripts/check-draft-reply.mjs <draft.md>
// Prints a "## Personal-data check" section to stdout (the workflow appends it to the draft).
import { readFileSync } from "node:fs";
import { draftReplyWarnings } from "../src/draft-check.mjs";

const path = process.argv[2];
if (!path) {
  console.error("Usage: check-draft-reply.mjs <draft.md>");
  process.exit(2);
}
process.stdout.write(draftReplyWarnings(readFileSync(path, "utf8")));
