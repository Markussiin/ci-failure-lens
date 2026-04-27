import assert from "node:assert/strict";
import test from "node:test";
import { analyzeCiLogs } from "../src/analyzer.js";
import { renderHtml } from "../src/htmlReport.js";
import { formatJsonReport, formatTextReport } from "../src/reporter.js";

test("formats text, JSON, and HTML reports", () => {
  const result = analyzeCiLogs([
    {
      source: "run.log",
      text: "Run npm test\nFAIL test/app.test.js\nAssertionError: expected true received false"
    }
  ]);

  const json = JSON.parse(formatJsonReport(result));
  const text = formatTextReport(result, { color: false });
  const html = renderHtml(result);

  assert.equal(json.risk, "high");
  assert.match(text, /ci-failure-lens report/);
  assert.match(text, /Test failure detected/);
  assert.match(html, /CI Failure Triage/);
});

