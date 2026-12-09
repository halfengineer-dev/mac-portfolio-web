import { errorLine, line, span, textLines } from "../engine/OutputFormatter.js";

function formatSize(bytes, human = false) {
  if (!human) return String(bytes);
  if (bytes < 1024) return `${bytes}B`;
  if (bytes < 1024 * 1024) return `${(bytes / 1024).toFixed(1)}K`;
  return `${(bytes / (1024 * 1024)).toFixed(1)}M`;
}

function formatDate(ts) {
  const d = new Date(ts || Date.now());
  const months = ["Jan", "Feb", "Mar", "Apr", "May", "Jun", "Jul", "Aug", "Sep", "Oct", "Nov", "Dec"];
  const m = months[d.getMonth()];
  const day = String(d.getDate()).padStart(2, " ");
  const hh = String(d.getHours()).padStart(2, "0");
  const mm = String(d.getMinutes()).padStart(2, "0");
  return `${m} ${day} ${hh}:${mm}`;
}

export function createNavigationCommands() {
  return [
    {
      name: "pwd",
      category: "navigation",
      summary: "Print current working directory",
      usage: "pwd",
      manPage: "PWD(1) — Print working directory name.\n\nSYNOPSIS\n  pwd\n\nDESCRIPTION\n  Writes the full pathname of the current virtual working directory to standard output.",
      handler: ({ getCwd }) => ({
        exitCode: 0,
        lines: [line(getCwd())],
      }),
    },
    {
      name: "cd",
      category: "navigation",
      summary: "Change the current working directory",
      usage: "cd [directory | ~ | - | ..]",
      examples: ["cd Projects", "cd ..", "cd ~", "cd -"],
      manPage: "CD(1) — Change working directory.\n\nSYNOPSIS\n  cd [dir]\n\nDESCRIPTION\n  Changes the shell working directory. With no arguments, changes to $HOME.\n  Use `cd -` to toggle back to $OLDPWD.",
      handler: ({ args, getCwd, setCwd, env, vfs }) => {
        const home = env.get("HOME") || "/Users/sourav";
        let target = args[0];
        if (!target) {
          target = home;
        } else if (target === "-") {
          target = env.get("OLDPWD") || home;
        }
        const cwd = getCwd();
        const abs = vfs.normalizePath(target, cwd, home);
        const node = vfs.getNode(abs);
        if (!node) {
          return { exitCode: 1, lines: [errorLine(`cd: no such file or directory: ${target}`)] };
        }
        if (node.type !== "dir") {
          return { exitCode: 1, lines: [errorLine(`cd: not a directory: ${target}`)] };
        }
        setCwd(abs);
        if (args[0] === "-") {
          return { exitCode: 0, lines: [line(abs)] };
        }
        return { exitCode: 0, lines: [] };
      },
    },
    {
      name: "ls",
      category: "navigation",
      summary: "List directory contents",
      usage: "ls [-lahAC] [path ...]",
      examples: ["ls", "ls -la", "ls -lh Documents"],
      manPage: "LS(1) — List directory contents.\n\nOPTIONS\n  -a  Include directory entries whose names begin with a dot (.).\n  -A  List all entries except . and ..\n  -l  Use a long listing format.\n  -h  With -l, print human-readable sizes.\n  -C  Force multi-column formatting.",
      handler: ({ args, getCwd, env, vfs, isPipedOut }) => {
        const flags = new Set();
        const targets = [];
        for (const arg of args) {
          if (arg.startsWith("-") && arg.length > 1) {
            for (const ch of arg.slice(1)) flags.add(ch);
          } else {
            targets.push(arg);
          }
        }
        if (targets.length === 0) targets.push(".");

        const all = flags.has("a");
        const almostAll = flags.has("A");
        const longFmt = flags.has("l");
        const human = flags.has("h");
        const cwd = getCwd();
        const home = env.get("HOME") || "/Users/sourav";
        const out = [];
        let exitCode = 0;

        for (let tIdx = 0; tIdx < targets.length; tIdx += 1) {
          const t = targets[tIdx];
          const abs = vfs.normalizePath(t, cwd, home);
          const res = vfs.listDir(abs, "/", { all, almostAll });
          if (res.error) {
            out.push(errorLine(`ls: ${t}: ${res.error}`));
            exitCode = 1;
            continue;
          }
          if (targets.length > 1 && !res.isFile) {
            if (tIdx > 0) out.push(line(""));
            out.push(line([span(`${t}:`, "muted")]));
          }

          if (longFmt) {
            if (!res.isFile) {
              out.push(line([span(`total ${res.entries.length * 8}`, "muted")]));
            }
            for (const entry of res.entries) {
              const typeChar = entry.type === "dir" ? "d" : "-";
              const perms = `${typeChar}${entry.permissions}`;
              const sizeStr = formatSize(entry.size, human).padStart(6, " ");
              const dateStr = formatDate(entry.mtime);
              const tone =
                entry.type === "dir"
                  ? "dir"
                  : entry.executable
                  ? "exec"
                  : "default";
              const suffix = entry.type === "dir" ? "/" : "";
              out.push(
                line([
                  span(`${perms}  `, "muted"),
                  span(`${entry.owner.padEnd(6, " ")} ${entry.group.padEnd(5, " ")} `, "muted"),
                  span(`${sizeStr} `, "default"),
                  span(`${dateStr} `, "muted"),
                  span(`${entry.name}${suffix}`, tone),
                ])
              );
            }
          } else if (isPipedOut) {
            for (const entry of res.entries) {
              const tone = entry.type === "dir" ? "dir" : entry.executable ? "exec" : "default";
              out.push(line([span(entry.name, tone)]));
            }
          } else {
            const spans = [];
            res.entries.forEach((entry, idx) => {
              const tone = entry.type === "dir" ? "dir" : entry.executable ? "exec" : "default";
              const suffix = entry.type === "dir" ? "/" : "";
              spans.push(span(`${entry.name}${suffix}`, tone));
              if (idx < res.entries.length - 1) spans.push(span("   "));
            });
            if (spans.length > 0) out.push(line(spans));
          }
        }

        return { exitCode, lines: out };
      },
    },
    {
      name: "tree",
      category: "navigation",
      summary: "Display directory hierarchy as a tree",
      usage: "tree [-a] [-L level] [dir]",
      examples: ["tree", "tree -L 2 Projects"],
      manPage: "TREE(1) — List contents of directories in a tree-like format.\n\nOPTIONS\n  -a       Show hidden files.\n  -L depth Max display depth of the directory tree.",
      handler: ({ args, getCwd, env, vfs }) => {
        let showAll = false;
        let maxDepth = 4;
        let target = ".";
        for (let i = 0; i < args.length; i += 1) {
          if (args[i] === "-a") showAll = true;
          else if (args[i] === "-L" && args[i + 1]) {
            maxDepth = Math.max(1, Math.min(8, Number(args[i + 1]) || 4));
            i += 1;
          } else if (!args[i].startsWith("-")) {
            target = args[i];
          }
        }
        const home = env.get("HOME") || "/Users/sourav";
        const abs = vfs.normalizePath(target, getCwd(), home);
        const node = vfs.getNode(abs);
        if (!node) return { exitCode: 1, lines: [errorLine(`tree: ${target}: No such directory`)] };
        if (node.type !== "dir") return { exitCode: 0, lines: [line(target)] };

        const lines = [line([span(target === "." ? "." : abs, "dir")])];
        let dirs = 0;
        let files = 0;

        const walk = (dirNode, prefix, depth) => {
          if (depth > maxDepth) return;
          const names = Object.keys(dirNode.children || {})
            .filter((n) => showAll || !n.startsWith("."))
            .sort((a, b) => a.localeCompare(b));

          names.forEach((name, idx) => {
            const isLast = idx === names.length - 1;
            const child = dirNode.children[name];
            const connector = isLast ? "└── " : "├── ";
            const nextPrefix = prefix + (isLast ? "    " : "│   ");
            if (child.type === "dir") {
              dirs += 1;
              lines.push(line([span(prefix + connector, "muted"), span(name, "dir")]));
              walk(child, nextPrefix, depth + 1);
            } else {
              files += 1;
              lines.push(
                line([
                  span(prefix + connector, "muted"),
                  span(name, child.executable ? "exec" : "default"),
                ])
              );
            }
          });
        };

        walk(node, "", 1);
        lines.push(line(""));
        lines.push(line([span(`${dirs} directories, ${files} files`, "muted")]));
        return { exitCode: 0, lines };
      },
    },
    {
      name: "find",
      category: "navigation",
      summary: "Search for files and directories in the virtual filesystem",
      usage: "find [path] [-name pattern] [-type f|d]",
      examples: ["find . -name '*.txt'", "find Projects -type f"],
      manPage: "FIND(1) — Search a file hierarchy.\n\nOPTIONS\n  -name pattern  Match filename glob (* and ?).\n  -type f|d      Filter by file (f) or directory (d).",
      handler: ({ args, getCwd, env, vfs }) => {
        let start = ".";
        let type = null;
        let namePattern = null;
        for (let i = 0; i < args.length; i += 1) {
          const arg = args[i];
          if (arg === "-type" && args[i + 1]) {
            type = args[i + 1];
            i += 1;
          } else if ((arg === "-name" || arg === "-iname") && args[i + 1]) {
            namePattern = { pattern: args[i + 1], insensitive: arg === "-iname" };
            i += 1;
          } else if (!arg.startsWith("-")) {
            start = arg;
          }
        }

        let nameRegex = null;
        if (namePattern) {
          const escaped = namePattern.pattern
            .replace(/[.+^${}()|[\]\\]/g, "\\$&")
            .replace(/\*/g, ".*")
            .replace(/\?/g, ".");
          nameRegex = new RegExp(`^${escaped}$`, namePattern.insensitive ? "i" : "");
        }

        const home = env.get("HOME") || "/Users/sourav";
        const absStart = vfs.normalizePath(start, getCwd(), home);
        const res = vfs.find(absStart, "/", { type, nameRegex });
        if (res.error) return { exitCode: 1, lines: [errorLine(res.error)] };

        const cwd = getCwd();
        const lines = res.results.map((r) => {
          let display = r.path;
          if (!start.startsWith("/") && cwd !== "/") {
            if (r.path === cwd) display = ".";
            else if (r.path.startsWith(`${cwd}/`)) display = `./${r.path.slice(cwd.length + 1)}`;
          }
          return line([span(display, r.node.type === "dir" ? "dir" : "default")]);
        });
        return { exitCode: 0, lines };
      },
    },
    {
      name: "which",
      category: "navigation",
      summary: "Locate a command in the shell registry",
      usage: "which <command ...>",
      manPage: "WHICH(1) — Locate a program file in the user's PATH.",
      handler: ({ args, registry, env }) => {
        if (args.length === 0) return { exitCode: 1, lines: [] };
        const out = [];
        let code = 0;
        for (const cmd of args) {
          if (env.getAlias(cmd)) {
            out.push(line(`${cmd}: aliased to ${env.getAlias(cmd)}`));
          } else if (registry.has(cmd)) {
            out.push(line(`/usr/local/bin/${cmd}`));
          } else {
            out.push(errorLine(`${cmd} not found`));
            code = 1;
          }
        }
        return { exitCode: code, lines: out };
      },
    },
    {
      name: "whereis",
      category: "navigation",
      summary: "Locate binary and manual paths for a command",
      usage: "whereis <command>",
      manPage: "WHEREIS(1) — Locate the binary and manual page files for a command.",
      handler: ({ args, registry }) => {
        if (!args[0]) return { exitCode: 1, lines: textLines("usage: whereis command", "muted") };
        const cmd = args[0];
        if (!registry.has(cmd)) return { exitCode: 1, lines: [line(`${cmd}:`)] };
        return {
          exitCode: 0,
          lines: [line(`${cmd}: /usr/local/bin/${cmd} /usr/share/man/man1/${cmd}.1`)],
        };
      },
    },
  ];
}
