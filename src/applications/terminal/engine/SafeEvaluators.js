/**
 * Isolated, non-eval expression and mini-statement evaluators for `node` and `python3`.
 * Never uses `eval`, `new Function`, or browser globals.
 */

const MAX_STEPS = 800;

export function runSafeJsSnippet(code) {
  const logs = [];
  let steps = 0;

  const tick = () => {
    steps += 1;
    if (steps > MAX_STEPS) {
      throw new Error("Execution aborted: step limit exceeded");
    }
  };

  const tokens = tokenizeJs(String(code || ""));
  const env = Object.create(null);
  let idx = 0;

  const peek = () => tokens[idx];
  const next = () => tokens[idx++];

  function parseStatements() {
    let lastVal = undefined;
    while (idx < tokens.length) {
      tick();
      if (peek()?.type === "punct" && peek()?.value === ";") {
        next();
        continue;
      }
      lastVal = parseStatement();
      if (peek()?.type === "punct" && peek()?.value === ";") next();
    }
    return lastVal;
  }

  function parseStatement() {
    tick();
    const tok = peek();
    if (tok?.type === "ident" && (tok.value === "const" || tok.value === "let" || tok.value === "var")) {
      next();
      const nameTok = next();
      if (!nameTok || nameTok.type !== "ident") {
        throw new SyntaxError("Expected identifier after variable declaration");
      }
      if (peek()?.type === "op" && peek()?.value === "=") {
        next();
        const val = parseExpression();
        env[nameTok.value] = val;
        return val;
      }
      env[nameTok.value] = undefined;
      return undefined;
    }
    return parseExpression();
  }

  function parseExpression() {
    return parseAssignment();
  }

  function parseAssignment() {
    const left = parseTernary();
    return left;
  }

  function parseTernary() {
    const cond = parseLogicalOr();
    if (peek()?.type === "punct" && peek()?.value === "?") {
      next();
      const whenTrue = parseExpression();
      if (peek()?.type !== "punct" || peek()?.value !== ":") {
        throw new SyntaxError("Expected ':' in conditional expression");
      }
      next();
      const whenFalse = parseExpression();
      return cond ? whenTrue : whenFalse;
    }
    return cond;
  }

  function parseLogicalOr() {
    let left = parseLogicalAnd();
    while (peek()?.type === "op" && peek()?.value === "||") {
      next();
      const right = parseLogicalAnd();
      left = left || right;
    }
    return left;
  }

  function parseLogicalAnd() {
    let left = parseEquality();
    while (peek()?.type === "op" && peek()?.value === "&&") {
      next();
      const right = parseEquality();
      left = left && right;
    }
    return left;
  }

  function parseEquality() {
    let left = parseRelational();
    while (
      peek()?.type === "op" &&
      ["===", "!==", "==", "!="].includes(peek().value)
    ) {
      const op = next().value;
      const right = parseRelational();
      if (op === "===") left = left === right;
      else if (op === "!==") left = left !== right;
      else if (op === "==") left = left == right;
      else left = left != right;
    }
    return left;
  }

  function parseRelational() {
    let left = parseAdditive();
    while (
      peek()?.type === "op" &&
      ["<", "<=", ">", ">="].includes(peek().value)
    ) {
      const op = next().value;
      const right = parseAdditive();
      if (op === "<") left = left < right;
      else if (op === "<=") left = left <= right;
      else if (op === ">") left = left > right;
      else left = left >= right;
    }
    return left;
  }

  function parseAdditive() {
    let left = parseMultiplicative();
    while (peek()?.type === "op" && (peek().value === "+" || peek().value === "-")) {
      const op = next().value;
      const right = parseMultiplicative();
      left = op === "+" ? left + right : left - right;
    }
    return left;
  }

  function parseMultiplicative() {
    let left = parseUnary();
    while (
      peek()?.type === "op" &&
      (peek().value === "*" || peek().value === "/" || peek().value === "%")
    ) {
      const op = next().value;
      const right = parseUnary();
      if (op === "*") left = left * right;
      else if (op === "/") left = left / right;
      else left = left % right;
    }
    return left;
  }

  function parseUnary() {
    if (peek()?.type === "op" && ["!", "-", "+"].includes(peek().value)) {
      const op = next().value;
      const val = parseUnary();
      if (op === "!") return !val;
      if (op === "-") return -val;
      return +val;
    }
    if (peek()?.type === "ident" && peek().value === "typeof") {
      next();
      return typeof parseUnary();
    }
    return parseMemberOrCall();
  }

  function parseMemberOrCall() {
    let target = parsePrimary();
    while (idx < tokens.length) {
      tick();
      if (peek()?.type === "punct" && peek()?.value === ".") {
        next();
        const prop = next();
        if (!prop || prop.type !== "ident") throw new SyntaxError("Expected property name");
        const memberName = prop.value;
        if (peek()?.type === "punct" && peek()?.value === "(") {
          const args = parseArgList();
          target = invokeSafeMethod(target, memberName, args, logs);
        } else {
          target = readSafeProperty(target, memberName);
        }
        continue;
      }
      if (peek()?.type === "punct" && peek()?.value === "[") {
        next();
        const key = parseExpression();
        if (peek()?.type !== "punct" || peek()?.value !== "]") {
          throw new SyntaxError("Expected ']'");
        }
        next();
        target = readSafeIndex(target, key);
        continue;
      }
      break;
    }
    return target;
  }

  function parseArgList() {
    next(); // '('
    const args = [];
    while (idx < tokens.length && !(peek()?.type === "punct" && peek()?.value === ")")) {
      args.push(parseExpression());
      if (peek()?.type === "punct" && peek()?.value === ",") next();
      else break;
    }
    if (peek()?.type !== "punct" || peek()?.value !== ")") {
      throw new SyntaxError("Expected ')'");
    }
    next();
    return args;
  }

  function parsePrimary() {
    tick();
    const tok = peek();
    if (!tok) throw new SyntaxError("Unexpected end of input");

    if (tok.type === "number" || tok.type === "string") {
      next();
      return tok.value;
    }

    if (tok.type === "ident") {
      next();
      if (tok.value === "true") return true;
      if (tok.value === "false") return false;
      if (tok.value === "null") return null;
      if (tok.value === "undefined") return undefined;
      if (tok.value === "console") return { __kind: "console" };
      if (tok.value === "Math") return { __kind: "Math" };
      if (tok.value === "JSON") return { __kind: "JSON" };
      if (tok.value === "Array" && peek()?.type === "punct" && peek()?.value === ".") {
        return { __kind: "Array" };
      }
      if (tok.value in env) return env[tok.value];
      throw new ReferenceError(`${tok.value} is not defined in safe Node sandbox`);
    }

    if (tok.type === "punct" && tok.value === "(") {
      next();
      const val = parseExpression();
      if (peek()?.type !== "punct" || peek()?.value !== ")") {
        throw new SyntaxError("Expected ')'");
      }
      next();
      return val;
    }

    if (tok.type === "punct" && tok.value === "[") {
      next();
      const arr = [];
      while (idx < tokens.length && !(peek()?.type === "punct" && peek()?.value === "]")) {
        arr.push(parseExpression());
        if (peek()?.type === "punct" && peek()?.value === ",") next();
        else break;
      }
      if (peek()?.type !== "punct" || peek()?.value !== "]") {
        throw new SyntaxError("Expected ']'");
      }
      next();
      return arr;
    }

    if (tok.type === "punct" && tok.value === "{") {
      next();
      const obj = {};
      while (idx < tokens.length && !(peek()?.type === "punct" && peek()?.value === "}")) {
        const keyTok = next();
        if (!keyTok || (keyTok.type !== "ident" && keyTok.type !== "string")) {
          throw new SyntaxError("Expected object key");
        }
        if (peek()?.type !== "punct" || peek()?.value !== ":") {
          throw new SyntaxError("Expected ':'");
        }
        next();
        const val = parseExpression();
        if (keyTok.value !== "__proto__" && keyTok.value !== "constructor" && keyTok.value !== "prototype") {
          obj[keyTok.value] = val;
        }
        if (peek()?.type === "punct" && peek()?.value === ",") next();
        else break;
      }
      if (peek()?.type !== "punct" || peek()?.value !== "}") {
        throw new SyntaxError("Expected '}'");
      }
      next();
      return obj;
    }

    throw new SyntaxError(`Unsupported syntax near '${tok.value}'`);
  }

  try {
    const result = parseStatements();
    return { ok: true, logs, result };
  } catch (err) {
    return { ok: false, logs, error: `${err.name}: ${err.message}` };
  }
}

function readSafeProperty(target, prop) {
  if (target === null || target === undefined) {
    throw new TypeError(`Cannot read properties of ${target}`);
  }
  if (prop === "__proto__" || prop === "constructor" || prop === "prototype") {
    throw new Error(`Access to '${prop}' is blocked`);
  }
  if (target.__kind === "Math") {
    if (["PI", "E", "SQRT2"].includes(prop)) return Math[prop];
  }
  if (typeof target === "string" || Array.isArray(target)) {
    if (prop === "length") return target.length;
  }
  if (typeof target === "object" && !target.__kind && Object.prototype.hasOwnProperty.call(target, prop)) {
    return target[prop];
  }
  return undefined;
}

function readSafeIndex(target, key) {
  if (target === null || target === undefined) {
    throw new TypeError(`Cannot read index of ${target}`);
  }
  if (key === "__proto__" || key === "constructor" || key === "prototype") {
    throw new Error("Blocked property access");
  }
  if (Array.isArray(target) || typeof target === "string") {
    return target[key];
  }
  if (typeof target === "object" && Object.prototype.hasOwnProperty.call(target, key)) {
    return target[key];
  }
  return undefined;
}

function invokeSafeMethod(target, method, args, logs) {
  if (target?.__kind === "console") {
    if (["log", "info", "warn", "error"].includes(method)) {
      logs.push(args.map(formatJsValue).join(" "));
      return undefined;
    }
    throw new Error(`Unsupported console.${method}`);
  }
  if (target?.__kind === "Math") {
    const allowed = ["abs", "ceil", "floor", "round", "max", "min", "pow", "sqrt", "random", "trunc"];
    if (allowed.includes(method)) return Math[method](...args);
    throw new Error(`Unsupported Math.${method}`);
  }
  if (target?.__kind === "JSON") {
    if (method === "stringify") return JSON.stringify(args[0], null, args[2] ?? 0);
    if (method === "parse") return JSON.parse(String(args[0]));
    throw new Error(`Unsupported JSON.${method}`);
  }
  if (target?.__kind === "Array") {
    if (method === "isArray") return Array.isArray(args[0]);
  }
  if (typeof target === "string") {
    const allowed = ["toUpperCase", "toLowerCase", "trim", "slice", "split", "includes", "startsWith", "endsWith", "replace", "repeat"];
    if (allowed.includes(method)) return target[method](...args);
    throw new Error(`Unsupported String.${method}`);
  }
  if (Array.isArray(target)) {
    const allowed = ["join", "slice", "includes", "indexOf", "reverse", "concat"];
    if (allowed.includes(method)) {
      if (method === "reverse") return [...target].reverse();
      return target[method](...args);
    }
    throw new Error(`Unsupported Array.${method}`);
  }
  throw new TypeError(`${method} is not a supported safe function`);
}

export function formatJsValue(val) {
  if (val === undefined) return "undefined";
  if (val === null) return "null";
  if (typeof val === "string") return val;
  if (typeof val === "object") {
    try {
      return JSON.stringify(val);
    } catch {
      return String(val);
    }
  }
  return String(val);
}

function tokenizeJs(src) {
  const tokens = [];
  let i = 0;
  while (i < src.length) {
    const ch = src[i];
    if (/\s/.test(ch)) {
      i += 1;
      continue;
    }
    // Line comment
    if (ch === "/" && src[i + 1] === "/") {
      while (i < src.length && src[i] !== "\n") i += 1;
      continue;
    }
    // String
    if (ch === "'" || ch === '"' || ch === "`") {
      const q = ch;
      i += 1;
      let val = "";
      while (i < src.length && src[i] !== q) {
        if (src[i] === "\\" && i + 1 < src.length) {
          const nxt = src[i + 1];
          val += nxt === "n" ? "\n" : nxt === "t" ? "\t" : nxt;
          i += 2;
        } else {
          val += src[i];
          i += 1;
        }
      }
      if (src[i] !== q) throw new SyntaxError("Unterminated string literal");
      i += 1;
      tokens.push({ type: "string", value: val });
      continue;
    }
    // Number
    if (/[0-9]/.test(ch)) {
      let num = "";
      while (i < src.length && /[0-9.]/.test(src[i])) {
        num += src[i];
        i += 1;
      }
      tokens.push({ type: "number", value: Number(num) });
      continue;
    }
    // Identifier
    if (/[A-Za-z_$]/.test(ch)) {
      let id = "";
      while (i < src.length && /[A-Za-z0-9_$]/.test(src[i])) {
        id += src[i];
        i += 1;
      }
      tokens.push({ type: "ident", value: id });
      continue;
    }
    // Multi-char ops
    const three = src.slice(i, i + 3);
    if (three === "===" || three === "!==") {
      tokens.push({ type: "op", value: three });
      i += 3;
      continue;
    }
    const two = src.slice(i, i + 2);
    if (["==", "!=", "<=", ">=", "&&", "||"].includes(two)) {
      tokens.push({ type: "op", value: two });
      i += 2;
      continue;
    }
    if ("+-*/%<>!=".includes(ch)) {
      tokens.push({ type: "op", value: ch });
      i += 1;
      continue;
    }
    if ("()[]{},.;?:".includes(ch)) {
      tokens.push({ type: "punct", value: ch });
      i += 1;
      continue;
    }
    throw new SyntaxError(`Unexpected character '${ch}'`);
  }
  return tokens;
}

/**
 * Restricted Python-like snippet evaluator (`print`, arithmetic, strings, lists, len/range/sum).
 */
export function runSafePythonSnippet(code) {
  const lines = String(code || "")
    .split(/\n|;/)
    .map((l) => l.trim())
    .filter((l) => l && !l.startsWith("#"));

  const logs = [];
  const vars = Object.create(null);

  try {
    for (const line of lines) {
      if (line.startsWith("import ") || line.startsWith("def ") || line.startsWith("class ")) {
        return {
          ok: false,
          logs,
          error: "NotImplementedError: Restricted browser Python subset supports print(), expressions, lists, and variables (no imports/functions).",
        };
      }

      const assignMatch = line.match(/^([A-Za-z_][A-Za-z0-9_]*)\s*=\s*(.+)$/);
      if (assignMatch && !line.startsWith("print(")) {
        const [, name, expr] = assignMatch;
        vars[name] = evalPyExpr(expr, vars);
        continue;
      }

      const printMatch = line.match(/^print\(([\s\S]*)\)$/);
      if (printMatch) {
        const argStr = printMatch[1].trim();
        if (!argStr) {
          logs.push("");
        } else {
          const args = splitTopLevelArgs(argStr).map((a) => evalPyExpr(a, vars));
          logs.push(args.map((v) => (Array.isArray(v) ? JSON.stringify(v) : String(v))).join(" "));
        }
        continue;
      }

      evalPyExpr(line, vars);
    }
    return { ok: true, logs };
  } catch (err) {
    return { ok: false, logs, error: `PythonSubsetError: ${err.message}` };
  }
}

function splitTopLevelArgs(str) {
  const parts = [];
  let cur = "";
  let depth = 0;
  let q = null;
  for (let i = 0; i < str.length; i += 1) {
    const ch = str[i];
    if (q) {
      cur += ch;
      if (ch === q && str[i - 1] !== "\\") q = null;
      continue;
    }
    if (ch === "'" || ch === '"') {
      q = ch;
      cur += ch;
      continue;
    }
    if (ch === "(" || ch === "[") depth += 1;
    else if (ch === ")" || ch === "]") depth -= 1;
    else if (ch === "," && depth === 0) {
      parts.push(cur.trim());
      cur = "";
      continue;
    }
    cur += ch;
  }
  if (cur.trim()) parts.push(cur.trim());
  return parts;
}

function evalPyExpr(expr, vars) {
  const trimmed = expr.trim();
  if ((trimmed.startsWith('"') && trimmed.endsWith('"')) || (trimmed.startsWith("'") && trimmed.endsWith("'"))) {
    return trimmed.slice(1, -1);
  }
  if (/^-?\d+(\.\d+)?$/.test(trimmed)) return Number(trimmed);
  if (trimmed === "True") return true;
  if (trimmed === "False") return false;
  if (trimmed === "None") return null;
  if (trimmed in vars) return vars[trimmed];

  if (trimmed.startsWith("[") && trimmed.endsWith("]")) {
    const inner = trimmed.slice(1, -1).trim();
    if (!inner) return [];
    return splitTopLevelArgs(inner).map((item) => evalPyExpr(item, vars));
  }

  const fnMatch = trimmed.match(/^(len|sum|min|max|sorted|range)\(([\s\S]*)\)$/);
  if (fnMatch) {
    const [, fn, rawArgs] = fnMatch;
    const args = rawArgs.trim() ? splitTopLevelArgs(rawArgs).map((a) => evalPyExpr(a, vars)) : [];
    if (fn === "len") return args[0]?.length ?? 0;
    if (fn === "sum") return (args[0] || []).reduce((a, b) => a + Number(b), 0);
    if (fn === "min") return Math.min(...(Array.isArray(args[0]) ? args[0] : args));
    if (fn === "max") return Math.max(...(Array.isArray(args[0]) ? args[0] : args));
    if (fn === "sorted") return [...(args[0] || [])].sort((a, b) => (a > b ? 1 : -1));
    if (fn === "range") {
      const start = args.length > 1 ? Number(args[0]) : 0;
      const stop = args.length > 1 ? Number(args[1]) : Number(args[0]);
      const step = args.length > 2 ? Number(args[2]) : 1;
      const out = [];
      for (let k = start; step > 0 ? k < stop : k > stop; k += step) {
        out.push(k);
        if (out.length > 500) break;
      }
      return out;
    }
  }

  // Fallback to safe JS expression evaluation for basic arithmetic/string concatenation
  const res = runSafeJsSnippet(trimmed);
  if (res.ok) return res.result;
  throw new Error(`Unsupported expression '${trimmed}'`);
}
