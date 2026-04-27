import { classifyEvents } from "./classifier.js";
import { parseLogs } from "./parser.js";

const SCORE = {
  low: 1,
  medium: 3,
  high: 7
};

export function analyzeCiLogs(inputs, options = {}) {
  const events = parseLogs(inputs);
  const rawFindings = classifyEvents(events);
  const findings = groupFindings(rawFindings).slice(0, options.limit ?? 30);
  const summary = summarize(events, findings);

  return {
    generatedAt: new Date().toISOString(),
    sources: inputs.map((input) => input.source),
    risk: summary.risk,
    summary,
    findings,
    timeline: buildTimeline(events, findings),
    steps: summarizeSteps(events, findings),
    checklist: buildChecklist(findings),
    nextActions: buildNextActions(findings)
  };
}

export function groupFindings(findings) {
  const groups = new Map();

  for (const finding of findings) {
    const key = `${finding.category}:${finding.step}:${fingerprint(finding.evidence)}`;
    const group = groups.get(key) ?? {
      category: finding.category,
      severity: finding.severity,
      confidence: finding.confidence,
      title: finding.title,
      recommendation: finding.recommendation,
      step: finding.step,
      count: 0,
      examples: [],
      sources: new Map()
    };

    group.count += 1;
    group.confidence = Math.max(group.confidence, finding.confidence);
    group.severity = higherSeverity(group.severity, finding.severity);
    group.sources.set(finding.source, (group.sources.get(finding.source) ?? 0) + 1);

    if (group.examples.length < 4) {
      group.examples.push({
        source: finding.source,
        lineNumber: finding.lineNumber,
        evidence: finding.evidence,
        timestamp: finding.timestamp
      });
    }

    groups.set(key, group);
  }

  return [...groups.values()]
    .map((group) => ({
      ...group,
      sources: [...group.sources.entries()].map(([source, count]) => ({ source, count }))
    }))
    .sort((left, right) => severityRank(right.severity) - severityRank(left.severity) || right.count - left.count);
}

export function summarize(events, findings) {
  const counts = findings.reduce(
    (acc, finding) => {
      acc[finding.severity] += 1;
      acc[finding.category] = (acc[finding.category] ?? 0) + 1;
      acc.total += 1;
      return acc;
    },
    { total: 0, high: 0, medium: 0, low: 0 }
  );
  const score = findings.reduce((total, finding) => total + SCORE[finding.severity] * Math.min(finding.count, 3), 0);
  const flakeScore = calculateFlakeScore(findings, events);

  return {
    ...counts,
    linesScanned: events.length,
    stepsSeen: new Set(events.map((event) => event.step)).size,
    score,
    flakeScore,
    risk: score >= 14 || counts.high >= 2 ? "high" : score >= 4 ? "medium" : "low"
  };
}

export function shouldFail(result, failOn) {
  if (!failOn || failOn === "none") {
    return false;
  }
  const rank = { low: 1, medium: 2, high: 3 };
  return rank[result.risk] >= rank[failOn];
}

function summarizeSteps(events, findings) {
  const byStep = new Map();
  for (const event of events) {
    const step = byStep.get(event.step) ?? { step: event.step, lines: 0, findings: 0, categories: {} };
    step.lines += 1;
    byStep.set(event.step, step);
  }

  for (const finding of findings) {
    const step = byStep.get(finding.step) ?? { step: finding.step, lines: 0, findings: 0, categories: {} };
    step.findings += finding.count;
    step.categories[finding.category] = (step.categories[finding.category] ?? 0) + finding.count;
    byStep.set(finding.step, step);
  }

  return [...byStep.values()].sort((left, right) => right.findings - left.findings || right.lines - left.lines);
}

function buildTimeline(events, findings) {
  const findingLines = new Set(findings.flatMap((finding) => finding.examples.map((example) => `${example.source}:${example.lineNumber}`)));
  return events
    .filter((event) => findingLines.has(`${event.source}:${event.lineNumber}`))
    .slice(0, 20)
    .map((event) => ({
      source: event.source,
      lineNumber: event.lineNumber,
      step: event.step,
      timestamp: event.timestamp,
      line: event.line.trim()
    }));
}

function buildChecklist(findings) {
  const categories = new Set(findings.map((finding) => finding.category));
  const items = [];

  if (categories.has("test-failure")) items.push("Inspect the first failing assertion before rerunning the pipeline.");
  if (categories.has("flake-signal")) items.push("Rerun once and compare whether the same test, step, or external service fails again.");
  if (categories.has("dependency")) items.push("Verify lockfiles, package manager versions, registry availability, and dependency changes.");
  if (categories.has("typecheck")) items.push("Start from the first type error; later errors may be cascading.");
  if (categories.has("environment")) items.push("Compare CI secrets, paths, permissions, and installed tools against local assumptions.");
  if (categories.has("build")) items.push("Look above the final exit-code line for the earliest compiler or command error.");
  if (categories.has("coverage")) items.push("Check whether changed code lacks tests or thresholds need an intentional adjustment.");
  if (items.length === 0) items.push("Search for the first nonzero exit, failed command, or exception above the pipeline summary.");

  return items;
}

function buildNextActions(findings) {
  if (findings.length === 0) {
    return ["No known failure signatures were detected. Inspect the earliest failing command and consider adding a new parser rule."];
  }

  return findings.slice(0, 5).map((finding) => `${finding.title}: ${finding.recommendation}`);
}

function calculateFlakeScore(findings, events) {
  const flakeFindings = findings.filter((finding) => finding.category === "flake-signal");
  const retryLines = events.filter((event) => /\b(retry|rerun|attempt \d+)\b/i.test(event.line)).length;
  return Math.min(100, flakeFindings.length * 22 + retryLines * 8);
}

function fingerprint(value) {
  return value
    .replace(/\b\d+\b/g, "<num>")
    .replace(/\b[0-9a-f]{8,}\b/gi, "<hex>")
    .replace(/(["'`])(?:\\.|(?!\1).)*\1/g, "<string>")
    .replace(/\s+/g, " ")
    .trim()
    .slice(0, 160);
}

function higherSeverity(left, right) {
  return severityRank(right) > severityRank(left) ? right : left;
}

function severityRank(severity) {
  return { low: 1, medium: 2, high: 3 }[severity] ?? 0;
}

