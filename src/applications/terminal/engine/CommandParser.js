import { TERMINAL_LIMITS } from "../config/terminal.config.js";
import { expandVariablesInString } from "./ShellEnvironment.js";

/**
 * Tokenizes shell input into words and operator tokens, handling quotes,
 * backslash escaping, and environment variable expansion.
 */
export function tokenizeCommandLine(input, envVars = {}) {
  const tokens = [];
  let current = "";
  let inToken = false;
  let quote = null; // null | "'" | '"'
  let i = 0;

  const pushWord = () => {
    if (inToken) {
      tokens.push({ type: "word", value: current });
      current = "";
      inToken = false;
    }
  };

  while (i < input.length) {
    const ch = input[i];

    // Comments outside quotes
    if (!quote && ch === "#" && !inToken) {
      break;
    }

    if (quote === "'") {
      if (ch === "'") {
        quote = null;
      } else {
        current += ch;
      }
      i += 1;
      continue;
    }

    if (quote === '"') {
      if (ch === '"') {
        quote = null;
        i += 1;
        continue;
      }
      if (ch === "\\") {
        const next = input[i + 1];
        if (next === '"' || next === "\\" || next === "$" || next === "`") {
          current += next;
          i += 2;
          continue;
        }
        if (next === "n") {
          current += "\n";
          i += 2;
          continue;
        }
        if (next === "t") {
          current += "\t";
          i += 2;
          continue;
        }
      }
      if (ch === "$") {
        const { value, nextIndex } = readVariable(input, i, envVars);
        current += value;
        i = nextIndex;
        continue;
      }
      current += ch;
      i += 1;
      continue;
    }

    // Outside quotes
    if (/\s/.test(ch)) {
      pushWord();
      i += 1;
      continue;
    }

    if (ch === "'" || ch === '"') {
      quote = ch;
      inToken = true;
      i += 1;
      continue;
    }

    if (ch === "\\") {
      inToken = true;
      const next = input[i + 1];
      if (next !== undefined) {
        current += next;
        i += 2;
      } else {
        i += 1;
      }
      continue;
    }

    // Multi-char operators
    const two = input.slice(i, i + 2);
    if (two === "&&" || two === "||" || two === ">>") {
      pushWord();
      tokens.push({ type: "op", value: two });
      i += 2;
      continue;
    }

    if (ch === ";" || ch === "|" || ch === ">" || ch === "<") {
      pushWord();
      tokens.push({ type: "op", value: ch });
      i += 1;
      continue;
    }

    if (ch === "$") {
      inToken = true;
      const { value, nextIndex } = readVariable(input, i, envVars);
      current += value;
      i = nextIndex;
      continue;
    }

    // Tilde expansion at start of token
    if (ch === "~" && !inToken) {
      const next = input[i + 1];
      if (next === undefined || next === "/" || /\s/.test(next)) {
        inToken = true;
        current += envVars.HOME || "/Users/sourav";
        i += 1;
        continue;
      }
    }

    inToken = true;
    current += ch;
    i += 1;
  }

  if (quote !== null) {
    return {
      error: `zsh: parse error: unclosed ${quote === "'" ? "single" : "double"} quote`,
      tokens: [],
    };
  }

  pushWord();
  return { tokens, error: null };
}

function readVariable(input, startIndex, envVars) {
  if (input[startIndex + 1] === "{") {
    const closeIdx = input.indexOf("}", startIndex + 2);
    if (closeIdx !== -1) {
      const name = input.slice(startIndex + 2, closeIdx);
      return {
        value: envVars[name] !== undefined ? String(envVars[name]) : "",
        nextIndex: closeIdx + 1,
      };
    }
  }
  if (input[startIndex + 1] === "?") {
    return {
      value: envVars["?"] !== undefined ? String(envVars["?"]) : "0",
      nextIndex: startIndex + 2,
    };
  }
  const match = input.slice(startIndex + 1).match(/^[A-Za-z_][A-Za-z0-9_]*/);
  if (match) {
    const name = match[0];
    return {
      value: envVars[name] !== undefined ? String(envVars[name]) : "",
      nextIndex: startIndex + 1 + name.length,
    };
  }
  return { value: "$", nextIndex: startIndex + 1 };
}

/**
 * Parses tokens into a chain of pipelines connected by `;`, `&&`, or `||`.
 */
export function parseCommandLine(input, env) {
  const trimmed = String(input || "").trim();
  if (!trimmed) return { chains: [], error: null };

  const envVars = env ? env.allVars() : {};
  const { tokens, error } = tokenizeCommandLine(trimmed, envVars);
  if (error) return { chains: [], error };
  if (tokens.length === 0) return { chains: [], error: null };

  const chains = [];
  let currentOp = ";";
  let pipeline = [];
  let currentCmd = { argv: [], redirects: [] };

  const flushCmd = () => {
    if (currentCmd.argv.length > 0 || currentCmd.redirects.length > 0) {
      pipeline.push(currentCmd);
      currentCmd = { argv: [], redirects: [] };
    }
  };

  const flushPipeline = (nextOp) => {
    flushCmd();
    if (pipeline.length > 0) {
      chains.push({ operator: currentOp, pipeline });
      pipeline = [];
    }
    currentOp = nextOp;
  };

  for (let i = 0; i < tokens.length; i += 1) {
    const tok = tokens[i];
    if (tok.type === "word") {
      currentCmd.argv.push(tok.value);
      continue;
    }

    if (tok.value === "|") {
      if (currentCmd.argv.length === 0) {
        return { chains: [], error: "zsh: parse error near `|`" };
      }
      flushCmd();
      if (pipeline.length >= TERMINAL_LIMITS.MAX_PIPE_SEGMENTS) {
        return { chains: [], error: "zsh: pipeline too long (limit exceeded)" };
      }
      continue;
    }

    if (tok.value === ";" || tok.value === "&&" || tok.value === "||") {
      if (currentCmd.argv.length === 0 && pipeline.length === 0) {
        if (tok.value === ";") continue;
        return { chains: [], error: `zsh: parse error near \`${tok.value}\`` };
      }
      flushPipeline(tok.value);
      if (chains.length >= TERMINAL_LIMITS.MAX_CHAIN_COMMANDS) {
        return { chains: [], error: "zsh: command chain too long (limit exceeded)" };
      }
      continue;
    }

    if (tok.value === ">" || tok.value === ">>" || tok.value === "<") {
      const target = tokens[i + 1];
      if (!target || target.type !== "word") {
        return { chains: [], error: `zsh: parse error near \`${tok.value}\`` };
      }
      currentCmd.redirects.push({ type: tok.value, target: target.value });
      i += 1;
    }
  }

  flushPipeline(null);

  // Expand aliases on the first word of each command (single non-recursive pass)
  if (env) {
    for (const segment of chains) {
      for (const cmd of segment.pipeline) {
        if (cmd.argv.length > 0) {
          const aliasVal = env.getAlias(cmd.argv[0]);
          if (aliasVal) {
            const expanded = expandVariablesInString(aliasVal, envVars);
            const { tokens: aliasTokens } = tokenizeCommandLine(expanded, envVars);
            const aliasWords = aliasTokens.filter((t) => t.type === "word").map((t) => t.value);
            if (aliasWords.length > 0) {
              cmd.argv = [...aliasWords, ...cmd.argv.slice(1)];
            }
          }
        }
      }
    }
  }

  return { chains, error: null };
}
