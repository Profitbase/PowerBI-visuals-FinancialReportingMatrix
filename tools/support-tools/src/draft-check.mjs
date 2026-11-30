import { findSensitive } from "./public-safe.mjs";

// A reply is the text after a "## Draft reply" heading (any case) up to the next "## " heading or the end.
// Every such section is checked, so a second one cannot hide text.
function replySections(draft) {
  return [...draft.matchAll(/^## Draft reply[^\n]*\n([\s\S]*?)(?=^## |(?![\s\S]))/gim)].map((m) => m[1]);
}

export function draftReplyWarnings(draft) {
  const sections = replySections(draft);
  const head = "\n## Personal-data check\n\n";
  if (!sections.length) return `${head}No "## Draft reply" section found.\n`;
  const many = sections.length > 1;
  const lines = sections.flatMap((s, k) =>
    findSensitive(s).map((f) => `- ${many ? `section ${k + 1}, ` : ""}${f.kind} on reply line ${f.line}: ${f.match}`));
  if (!lines.length) return `${head}No personal data found in the draft reply.\n`;
  return head + lines.join("\n") +
    "\n\nRemove these before posting the reply publicly. Names of people are not detected — read the reply.\n";
}
