import { test } from "node:test";
import assert from "node:assert/strict";
import { issueToMarkdown } from "../src/issue-thread.mjs";

const ISSUE = {
  number: 1234,
  title: "Watermark question",
  user: { login: "example-customer" },
  created_at: "2026-10-01T10:00:00Z",
  body: "Hi, the watermark is still there.",
  labels: [{ name: "docs-bot" }],
};
const COMMENTS = [
  { user: { login: "example-support" }, created_at: "2026-10-02T09:00:00Z", body: "Please provide your email address." },
  { user: { login: "example-customer" }, created_at: "2026-10-03T08:00:00Z", body: "It's name@example.com\n~~~\nnot a fence end\n~~~~" },
];

test("issueToMarkdown lists the issue and every comment in order", () => {
  const md = issueToMarkdown(ISSUE, COMMENTS);
  assert.match(md, /^# #1234 Watermark question/m);
  assert.match(md, /Opened by @example-customer on 2026-10-01/);
  const first = md.indexOf("Please provide");
  const second = md.indexOf("It's name@example.com");
  assert.ok(first > 0 && second > first);
  assert.match(md, /## Comment 1 — @example-support, 2026-10-02/);
  assert.match(md, /## Comment 2 — @example-customer, 2026-10-03/);
});

test("user text is fenced with a fence longer than any it contains", () => {
  const md = issueToMarkdown(ISSUE, COMMENTS);
  // the longest tilde run in the user text is 4, so the fence must be at least 5
  assert.match(md, /^~~~~~text$/m);
  assert.doesNotMatch(md, /^~~~text$/m);
});

test("comments may arrive as pages (gh api --paginate --slurp)", () => {
  const md = issueToMarkdown(ISSUE, [COMMENTS.slice(0, 1), COMMENTS.slice(1)]);
  assert.match(md, /## Comment 2 — @example-customer/);
});

test("an empty body is shown as (empty)", () => {
  const md = issueToMarkdown({ ...ISSUE, body: null }, []);
  assert.match(md, /\(empty\)/);
  assert.match(md, /No comments\./);
});

test("a deleted user (null) is shown as ghost", () => {
  const md = issueToMarkdown({ ...ISSUE, user: null }, [{ user: null, created_at: "2026-10-02T09:00:00Z", body: "x" }]);
  assert.match(md, /Opened by @ghost/);
  assert.match(md, /## Comment 1 — @ghost/);
});
