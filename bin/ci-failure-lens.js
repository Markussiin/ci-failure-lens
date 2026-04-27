#!/usr/bin/env node

import { runCli } from "../src/cli.js";

runCli(process.argv.slice(2), {
  cwd: process.cwd(),
  stdin: process.stdin,
  stdout: process.stdout,
  stderr: process.stderr
}).catch((error) => {
  process.stderr.write(`ci-failure-lens failed: ${error.message}\n`);
  process.exitCode = 1;
});

