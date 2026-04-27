# ci-failure-lens

`ci-failure-lens` is a deterministic CI log triage tool. It reads raw CI logs, groups failure signatures, estimates flaky-test signals, highlights likely root-cause categories, and generates terminal, JSON, or HTML reports.

I built this project for fun as a practical developer productivity tool. CI failures are one of the constant drains developers face: they interrupt flow, hide real issues behind flaky symptoms, and often require manual scanning through hundreds or thousands of log lines.

## Why This Exists

Recent developer pain signals point heavily at CI and flaky-test triage:

- 2025 flaky-test research reports that flaky tests create major developer challenges and often cluster rather than appearing as isolated failures.
- Industry reporting in 2025 continues to call out build/deployment failures, workflow problems, tool failures, and debugging time as major productivity drains.
- Recent CI/build flakiness research identifies flaky tests, network issues, and dependency resolution failures as common categories in unreliable CI outcomes.

`ci-failure-lens` does not call an AI API. It uses deterministic signatures and grouping so it can run locally or in CI without secrets.

## Features

- Reads one or more log files, or stdin.
- Understands common GitHub Actions group markers and generic command/step lines.
- Classifies failures into test, flaky signal, dependency, typecheck, lint/format, environment, build, and coverage categories.
- Groups repeated failure lines with examples and confidence scores.
- Calculates overall risk and a flaky-signal score.
- Produces terminal text, JSON, and self-contained HTML reports.
- Supports CI-style failure thresholds through `--fail-on`.

## Quick Start

```bash
npm test
npm run check
node bin/ci-failure-lens.js --help
```

Analyze the included sample:

```bash
node bin/ci-failure-lens.js samples/github-actions-failure.log --no-color --report ci-failure-report.html
```

Pipe logs from another command:

```bash
cat ci.log | node bin/ci-failure-lens.js --json
```

Use CI-style thresholds:

```bash
node bin/ci-failure-lens.js run.log --fail-on high
```

## CLI Options

| Option | Description |
| --- | --- |
| `--file <path>` | Read a log file. Can be repeated. |
| `--json` | Print machine-readable JSON output. |
| `--report <file>` | Write a self-contained HTML report. |
| `--fail-on <level>` | Exit nonzero at `low`, `medium`, or `high` risk. Defaults to `none`. |
| `--limit <n>` | Maximum grouped findings to include. |
| `--no-color` | Disable ANSI colors. |

## Categories

| Category | Meaning |
| --- | --- |
| `test-failure` | Failed assertions, failed test summaries, or test runner failures. |
| `flake-signal` | Timeouts, retries, network resets, rate limits, or transient-looking symptoms. |
| `dependency` | Package resolution, missing module, lockfile, or registry issues. |
| `typecheck` | TypeScript/type-system failures. |
| `lint-format` | ESLint, Prettier, or formatting gate failures. |
| `environment` | Missing env vars, permissions, missing commands, or path assumptions. |
| `build` | Build/compiler command failures and nonzero process exits. |
| `coverage` | Coverage threshold failures. |

## Project Layout

```text
bin/ci-failure-lens.js   CLI entrypoint
src/logReader.js         File/stdin loading
src/parser.js            Log line, step, and timestamp parsing
src/classifier.js        Deterministic failure signatures
src/analyzer.js          Grouping, scoring, checklist, next actions
src/reporter.js          Text and JSON output
src/htmlReport.js        Self-contained HTML report
samples/                 Example CI logs
test/                    node:test coverage
```

## Limitations

- Heuristic by design: it triages likely causes, not definitive root cause.
- It does not connect to GitHub, GitLab, CircleCI, or Buildkite APIs in v1.
- It does not store historical flakiness data yet.
- It works best when logs include clear command, step, or test runner output.

## Roadmap

- Historical flake tracking across repeated runs.
- JUnit XML parsing.
- GitHub Actions artifact helper.
- SARIF or Markdown summary output.
- Configurable rule packs.
- Owner routing by path or test name.

## License

MIT

