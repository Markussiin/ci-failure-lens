import assert from "node:assert/strict";
import test from "node:test";
import { analyzeCiLogs, groupFindings, shouldFail } from "../src/analyzer.js";

const sample = `::group::Install dependencies
Run npm ci
npm ERR! ERESOLVE unable to resolve dependency tree
Process completed with exit code 1.
::endgroup::
::group::Unit tests
Run npm test
FAIL test/payment.test.js
AssertionError: expected 200 received 500
Tests: 1 failed, 44 passed
::endgroup::
::group::E2E tests
Run npm run test:e2e
Retrying failed test attempt 2
Error: timed out waiting for selector "#checkout"
socket hang up
Process completed with exit code 1.
::endgroup::`;

test("analyzes CI logs into risk, findings, steps, and next actions", () => {
  const result = analyzeCiLogs([{ source: "sample.log", text: sample }]);

  assert.equal(result.risk, "high");
  assert.ok(result.summary.flakeScore > 0);
  assert.ok(result.findings.some((finding) => finding.category === "dependency"));
  assert.ok(result.findings.some((finding) => finding.category === "test-failure"));
  assert.ok(result.findings.some((finding) => finding.category === "flake-signal"));
  assert.ok(result.steps.length > 0);
  assert.ok(result.nextActions.length > 0);
  assert.equal(shouldFail(result, "high"), true);
});

test("groups repeated equivalent findings", () => {
  const grouped = groupFindings([
    finding("test-failure", "FAIL test/a.test.js:12"),
    finding("test-failure", "FAIL test/a.test.js:48"),
    finding("flake-signal", "socket hang up")
  ]);

  assert.equal(grouped.length, 2);
  assert.equal(grouped[0].count, 2);
});

function finding(category, evidence) {
  return {
    category,
    severity: category === "flake-signal" ? "medium" : "high",
    confidence: 0.8,
    title: "Example",
    recommendation: "Review",
    source: "run.log",
    lineNumber: 1,
    step: "test",
    evidence
  };
}

