// Builds one Markdown file from a GitHub issue and its comments.
// All user-written text is fenced as `text`. One fence length is used for the whole file, longer
// than any tilde run in any of the texts, so no text can close a fence early or add headings.

function fenceFor(texts) {
  const longest = Math.max(0, ...texts.flatMap((t) => (t.match(/~+/g) ?? []).map((run) => run.length)));
  return "~".repeat(Math.max(3, longest + 1));
}

const day = (iso) => iso.slice(0, 10);

export function issueToMarkdown(issue, comments) {
  const list = comments.flat();
  const bodies = [issue.body, ...list.map((c) => c.body)].map((b) => b?.trim() || "(empty)");
  const marks = fenceFor(bodies);
  const block = (text) => `${marks}text\n${text}\n${marks}`;
  const parts = [
    `# #${issue.number} ${issue.title}`,
    "",
    `Opened by @${issue.user?.login ?? "ghost"} on ${day(issue.created_at)}.`,
    "",
    block(bodies[0]),
  ];
  if (!list.length) parts.push("", "No comments.");
  list.forEach((c, i) => {
    parts.push("", `## Comment ${i + 1} — @${c.user?.login ?? "ghost"}, ${day(c.created_at)}`, "", block(bodies[i + 1]));
  });
  return `${parts.join("\n")}\n`;
}
