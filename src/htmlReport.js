import fs from "node:fs";
import path from "node:path";

export function writeHtmlReport(result, outputPath, cwd) {
  const target = path.resolve(cwd, outputPath);
  fs.writeFileSync(target, renderHtml(result), "utf8");
  return target;
}

export function renderHtml(result) {
  return `<!doctype html>
<html lang="en">
  <head>
    <meta charset="utf-8">
    <meta name="viewport" content="width=device-width, initial-scale=1">
    <title>ci-failure-lens report</title>
    <style>
      :root { font-family: Inter, ui-sans-serif, system-ui, sans-serif; color: #0f172a; background: #eef3f8; }
      * { box-sizing: border-box; }
      body { margin: 0; padding: 28px; }
      main { max-width: 1180px; margin: 0 auto; display: grid; gap: 16px; }
      .hero, .panel, .finding { background: #fff; border: 1px solid #dbe4ee; border-radius: 8px; box-shadow: 0 18px 50px rgba(15,23,42,.08); }
      .hero { padding: 24px; display: flex; justify-content: space-between; gap: 18px; align-items: center; }
      h1, h2, h3, p { margin: 0; }
      h1 { font-size: 32px; }
      .muted { color: #64748b; }
      .risk { font-size: 42px; font-weight: 900; }
      .risk.low { color: #0f766e; } .risk.medium { color: #ca8a04; } .risk.high { color: #be123c; }
      .grid { display: grid; grid-template-columns: repeat(4, minmax(0, 1fr)); gap: 14px; }
      .layout { display: grid; grid-template-columns: minmax(0, 1.25fr) minmax(300px, .75fr); gap: 16px; }
      .panel { padding: 18px; }
      .metric strong { display: block; font-size: 26px; margin-top: 8px; }
      .list { display: grid; gap: 10px; margin-top: 12px; }
      .finding { padding: 14px; border-left: 6px solid #64748b; }
      .finding.high { border-left-color: #be123c; } .finding.medium { border-left-color: #ca8a04; } .finding.low { border-left-color: #0f766e; }
      .finding header { display: flex; justify-content: space-between; gap: 12px; margin-bottom: 8px; }
      .pill { display: inline-flex; border-radius: 999px; padding: 3px 9px; background: #f1f5f9; font-size: 12px; font-weight: 800; }
      pre { background: #f1f5f9; border-radius: 6px; padding: 12px; overflow: auto; white-space: pre-wrap; }
      table { width: 100%; border-collapse: collapse; }
      th, td { padding: 10px; border-bottom: 1px solid #eef2f7; text-align: left; vertical-align: top; }
      @media (max-width: 860px) { body { padding: 14px; } .hero, .layout { display: grid; grid-template-columns: 1fr; } .grid { grid-template-columns: 1fr 1fr; } }
    </style>
  </head>
  <body>
    <main>
      <section class="hero">
        <div>
          <p class="muted">${escapeHtml(result.sources.join(", "))}</p>
          <h1>CI Failure Triage</h1>
          <p class="muted">Failure signatures, flaky signals, and next actions from raw logs.</p>
        </div>
        <div class="risk ${result.risk}">${result.risk.toUpperCase()}</div>
      </section>
      <section class="grid">
        ${metric("Score", result.summary.score)}
        ${metric("Flake Score", `${result.summary.flakeScore}/100`)}
        ${metric("Findings", result.summary.total)}
        ${metric("Lines", result.summary.linesScanned)}
      </section>
      <section class="layout">
        <section class="panel">
          <h2>Findings</h2>
          <div class="list">${result.findings.map(renderFinding).join("") || "<p class=\"muted\">No known signatures detected.</p>"}</div>
        </section>
        <aside class="panel">
          <h2>Next Actions</h2>
          <pre>${escapeHtml(result.nextActions.map((item) => `- ${item}`).join("\n"))}</pre>
          <h2>Step Hotspots</h2>
          <table>
            <thead><tr><th>Step</th><th>Findings</th></tr></thead>
            <tbody>${result.steps.slice(0, 10).map((step) => `<tr><td>${escapeHtml(step.step)}</td><td>${step.findings}</td></tr>`).join("")}</tbody>
          </table>
        </aside>
      </section>
      <section class="panel">
        <h2>Timeline</h2>
        <table>
          <thead><tr><th>Location</th><th>Step</th><th>Line</th></tr></thead>
          <tbody>${result.timeline.map((item) => `<tr><td>${escapeHtml(`${item.source}:${item.lineNumber}`)}</td><td>${escapeHtml(item.step)}</td><td>${escapeHtml(item.line)}</td></tr>`).join("")}</tbody>
        </table>
      </section>
    </main>
  </body>
</html>`;
}

function renderFinding(finding) {
  return `<article class="finding ${finding.severity}">
    <header>
      <strong>${escapeHtml(finding.title)}</strong>
      <span class="pill">${escapeHtml(finding.severity)} · ${escapeHtml(finding.category)}</span>
    </header>
    <p class="muted">${escapeHtml(finding.step)} · ${finding.count} occurrence(s) · ${Math.round(finding.confidence * 100)}% confidence</p>
    <pre>${escapeHtml(finding.examples.map((item) => `${item.source}:${item.lineNumber} ${item.evidence}`).join("\n"))}</pre>
    <p>${escapeHtml(finding.recommendation)}</p>
  </article>`;
}

function metric(label, value) {
  return `<article class="panel metric"><p class="muted">${label}</p><strong>${escapeHtml(value)}</strong></article>`;
}

function escapeHtml(value) {
  return String(value)
    .replaceAll("&", "&amp;")
    .replaceAll("<", "&lt;")
    .replaceAll(">", "&gt;")
    .replaceAll("\"", "&quot;")
    .replaceAll("'", "&#039;");
}

