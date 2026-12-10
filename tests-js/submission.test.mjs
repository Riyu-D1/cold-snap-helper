import test from "node:test";
import assert from "node:assert/strict";
import { existsSync, readFileSync } from "node:fs";

test("submission pack preserves Riyansh placeholders and required disclosure", () => {
  const submission = readFileSync("docs/SUBMISSION.md", "utf8");
  assert.match(submission, /\[RIYANSH:/);
  assert.match(submission, /AI disclosure/);
  assert.match(submission, /Devin, an AI coding agent/);
  assert.match(submission, /Muse/);
});

test("four-minute script puts the app on screen first and avoids forbidden framing", () => {
  const submission = readFileSync("docs/SUBMISSION.md", "utf8");
  assert.match(submission, /0:00–0:10/);
  assert.match(submission, /App on screen in the first 10 seconds/);
  assert.match(submission, /Do not say “calibration”, “prediction”/);
  assert.match(submission, /The ice melts on Tuesday\. She still needs someone to knock on Friday\./);
});

test("licence, thumbnail, screenshots index, and briefs log exist", () => {
  assert.equal(existsSync("LICENSE"), true);
  assert.equal(existsSync("docs/screenshots/12-devpost-thumbnail.jpg"), true);
  assert.match(readFileSync("docs/SCREENSHOTS.md", "utf8"), /12-devpost-thumbnail/);
  assert.match(readFileSync("docs/BRIEFS-LOG.md", "utf8"), /\[RIYANSH:/);
});

test("submission checklist records owner-pending items honestly", () => {
  const submission = readFileSync("docs/SUBMISSION.md", "utf8");
  assert.match(submission, /Logged-out live link works \| \*\*FAIL — owner action pending\*\*/);
  assert.match(submission, /Video recorded with captions \| \*\*FAIL — owner action pending\*\*/);
  assert.match(submission, /Secret grep \| \*\*PASS\*\*/);
});
