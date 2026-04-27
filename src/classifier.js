const RULES = [
  {
    category: "test-failure",
    severity: "high",
    confidence: 0.92,
    pattern: /\b(FAIL\b|AssertionError|expected .* received|Tests?:\s+\d+ failed|npm ERR! test failed)\b/i,
    title: "Test failure detected",
    recommendation: "Open the failing test and assertion first. Compare recent code changes with the failing expectation before rerunning."
  },
  {
    category: "flake-signal",
    severity: "medium",
    confidence: 0.76,
    pattern: /\b(timed out|timeout|retrying|ECONNRESET|ETIMEDOUT|socket hang up|rate limit|temporarily unavailable|random|race condition)\b/i,
    title: "Flaky or transient signal detected",
    recommendation: "Rerun once, then inspect timing, network, retry, and shared-state assumptions if the same area keeps failing."
  },
  {
    category: "dependency",
    severity: "high",
    confidence: 0.88,
    pattern: /\b(ERESOLVE|dependency conflict|Cannot find module|Module not found|No matching version|lockfile|peer dep|package .* not found)\b/i,
    title: "Dependency or package resolution failure",
    recommendation: "Check lockfile changes, package manager version, registry reachability, and recently changed dependencies."
  },
  {
    category: "typecheck",
    severity: "high",
    confidence: 0.9,
    pattern: /\b(TypeScript error|TS\d{4}|type error|Property .* does not exist|is not assignable to type)\b/i,
    title: "Type checking failure",
    recommendation: "Inspect the first type error and its import chain; later type errors may be cascading noise."
  },
  {
    category: "lint-format",
    severity: "medium",
    confidence: 0.82,
    pattern: /\b(ESLint|Prettier|lint failed|format check failed|no-unused-vars|semi|quotes)\b/i,
    title: "Lint or formatting failure",
    recommendation: "Run the local lint/format command and review whether the rule failure indicates dead code or style drift."
  },
  {
    category: "environment",
    severity: "high",
    confidence: 0.86,
    pattern: /\b(missing environment variable|process\.env|secret .* not found|permission denied|EACCES|ENOENT|command not found|not recognized as an internal)\b/i,
    title: "Environment or permissions failure",
    recommendation: "Compare CI env vars, working directory, installed tools, permissions, and path assumptions with local setup."
  },
  {
    category: "build",
    severity: "high",
    confidence: 0.84,
    pattern: /\b(build failed|compilation failed|webpack .* error|vite .* error|rollup .* error|exit code 1|Process completed with exit code [1-9])\b/i,
    title: "Build or command failure",
    recommendation: "Find the first compiler or command error above this line; the final exit-code line is usually only a symptom."
  },
  {
    category: "coverage",
    severity: "medium",
    confidence: 0.8,
    pattern: /\b(coverage threshold|Statements\s*:\s*\d+.*failed|branches.*below threshold|Coverage .* below)\b/i,
    title: "Coverage threshold failure",
    recommendation: "Identify whether changed code lacks tests or whether thresholds need a documented adjustment."
  }
];

export function classifyEvents(events) {
  const findings = [];

  for (const event of events) {
    for (const rule of RULES) {
      if (rule.pattern.test(event.line)) {
        findings.push({
          category: rule.category,
          severity: rule.severity,
          confidence: rule.confidence,
          title: rule.title,
          recommendation: rule.recommendation,
          source: event.source,
          lineNumber: event.lineNumber,
          step: event.step,
          timestamp: event.timestamp,
          evidence: event.line.trim()
        });
      }
    }
  }

  return findings;
}

export function knownCategories() {
  return RULES.map((rule) => rule.category);
}
