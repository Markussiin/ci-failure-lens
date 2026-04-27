import assert from "node:assert/strict";
import test from "node:test";
import { parseLog, stripAnsi } from "../src/parser.js";

test("strips ANSI escape codes", () => {
  assert.equal(stripAnsi("\u001B[31mFAIL\u001B[0m"), "FAIL");
});

test("parses GitHub Actions groups and step lines", () => {
  const events = parseLog(
    "run.log",
    `::group::Unit tests
Run npm test
2026-04-27T10:00:00Z FAIL test/app.test.js
::endgroup::`
  );

  assert.equal(events[0].step, "Unit tests");
  assert.equal(events[1].step, "npm test");
  assert.equal(events[2].step, "npm test");
  assert.equal(events[2].timestamp, "2026-04-27T10:00:00Z");
});

