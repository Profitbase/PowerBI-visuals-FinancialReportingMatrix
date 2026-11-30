# answer-drafts/

Local drafts of replies to customers, written by the `answer-support-email` skill.

**This folder is git-ignored** (only this README is committed). Drafts hold the customer's email,
name and details, and this repository is public. Never commit a draft. To keep what a case taught us,
run `/add-common-issue` on the draft: it removes personal data and writes a `common-issues/` file.

## File name

`YYYY-MM-DD-<short-topic>.md`, for example `2026-11-17-license-transfer.md`.
If the name exists, add `-2`, `-3`.

## Format

```markdown
---
date: 2026-11-17
status: draft            # draft | approved | sent
product: FRM             # FRM | Gantt
category: license        # license | invoice | purchase | product | bug | other
language: de
sources:
  - common-issues/license-transfer.md (2025-03-12)
  - documentation/user-docs/how-to/activate-licensing-for-premium-features.md (no date)
  - documentation/bugs-history/0141-grand-total-shows-0-zero.md (2020-08-20, unresolved)
---

## Customer email
~~~text
(the email as pasted)
~~~

## What the sources say
- (one line per fact, each ending with its source and date)
- Conflicts / stale answers: (or "none")

## Needs your decision
(amounts, dates, refunds, disputes, legal — or "nothing")

## Draft reply
(the reply in the customer's language, ready to copy into Outlook)
```

## Life of a draft

| Step | Who | What |
|---|---|---|
| Draft | Skill | Creates the file, `status: draft` |
| Review | Human | Reads, asks Claude for changes or edits the file |
| Approve | Human | Sets `status: approved` |
| Send | Human | Copies "Draft reply" into Outlook, sends, sets `status: sent` |
| Keep | Human | `/add-common-issue answer-drafts/<file>.md` → commit the `common-issues/` file |
| Remove | Human | Deletes the draft when it is not needed |

Delete sent drafts after 30 days.
