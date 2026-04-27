const ANSI_PATTERN = /\u001B\[[0-9;]*m/g;
const GITHUB_GROUP_START = /^::group::(.+)$/;
const GITHUB_GROUP_END = /^::endgroup::/;
const STEP_PATTERNS = [
  /^##\[(?:group|section)\](.+)$/i,
  /^Run\s+(.+)$/i,
  /^>+\s*(.+)$/i,
  /^\[\d+\/\d+\]\s+(.+)$/i
];

export function parseLogs(inputs) {
  return inputs.flatMap((input) => parseLog(input.source, input.text));
}

export function parseLog(source, text) {
  const events = [];
  let currentStep = "unknown";
  const stack = [];

  text.split(/\r?\n/).forEach((rawLine, index) => {
    const line = stripAnsi(rawLine);
    const lineNumber = index + 1;
    const groupStart = line.match(GITHUB_GROUP_START);

    if (groupStart) {
      currentStep = groupStart[1].trim();
      stack.push(currentStep);
    } else if (GITHUB_GROUP_END.test(line)) {
      stack.pop();
      currentStep = stack.at(-1) ?? "unknown";
    } else {
      const step = detectStep(line);
      if (step) {
        currentStep = step;
      }
    }

    events.push({
      source,
      lineNumber,
      line,
      step: currentStep,
      timestamp: extractTimestamp(line)
    });
  });

  return events;
}

export function stripAnsi(value) {
  return value.replace(ANSI_PATTERN, "");
}

function detectStep(line) {
  for (const pattern of STEP_PATTERNS) {
    const match = line.match(pattern);
    if (match) {
      return match[1].trim();
    }
  }
  return "";
}

function extractTimestamp(line) {
  return line.match(/\b\d{4}-\d{2}-\d{2}[T\s]\d{2}:\d{2}:\d{2}(?:\.\d+)?Z?\b/)?.[0];
}

