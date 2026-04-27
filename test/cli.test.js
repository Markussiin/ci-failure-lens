import assert from "node:assert/strict";
import test from "node:test";
import { parseArgs } from "../src/cli.js";

test("parses CLI options", () => {
  const options = parseArgs(["run.log", "--file", "retry.log", "--json", "--report", "report.html", "--fail-on", "medium", "--limit", "5", "--no-color"]);

  assert.deepEqual(options.files, ["run.log", "retry.log"]);
  assert.equal(options.json, true);
  assert.equal(options.report, "report.html");
  assert.equal(options.failOn, "medium");
  assert.equal(options.limit, 5);
  assert.equal(options.color, false);
});

test("rejects invalid fail threshold", () => {
  assert.throws(() => parseArgs(["--fail-on", "critical"]), /--fail-on/);
});

