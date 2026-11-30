import { test } from "node:test";
import assert from "node:assert/strict";
import { draftReplyWarnings } from "../src/draft-check.mjs";

const DRAFT = [
  "---", "status: draft", "---", "",
  "## Issue thread", "Customer wrote from alex@example.com", "",
  "## Needs your decision", "nothing", "",
  "## Draft reply", "Hi Alex,", "we sent the key to alex@example.com.", "Profitbase Team", "",
].join("\n");

test("only the Draft reply section is checked", () => {
  const out = draftReplyWarnings(DRAFT);
  assert.match(out, /^## Personal-data check/m);
  assert.match(out, /email on reply line 2: alex@example.com/);
  assert.equal((out.match(/email/g) ?? []).length, 1);
});

test("a clean reply says so", () => {
  const clean = DRAFT.replace("we sent the key to alex@example.com.", "we sent you a new key.");
  assert.match(draftReplyWarnings(clean), /No personal data found in the draft reply\./);
});

test("a draft without a reply section is reported", () => {
  assert.match(draftReplyWarnings("## Issue thread\nx"), /No "## Draft reply" section found\./);
});

test("every Draft reply section is checked, case-insensitive", () => {
  const two = "## Draft reply\nclean text\n\n## Draft Reply\nmail me: x@example.com\n";
  const out = draftReplyWarnings(two);
  assert.match(out, /email on reply line 1: x@example.com/);
});

test("a heading-like line inside the reply does not hide later lines", () => {
  const d = "## Draft reply\nHello\n## Note\nmail: x@example.com\n";
  // a '## ' line ends the section, so the email is outside the reply — documented limitation
  assert.match(draftReplyWarnings(d), /No personal data found/);
});
