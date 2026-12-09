let lineCounter = 0;

function nextId() {
  lineCounter += 1;
  return `line-${Date.now()}-${lineCounter}`;
}

/**
 * Strip ASCII control characters (except tab) so terminal output cannot spoof UI/DOM.
 */
export function sanitizeTerminalText(value) {
  if (value === null || value === undefined) return "";
  const str = String(value);
  let out = "";
  for (let i = 0; i < str.length; i += 1) {
    const code = str.charCodeAt(i);
    // Keep tab (9), newline (10), and printable chars >= 32 (excluding DEL 127)
    if (code === 9 || code === 10 || (code >= 32 && code !== 127)) {
      out += str[i];
    }
  }
  return out;
}

export function span(text, tone = "default", extra = {}) {
  return {
    text: sanitizeTerminalText(text),
    tone,
    ...extra,
  };
}

export function line(spansOrText, meta = {}) {
  const spans = Array.isArray(spansOrText)
    ? spansOrText.map((s) => (typeof s === "string" ? span(s) : s))
    : [span(spansOrText)];
  return {
    id: nextId(),
    spans,
    ...meta,
  };
}

export function textLines(text, tone = "default") {
  const safe = sanitizeTerminalText(text);
  if (safe === "") return [];
  return safe.split("\n").map((row) => line([span(row, tone)]));
}

export function errorLine(text) {
  return line([span(text, "error")]);
}

export function successLine(text) {
  return line([span(text, "success")]);
}

export function warningLine(text) {
  return line([span(text, "warning")]);
}

export function mutedLine(text) {
  return line([span(text, "muted")]);
}

export function infoLine(text) {
  return line([span(text, "info")]);
}

export function linesToPlainText(lines) {
  if (!Array.isArray(lines)) return "";
  return lines
    .map((entry) =>
      Array.isArray(entry?.spans)
        ? entry.spans.map((s) => s.text || "").join("")
        : ""
    )
    .join("\n");
}
