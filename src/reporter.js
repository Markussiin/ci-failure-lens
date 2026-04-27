export function formatTextReport(result, options = {}) {
  const color = options.color !== false;
  const lines = [];

  lines.push("ci-failure-lens report");
  lines.push(`Risk: ${label(result.risk, color)}  Score: ${result.summary.score}  Flake score: ${result.summary.flakeScore}/100`);
  lines.push(`Lines: ${result.summary.linesScanned}  Steps: ${result.summary.stepsSeen}  Findings: ${result.summary.total}`);

  if (result.findings.length === 0) {
    lines.push("");
    lines.push(`${paint("OK", "green", color)} no known CI failure signatures detected`);
  }

  for (const finding of result.findings) {
    lines.push("");
    lines.push(`${label(finding.severity, color)} ${finding.category} · ${finding.title}`);
    lines.push(`  step: ${finding.step}`);
    lines.push(`  count: ${finding.count}  confidence: ${Math.round(finding.confidence * 100)}%`);
    lines.push(`  review: ${finding.recommendation}`);
    for (const example of finding.examples) {
      lines.push(`  - ${example.source}:${example.lineNumber} ${truncate(example.evidence, 140)}`);
    }
  }

  lines.push("");
  lines.push("Next actions:");
  for (const action of result.nextActions) {
    lines.push(`  - ${action}`);
  }

  return `${lines.join("\n")}\n`;
}

export function formatJsonReport(result) {
  return `${JSON.stringify(result, null, 2)}\n`;
}

function label(value, color) {
  const colors = { low: "green", medium: "yellow", high: "red" };
  return paint(value.toUpperCase(), colors[value] ?? "blue", color);
}

function paint(value, name, enabled) {
  if (!enabled) return value;
  const codes = { green: 32, yellow: 33, red: 31, blue: 34 };
  return `\u001B[${codes[name]}m${value}\u001B[0m`;
}

function truncate(value, length) {
  return value.length > length ? `${value.slice(0, length - 1)}…` : value;
}

