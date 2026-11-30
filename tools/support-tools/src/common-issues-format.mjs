// The one place that knows how a common-issues file carries its date.
// Default: YAML frontmatter line `date: YYYY-MM-DD`. Task 13 adjusts this to the real files.
export const DATE_PATTERN = /^date:\s*\d{4}-\d{2}-\d{2}\s*$/m;

export function hasDate(text) {
  return DATE_PATTERN.test(text);
}
