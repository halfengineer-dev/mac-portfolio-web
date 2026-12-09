import { errorLine, line, span, textLines } from "../engine/OutputFormatter.js";

function readInputLines({ args, stdin, getCwd, env, vfs, cmdName }) {
  const fileArgs = args.filter((a) => !a.startsWith("-"));
  if (fileArgs.length === 0) {
    if (stdin === null || stdin === undefined) return { error: null, rows: [] };
    const clean = stdin.endsWith("\n") ? stdin.slice(0, -1) : stdin;
    return { error: null, rows: clean ? clean.split("\n") : [] };
  }
  const home = env.get("HOME") || "/Users/sourav";
  const cwd = getCwd();
  const rows = [];
  for (const f of fileArgs) {
    const res = vfs.readFile(vfs.normalizePath(f, cwd, home), "/");
    if (res.error) return { error: `${cmdName}: ${f}: ${res.error}`, rows: [] };
    const clean = res.content.endsWith("\n") ? res.content.slice(0, -1) : res.content;
    if (clean) rows.push(...clean.split("\n"));
  }
  return { error: null, rows };
}

export function createTextCommands() {
  return [
    {
      name: "echo",
      category: "text",
      summary: "Write arguments to standard output",
      usage: "echo [-n] [string ...]",
      manPage: "ECHO(1) — Write arguments to standard output.",
      handler: ({ args }) => {
        let noNewline = false;
        let start = 0;
        if (args[0] === "-n") {
          noNewline = true;
          start = 1;
        }
        const text = args.slice(start).join(" ");
        return {
          exitCode: 0,
          lines: textLines(text),
          noNewline,
        };
      },
    },
    {
      name: "printf",
      category: "text",
      summary: "Formatted output",
      usage: "printf <format> [arguments ...]",
      manPage: "PRINTF(1) — Format and print data (supports %s, %d, \\n, \\t).",
      handler: ({ args }) => {
        if (!args[0]) return { exitCode: 0, lines: [] };
        let fmt = args[0].replace(/\\n/g, "\n").replace(/\\t/g, "\t");
        let argIdx = 1;
        fmt = fmt.replace(/%([sd])/g, (_, spec) => {
          const val = args[argIdx++] ?? "";
          return spec === "d" ? String(Number(val) || 0) : String(val);
        });
        return { exitCode: 0, lines: textLines(fmt) };
      },
    },
    {
      name: "grep",
      category: "text",
      summary: "Search lines matching a pattern",
      usage: "grep [-i] [-v] [-n] [-c] <pattern> [file ...]",
      examples: ["ls -la | grep Projects", "cat skills.txt | grep React"],
      manPage: "GREP(1) — File pattern searcher.\n\nOPTIONS\n  -i  Case-insensitive matching.\n  -v  Invert match.\n  -n  Prefix each line with line number.\n  -c  Print only a count of matching lines.",
      handler: ({ args, stdin, getCwd, env, vfs }) => {
        let ignoreCase = false;
        let invert = false;
        let lineNum = false;
        let countOnly = false;
        const positional = [];

        for (const a of args) {
          if (a.startsWith("-") && a.length > 1) {
            if (a.includes("i")) ignoreCase = true;
            if (a.includes("v")) invert = true;
            if (a.includes("n")) lineNum = true;
            if (a.includes("c")) countOnly = true;
          } else {
            positional.push(a);
          }
        }

        const pattern = positional[0];
        if (!pattern) return { exitCode: 2, lines: [errorLine("usage: grep [-ivnc] pattern [file ...]")] };

        const files = positional.slice(1);
        const { error, rows } = readInputLines({ args: files, stdin, getCwd, env, vfs, cmdName: "grep" });
        if (error) return { exitCode: 2, lines: [errorLine(error)] };

        let regex;
        try {
          regex = new RegExp(pattern, ignoreCase ? "i" : "");
        } catch {
          const escaped = pattern.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
          regex = new RegExp(escaped, ignoreCase ? "i" : "");
        }

        const matched = [];
        rows.forEach((row, idx) => {
          const hit = regex.test(row);
          if ((hit && !invert) || (!hit && invert)) {
            matched.push({ num: idx + 1, text: row });
          }
        });

        if (countOnly) {
          return { exitCode: matched.length > 0 ? 0 : 1, lines: [line(String(matched.length))] };
        }

        const out = matched.map((m) => {
          const spans = [];
          if (lineNum) spans.push(span(`${m.num}:`, "muted"));
          if (!invert) {
            const matchObj = m.text.match(regex);
            if (matchObj && matchObj.index !== undefined && matchObj[0]) {
              const idx = matchObj.index;
              const len = matchObj[0].length;
              if (idx > 0) spans.push(span(m.text.slice(0, idx)));
              spans.push(span(m.text.slice(idx, idx + len), "warning"));
              if (idx + len < m.text.length) spans.push(span(m.text.slice(idx + len)));
            } else {
              spans.push(span(m.text));
            }
          } else {
            spans.push(span(m.text));
          }
          return line(spans);
        });

        return { exitCode: matched.length > 0 ? 0 : 1, lines: out };
      },
    },
    {
      name: "sort",
      category: "text",
      summary: "Sort lines of text",
      usage: "sort [-r] [-n] [-u] [file ...]",
      manPage: "SORT(1) — Sort lines of text files.\n\nOPTIONS\n  -r  Reverse sort order.\n  -n  Numeric sort.\n  -u  Unique lines only.",
      handler: ({ args, stdin, getCwd, env, vfs }) => {
        const flags = new Set();
        const files = [];
        for (const a of args) {
          if (a.startsWith("-") && a.length > 1) {
            for (const c of a.slice(1)) flags.add(c);
          } else files.push(a);
        }
        const { error, rows } = readInputLines({ args: files, stdin, getCwd, env, vfs, cmdName: "sort" });
        if (error) return { exitCode: 1, lines: [errorLine(error)] };

        let sorted = [...rows].sort((a, b) =>
          flags.has("n") ? Number(a) - Number(b) : a.localeCompare(b)
        );
        if (flags.has("r")) sorted.reverse();
        if (flags.has("u")) sorted = [...new Set(sorted)];
        return { exitCode: 0, lines: sorted.map((r) => line(r)) };
      },
    },
    {
      name: "uniq",
      category: "text",
      summary: "Report or omit repeated adjacent lines",
      usage: "uniq [-c] [file]",
      manPage: "UNIQ(1) — Filter out repeated adjacent lines in a file or pipeline.",
      handler: ({ args, stdin, getCwd, env, vfs }) => {
        const count = args.includes("-c");
        const files = args.filter((a) => !a.startsWith("-"));
        const { error, rows } = readInputLines({ args: files, stdin, getCwd, env, vfs, cmdName: "uniq" });
        if (error) return { exitCode: 1, lines: [errorLine(error)] };

        const out = [];
        for (let i = 0; i < rows.length; i += 1) {
          let run = 1;
          while (i + 1 < rows.length && rows[i + 1] === rows[i]) {
            run += 1;
            i += 1;
          }
          out.push(line(count ? `${String(run).padStart(4, " ")} ${rows[i]}` : rows[i]));
        }
        return { exitCode: 0, lines: out };
      },
    },
    {
      name: "cut",
      category: "text",
      summary: "Remove sections from each line of files",
      usage: "cut -d <delim> -f <field> [file]",
      manPage: "CUT(1) — Cut out selected portions of each line (supports -d and -f).",
      handler: ({ args, stdin, getCwd, env, vfs }) => {
        let delim = "\t";
        let fieldSpec = null;
        const files = [];
        for (let i = 0; i < args.length; i += 1) {
          if (args[i] === "-d" && args[i + 1] !== undefined) {
            delim = args[i + 1];
            i += 1;
          } else if (args[i].startsWith("-d") && args[i].length > 2) {
            delim = args[i].slice(2);
          } else if (args[i] === "-f" && args[i + 1]) {
            fieldSpec = args[i + 1];
            i += 1;
          } else if (args[i].startsWith("-f") && args[i].length > 2) {
            fieldSpec = args[i].slice(2);
          } else if (!args[i].startsWith("-")) {
            files.push(args[i]);
          }
        }
        if (!fieldSpec) return { exitCode: 1, lines: [errorLine("usage: cut [-d delim] -f list [file]")] };
        const fields = fieldSpec.split(",").map((n) => Math.max(1, Number(n) || 1));
        const { error, rows } = readInputLines({ args: files, stdin, getCwd, env, vfs, cmdName: "cut" });
        if (error) return { exitCode: 1, lines: [errorLine(error)] };
        const out = rows.map((r) => {
          const parts = r.split(delim);
          return line(fields.map((f) => parts[f - 1] ?? "").join(delim));
        });
        return { exitCode: 0, lines: out };
      },
    },
    {
      name: "tr",
      category: "text",
      summary: "Translate or delete characters",
      usage: "tr [-d] <set1> [set2]",
      manPage: "TR(1) — Translate characters from stdin (supports character ranges like a-z A-Z).",
      handler: ({ args, stdin }) => {
        const del = args.includes("-d");
        const sets = args.filter((a) => !a.startsWith("-"));
        if (sets.length === 0) return { exitCode: 1, lines: [errorLine("usage: tr [-d] set1 [set2]")] };
        const expandSet = (s) => {
          if (s === "a-z") return "abcdefghijklmnopqrstuvwxyz";
          if (s === "A-Z") return "ABCDEFGHIJKLMNOPQRSTUVWXYZ";
          if (s === "0-9") return "0123456789";
          if (s === "[:lower:]") return "abcdefghijklmnopqrstuvwxyz";
          if (s === "[:upper:]") return "ABCDEFGHIJKLMNOPQRSTUVWXYZ";
          return s;
        };
        const s1 = expandSet(sets[0]);
        const s2 = expandSet(sets[1] || "");
        const input = stdin ?? "";
        let result = "";
        for (const ch of input) {
          const idx = s1.indexOf(ch);
          if (idx !== -1) {
            if (!del) result += s2[Math.min(idx, s2.length - 1)] ?? ch;
          } else {
            result += ch;
          }
        }
        return { exitCode: 0, lines: textLines(result) };
      },
    },
    {
      name: "sed",
      category: "text",
      summary: "Stream editor for basic s/old/new/[g] substitutions",
      usage: "sed 's/pattern/replacement/[g]' [file]",
      manPage: "SED(1) — Stream editor subset supporting s/find/replace/[gi] expressions.",
      handler: ({ args, stdin, getCwd, env, vfs }) => {
        const expr = args[0];
        if (!expr) return { exitCode: 1, lines: [errorLine("usage: sed 's/old/new/[g]' [file]")] };
        const match = expr.match(/^s(.)(.*?)\1(.*?)\1([gi]*)$/);
        if (!match) {
          return { exitCode: 1, lines: [errorLine(`sed: unsupported expression '${expr}' (use s/old/new/[g])`)] };
        }
        const [, , pat, rep, flags] = match;
        const { error, rows } = readInputLines({ args: args.slice(1), stdin, getCwd, env, vfs, cmdName: "sed" });
        if (error) return { exitCode: 1, lines: [errorLine(error)] };

        const regex = new RegExp(pat, flags);
        return {
          exitCode: 0,
          lines: rows.map((r) => line(r.replace(regex, rep))),
        };
      },
    },
    {
      name: "awk",
      category: "text",
      summary: "Pattern scanning subset (supports {print $1, $2...})",
      usage: "awk [-F delim] '{print $1}' [file]",
      manPage: "AWK(1) — Pattern-directed scanning subset supporting -F and {print $n} field extraction.",
      handler: ({ args, stdin, getCwd, env, vfs }) => {
        let delim = null;
        const rest = [];
        for (let i = 0; i < args.length; i += 1) {
          if (args[i] === "-F" && args[i + 1]) {
            delim = args[i + 1];
            i += 1;
          } else if (args[i].startsWith("-F") && args[i].length > 2) {
            delim = args[i].slice(2);
          } else {
            rest.push(args[i]);
          }
        }
        const program = rest[0];
        if (!program) return { exitCode: 1, lines: [errorLine("usage: awk [-F fs] '{print $1}' [file]")] };
        const printMatch = program.match(/\{\s*print\s+(.+?)\s*\}/);
        if (!printMatch) {
          return { exitCode: 1, lines: [errorLine("awk: subset supports '{print $1, ...}' actions")] };
        }
        const exprs = printMatch[1].split(",").map((s) => s.trim());
        const { error, rows } = readInputLines({ args: rest.slice(1), stdin, getCwd, env, vfs, cmdName: "awk" });
        if (error) return { exitCode: 1, lines: [errorLine(error)] };

        const out = rows.map((r) => {
          const fields = delim ? r.split(delim) : r.trim().split(/\s+/);
          const rendered = exprs
            .map((ex) => {
              if (ex === "$0") return r;
              if (ex === "NF") return String(fields.length);
              const m = ex.match(/^\$(\d+)$/);
              if (m) return fields[Number(m[1]) - 1] ?? "";
              if ((ex.startsWith('"') && ex.endsWith('"')) || (ex.startsWith("'") && ex.endsWith("'"))) {
                return ex.slice(1, -1);
              }
              return ex;
            })
            .join(" ");
          return line(rendered);
        });
        return { exitCode: 0, lines: out };
      },
    },
    {
      name: "diff",
      category: "text",
      summary: "Compare two files line by line",
      usage: "diff <file1> <file2>",
      manPage: "DIFF(1) — Compare files line by line.",
      handler: ({ args, getCwd, env, vfs }) => {
        const files = args.filter((a) => !a.startsWith("-"));
        if (files.length < 2) return { exitCode: 2, lines: [errorLine("usage: diff file1 file2")] };
        const home = env.get("HOME") || "/Users/sourav";
        const cwd = getCwd();
        const r1 = vfs.readFile(vfs.normalizePath(files[0], cwd, home), "/");
        const r2 = vfs.readFile(vfs.normalizePath(files[1], cwd, home), "/");
        if (r1.error) return { exitCode: 2, lines: [errorLine(`diff: ${files[0]}: ${r1.error}`)] };
        if (r2.error) return { exitCode: 2, lines: [errorLine(`diff: ${files[1]}: ${r2.error}`)] };

        const a = r1.content.split("\n");
        const b = r2.content.split("\n");
        const maxLen = Math.max(a.length, b.length);
        const out = [];
        for (let i = 0; i < maxLen; i += 1) {
          if (a[i] !== b[i]) {
            if (a[i] !== undefined) out.push(line([span(`< ${a[i]}`, "error")]));
            if (b[i] !== undefined) out.push(line([span(`> ${b[i]}`, "success")]));
          }
        }
        return { exitCode: out.length > 0 ? 1 : 0, lines: out };
      },
    },
  ];
}
