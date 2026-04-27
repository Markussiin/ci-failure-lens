import assert from "node:assert/strict";
import test from "node:test";
import { classifyEvents } from "../src/classifier.js";

test("classifies dependency, test, and flaky signals", () => {
  const findings = classifyEvents([
    event(1, "npm ERR! ERESOLVE unable to resolve dependency tree"),
    event(2, "AssertionError: expected 200 received 500"),
    event(3, "Error: timed out waiting for selector")
  ]);

  assert.deepEqual(
    findings.map((finding) => finding.category),
    ["dependency", "test-failure", "flake-signal"]
  );
});

function event(lineNumber, line) {
  return {
    source: "run.log",
    lineNumber,
    line,
    step: "test",
    timestamp: undefined
  };
}

