import { analyzeCiLogs, shouldFail } from "./analyzer.js";
import { readInput } from "./logReader.js";
import { formatJsonReport, formatTextReport } from "./reporter.js";
import { writeHtmlReport } from "./htmlReport.js";

export async function runCli(args, io) {
  const options = parseArgs(args);
  if (options.help) {
    io.stdout.write(helpText());
    return;
  }

  const inputs = await readInput(io.cwd, options.files, io.stdin);
  const result = analyzeCiLogs(inputs, { limit: options.limit });

  if (options.report) {
    result.reportPath = writeHtmlReport(result, options.report, io.cwd);
  }

  io.stdout.write(options.json ? formatJsonReport(result) : formatTextReport(result, { color: options.color }));
  if (options.report && !options.json) {
    io.stdout.write(`HTML report: ${result.reportPath}\n`);
  }

  if (shouldFail(result, options.failOn)) {
    process.exitCode = 1;
  }
}

export function parseArgs(args) {
  const options = {
    files: [],
    json: false,
    report: undefined,
    failOn: "none",
    limit: 30,
    color: !process.env.NO_COLOR,
    help: false
  };

  for (let index = 0; index < args.length; index += 1) {
    const arg = args[index];
    if (arg === "-h" || arg === "--help") {
      options.help = true;
    } else if (arg === "--file") {
      options.files.push(readValue(args, ++index, arg));
    } else if (arg === "--json") {
      options.json = true;
    } else if (arg === "--report") {
      options.report = readValue(args, ++index, arg);
    } else if (arg === "--fail-on") {
      options.failOn = readValue(args, ++index, arg);
    } else if (arg === "--limit") {
      options.limit = readNumber(args, ++index, arg);
    } else if (arg === "--no-color") {
      options.color = false;
    } else {
      options.files.push(arg);
    }
  }

  if (!["none", "low", "medium", "high"].includes(options.failOn)) {
    throw new Error("--fail-on must be one of none, low, medium, high");
  }

  return options;
}

function readValue(args, index, flag) {
  const value = args[index];
  if (!value || value.startsWith("--")) {
    throw new Error(`${flag} requires a value`);
  }
  return value;
}

function readNumber(args, index, flag) {
  const value = Number(readValue(args, index, flag));
  if (!Number.isInteger(value) || value < 1) {
    throw new Error(`${flag} requires a positive integer`);
  }
  return value;
}

function helpText() {
  return `ci-failure-lens

Analyze CI logs and produce deterministic failure triage.

Usage:
  ci-failure-lens <log-file...> [options]
  ci-failure-lens --file run.log --file retry.log
  cat run.log | ci-failure-lens

Options:
  --file <path>       Read a log file. Can be repeated.
  --json              Print JSON output
  --report <file>     Write an HTML report
  --fail-on <level>   Exit nonzero at risk level: low, medium, high, none
  --limit <n>         Maximum grouped findings to include
  --no-color          Disable ANSI colors
  -h, --help          Show help
`;
}

