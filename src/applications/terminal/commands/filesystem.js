import { errorLine, line, span, successLine, textLines, warningLine } from "../engine/OutputFormatter.js";

function humanSize(bytes) {
  if (bytes < 1024) return `${bytes}B`;
  if (bytes < 1024 * 1024) return `${(bytes / 1024).toFixed(1)}K`;
  return `${(bytes / (1024 * 1024)).toFixed(1)}M`;
}

export function createFilesystemCommands() {
  return [
    {
      name: "touch",
      category: "filesystem",
      summary: "Create empty file(s) or update timestamps",
      usage: "touch <file ...>",
      manPage: "TOUCH(1) — Change file access and modification times, or create empty files.",
      handler: ({ args, getCwd, env, vfs }) => {
        if (args.length === 0) return { exitCode: 1, lines: [errorLine("usage: touch file ...")] };
        const home = env.get("HOME") || "/Users/sourav";
        for (const target of args) {
          const abs = vfs.normalizePath(target, getCwd(), home);
          const res = vfs.touch(abs, "/");
          if (res.error) return { exitCode: 1, lines: [errorLine(`touch: ${target}: ${res.error}`)] };
        }
        return { exitCode: 0, lines: [] };
      },
    },
    {
      name: "mkdir",
      category: "filesystem",
      summary: "Create directories",
      usage: "mkdir [-p] <directory ...>",
      manPage: "MKDIR(1) — Make directories.\n\nOPTIONS\n  -p  Create intermediate directories as required.",
      handler: ({ args, getCwd, env, vfs }) => {
        let recursive = false;
        const dirs = [];
        for (const a of args) {
          if (a === "-p") recursive = true;
          else if (!a.startsWith("-")) dirs.push(a);
        }
        if (dirs.length === 0) return { exitCode: 1, lines: [errorLine("usage: mkdir [-p] directory ...")] };
        const home = env.get("HOME") || "/Users/sourav";
        for (const d of dirs) {
          const abs = vfs.normalizePath(d, getCwd(), home);
          const res = vfs.mkdir(abs, "/", { recursive });
          if (res.error) return { exitCode: 1, lines: [errorLine(`mkdir: ${d}: ${res.error}`)] };
        }
        return { exitCode: 0, lines: [] };
      },
    },
    {
      name: "rmdir",
      category: "filesystem",
      summary: "Remove empty directories",
      usage: "rmdir <directory ...>",
      manPage: "RMDIR(1) — Remove empty directories.",
      handler: ({ args, getCwd, env, vfs }) => {
        if (args.length === 0) return { exitCode: 1, lines: [errorLine("usage: rmdir directory ...")] };
        const home = env.get("HOME") || "/Users/sourav";
        for (const d of args) {
          const abs = vfs.normalizePath(d, getCwd(), home);
          const res = vfs.rmdir(abs, "/");
          if (res.error) return { exitCode: 1, lines: [errorLine(`rmdir: ${d}: ${res.error}`)] };
        }
        return { exitCode: 0, lines: [] };
      },
    },
    {
      name: "rm",
      category: "filesystem",
      summary: "Remove files or directories safely",
      usage: "rm [-r|-R] [-f] [-y] <path ...>",
      manPage: "RM(1) — Remove directory entries.\n\nOPTIONS\n  -r, -R  Attempt to remove the file hierarchy rooted in each file argument.\n  -f      Ignore nonexistent files.\n  -y      Confirm recursive deletion without prompt.",
      handler: ({ args, getCwd, env, vfs }) => {
        let recursive = false;
        let force = false;
        let confirmed = false;
        const targets = [];
        for (const a of args) {
          if (a.startsWith("-") && a.length > 1) {
            if (a.includes("r") || a.includes("R")) recursive = true;
            if (a.includes("f")) force = true;
            if (a.includes("y")) confirmed = true;
          } else {
            targets.push(a);
          }
        }
        if (targets.length === 0) return { exitCode: 1, lines: [errorLine("usage: rm [-rf] file ...")] };
        const home = env.get("HOME") || "/Users/sourav";
        const cwd = getCwd();

        for (const t of targets) {
          const abs = vfs.normalizePath(t, cwd, home);
          const node = vfs.getNode(abs);
          if (recursive && node?.type === "dir" && !confirmed && !force) {
            const count = Object.keys(node.children || {}).length;
            if (count > 0) {
              return {
                exitCode: 1,
                lines: [
                  warningLine(`rm: '${t}' is a non-empty directory (${count} item${count === 1 ? "" : "s"}).`),
                  line([span(`Re-run with \`rm -ry ${t}\` or \`rm -rf ${t}\` to confirm recursive deletion.`, "muted")]),
                ],
              };
            }
          }

          if (abs === cwd || cwd.startsWith(`${abs}/`)) {
            return { exitCode: 1, lines: [errorLine(`rm: refusing to delete current working directory '${t}'`)] };
          }

          const res = vfs.rm(abs, "/", { recursive, force });
          if (res.error) return { exitCode: 1, lines: [errorLine(`rm: ${t}: ${res.error}`)] };
        }
        return { exitCode: 0, lines: [] };
      },
    },
    {
      name: "cp",
      category: "filesystem",
      summary: "Copy files and directories",
      usage: "cp [-r] <source> <destination>",
      manPage: "CP(1) — Copy files.\n\nOPTIONS\n  -r, -R  Copy directories recursively.",
      handler: ({ args, getCwd, env, vfs }) => {
        let recursive = false;
        const paths = [];
        for (const a of args) {
          if (a === "-r" || a === "-R" || a === "-rf") recursive = true;
          else if (!a.startsWith("-")) paths.push(a);
        }
        if (paths.length < 2) {
          return { exitCode: 1, lines: [errorLine("usage: cp [-r] source target")] };
        }
        const home = env.get("HOME") || "/Users/sourav";
        const cwd = getCwd();
        const src = vfs.normalizePath(paths[0], cwd, home);
        const dest = vfs.normalizePath(paths[1], cwd, home);
        const res = vfs.cp(src, dest, "/", { recursive });
        if (res.error) return { exitCode: 1, lines: [errorLine(res.error)] };
        return { exitCode: 0, lines: [] };
      },
    },
    {
      name: "mv",
      category: "filesystem",
      summary: "Move or rename files and directories",
      usage: "mv <source> <destination>",
      manPage: "MV(1) — Move/rename files or directories.",
      handler: ({ args, getCwd, env, vfs }) => {
        const paths = args.filter((a) => !a.startsWith("-"));
        if (paths.length < 2) {
          return { exitCode: 1, lines: [errorLine("usage: mv source target")] };
        }
        const home = env.get("HOME") || "/Users/sourav";
        const cwd = getCwd();
        const src = vfs.normalizePath(paths[0], cwd, home);
        const dest = vfs.normalizePath(paths[1], cwd, home);
        const res = vfs.mv(src, dest, "/");
        if (res.error) return { exitCode: 1, lines: [errorLine(res.error)] };
        return { exitCode: 0, lines: [] };
      },
    },
    {
      name: "cat",
      category: "filesystem",
      summary: "Concatenate and print files",
      usage: "cat [-n] [file ...]",
      manPage: "CAT(1) — Concatenate and print files.\n\nOPTIONS\n  -n  Number the output lines.",
      handler: ({ args, stdin, getCwd, env, vfs }) => {
        let numbered = false;
        const files = [];
        for (const a of args) {
          if (a === "-n") numbered = true;
          else if (!a.startsWith("-")) files.push(a);
        }

        let content;
        if (files.length === 0) {
          content = stdin ?? "";
        } else {
          const home = env.get("HOME") || "/Users/sourav";
          const cwd = getCwd();
          const chunks = [];
          for (const f of files) {
            const abs = vfs.normalizePath(f, cwd, home);
            const res = vfs.readFile(abs, "/");
            if (res.error) return { exitCode: 1, lines: [errorLine(`cat: ${f}: ${res.error}`)] };
            chunks.push(res.content);
          }
          content = chunks.join("\n");
        }

        const rawLines = content.endsWith("\n") ? content.slice(0, -1).split("\n") : content.split("\n");
        if (content === "") return { exitCode: 0, lines: [] };
        if (!numbered) return { exitCode: 0, lines: rawLines.map((l) => line(l)) };

        return {
          exitCode: 0,
          lines: rawLines.map((l, idx) =>
            line([span(`${String(idx + 1).padStart(5, " ")}  `, "muted"), span(l)])
          ),
        };
      },
    },
    {
      name: "less",
      category: "filesystem",
      summary: "Interactive file pager",
      usage: "less <file>",
      manPage: "LESS(1) — Opposite of more; interactive pager.\nControls: j/k or arrows to scroll, Space/b for page, q to quit.",
      handler: ({ args, stdin, getCwd, env, vfs, isPipedOut }) => {
        let title = "stdin";
        let content = stdin ?? "";
        if (args[0]) {
          const home = env.get("HOME") || "/Users/sourav";
          const abs = vfs.normalizePath(args[0], getCwd(), home);
          const res = vfs.readFile(abs, "/");
          if (res.error) return { exitCode: 1, lines: [errorLine(`less: ${args[0]}: ${res.error}`)] };
          content = res.content;
          title = args[0];
        }
        if (isPipedOut) return { exitCode: 0, lines: textLines(content) };
        return {
          exitCode: 0,
          lines: [],
          interactiveApp: { type: "pager", title, content },
        };
      },
    },
    {
      name: "more",
      category: "filesystem",
      summary: "File perusal filter for viewing text",
      usage: "more <file>",
      manPage: "MORE(1) — File perusal filter. Controls: Space/Enter to advance, q to quit.",
      handler: ({ args, stdin, getCwd, env, vfs, isPipedOut }) => {
        let title = "stdin";
        let content = stdin ?? "";
        if (args[0]) {
          const home = env.get("HOME") || "/Users/sourav";
          const abs = vfs.normalizePath(args[0], getCwd(), home);
          const res = vfs.readFile(abs, "/");
          if (res.error) return { exitCode: 1, lines: [errorLine(`more: ${args[0]}: ${res.error}`)] };
          content = res.content;
          title = args[0];
        }
        if (isPipedOut) return { exitCode: 0, lines: textLines(content) };
        return {
          exitCode: 0,
          lines: [],
          interactiveApp: { type: "pager", title, content },
        };
      },
    },
    {
      name: "head",
      category: "filesystem",
      summary: "Display first lines of a file",
      usage: "head [-n count] [file ...]",
      manPage: "HEAD(1) — Output the first part of files (default 10 lines).",
      handler: ({ args, stdin, getCwd, env, vfs }) => {
        let count = 10;
        const files = [];
        for (let i = 0; i < args.length; i += 1) {
          if (args[i] === "-n" && args[i + 1]) {
            count = Math.max(1, Number(args[i + 1]) || 10);
            i += 1;
          } else if (/^-\d+$/.test(args[i])) {
            count = Math.max(1, Number(args[i].slice(1)));
          } else if (!args[i].startsWith("-")) {
            files.push(args[i]);
          }
        }
        let content = stdin ?? "";
        if (files[0]) {
          const home = env.get("HOME") || "/Users/sourav";
          const res = vfs.readFile(vfs.normalizePath(files[0], getCwd(), home), "/");
          if (res.error) return { exitCode: 1, lines: [errorLine(`head: ${files[0]}: ${res.error}`)] };
          content = res.content;
        }
        const rows = content.split("\n").slice(0, count);
        return { exitCode: 0, lines: rows.map((r) => line(r)) };
      },
    },
    {
      name: "tail",
      category: "filesystem",
      summary: "Display last lines of a file",
      usage: "tail [-n count] [file ...]",
      manPage: "TAIL(1) — Output the last part of files (default 10 lines).",
      handler: ({ args, stdin, getCwd, env, vfs }) => {
        let count = 10;
        const files = [];
        for (let i = 0; i < args.length; i += 1) {
          if (args[i] === "-n" && args[i + 1]) {
            count = Math.max(1, Number(args[i + 1]) || 10);
            i += 1;
          } else if (/^-\d+$/.test(args[i])) {
            count = Math.max(1, Number(args[i].slice(1)));
          } else if (!args[i].startsWith("-")) {
            files.push(args[i]);
          }
        }
        let content = stdin ?? "";
        if (files[0]) {
          const home = env.get("HOME") || "/Users/sourav";
          const res = vfs.readFile(vfs.normalizePath(files[0], getCwd(), home), "/");
          if (res.error) return { exitCode: 1, lines: [errorLine(`tail: ${files[0]}: ${res.error}`)] };
          content = res.content;
        }
        const cleaned = content.endsWith("\n") ? content.slice(0, -1) : content;
        const rows = cleaned ? cleaned.split("\n").slice(-count) : [];
        return { exitCode: 0, lines: rows.map((r) => line(r)) };
      },
    },
    {
      name: "file",
      category: "filesystem",
      summary: "Determine file type",
      usage: "file <path ...>",
      manPage: "FILE(1) — Determine virtual file type.",
      handler: ({ args, getCwd, env, vfs }) => {
        if (!args[0]) return { exitCode: 1, lines: [errorLine("usage: file path ...")] };
        const home = env.get("HOME") || "/Users/sourav";
        const cwd = getCwd();
        const out = [];
        for (const p of args) {
          const abs = vfs.normalizePath(p, cwd, home);
          const st = vfs.stat(abs, "/");
          if (!st) {
            out.push(errorLine(`${p}: cannot open (No such file or directory)`));
            continue;
          }
          if (st.type === "dir") {
            out.push(line(`${p}: directory`));
            continue;
          }
          const ext = p.split(".").pop()?.toLowerCase();
          let desc = "ASCII text";
          if (ext === "json") desc = "JSON data";
          else if (ext === "js" || ext === "ts" || ext === "tsx") desc = "JavaScript/TypeScript source, UTF-8 text";
          else if (ext === "md") desc = "Markdown document, UTF-8 text";
          else if (ext === "pdf") desc = "PDF document, version 1.4";
          else if (ext === "png" || ext === "jpg") desc = "Image asset reference";
          else if (ext === "sol") desc = "Solidity smart contract source";
          else if (st.size === 0) desc = "empty";
          out.push(line(`${p}: ${desc}`));
        }
        return { exitCode: 0, lines: out };
      },
    },
    {
      name: "stat",
      category: "filesystem",
      summary: "Display file status and metadata",
      usage: "stat <path>",
      manPage: "STAT(1) — Display virtual file or directory metadata.",
      handler: ({ args, getCwd, env, vfs }) => {
        if (!args[0]) return { exitCode: 1, lines: [errorLine("usage: stat path")] };
        const home = env.get("HOME") || "/Users/sourav";
        const abs = vfs.normalizePath(args[0], getCwd(), home);
        const st = vfs.stat(abs, "/");
        if (!st) return { exitCode: 1, lines: [errorLine(`stat: ${args[0]}: No such file or directory`)] };
        return {
          exitCode: 0,
          lines: [
            line(`  File: ${st.path}`),
            line(`  Type: ${st.type === "dir" ? "directory" : "regular file"}   Size: ${st.size} bytes`),
            line(`Access: (${st.permissions})   Uid: (501/${st.owner})   Gid: (20/${st.group})`),
            line(`Create: ${new Date(st.ctime).toLocaleString()}`),
            line(`Modify: ${new Date(st.mtime).toLocaleString()}`),
          ],
        };
      },
    },
    {
      name: "du",
      category: "filesystem",
      summary: "Estimate file space usage",
      usage: "du [-sh] [path ...]",
      manPage: "DU(1) — Display disk usage statistics for virtual paths.",
      handler: ({ args, getCwd, env, vfs }) => {
        let human = false;
        const targets = [];
        for (const a of args) {
          if (a.startsWith("-") && a.includes("h")) human = true;
          else if (!a.startsWith("-")) targets.push(a);
        }
        if (targets.length === 0) targets.push(".");
        const home = env.get("HOME") || "/Users/sourav";
        const cwd = getCwd();
        const out = [];
        for (const t of targets) {
          const abs = vfs.normalizePath(t, cwd, home);
          const res = vfs.getDiskUsage(abs, "/");
          if (res.error) return { exitCode: 1, lines: [errorLine(`du: ${t}: ${res.error}`)] };
          const sizeLabel = human ? humanSize(res.bytes) : String(Math.ceil(res.bytes / 512));
          out.push(line(`${sizeLabel.padStart(6, " ")}\t${t}`));
        }
        return { exitCode: 0, lines: out };
      },
    },
    {
      name: "wc",
      category: "filesystem",
      summary: "Count lines, words, and characters/bytes",
      usage: "wc [-l] [-w] [-c] [file ...]",
      manPage: "WC(1) — Word, line, character, and byte count.",
      handler: ({ args, stdin, getCwd, env, vfs }) => {
        const flags = new Set();
        const files = [];
        for (const a of args) {
          if (a.startsWith("-") && a.length > 1) {
            for (const ch of a.slice(1)) flags.add(ch);
          } else {
            files.push(a);
          }
        }
        const showAll = flags.size === 0;
        const formatCounts = (text, label = "") => {
          const lineCount = text === "" ? 0 : (text.match(/\n/g) || []).length + (text.endsWith("\n") ? 0 : 1);
          const wordCount = text.trim() ? text.trim().split(/\s+/).length : 0;
          const byteCount = text.length;
          const cols = [];
          if (showAll || flags.has("l")) cols.push(String(lineCount).padStart(7, " "));
          if (showAll || flags.has("w")) cols.push(String(wordCount).padStart(7, " "));
          if (showAll || flags.has("c") || flags.has("m")) cols.push(String(byteCount).padStart(7, " "));
          return `${cols.join(" ")}${label ? ` ${label}` : ""}`;
        };

        if (files.length === 0) {
          return { exitCode: 0, lines: [line(formatCounts(stdin ?? ""))] };
        }
        const home = env.get("HOME") || "/Users/sourav";
        const cwd = getCwd();
        const out = [];
        for (const f of files) {
          const res = vfs.readFile(vfs.normalizePath(f, cwd, home), "/");
          if (res.error) return { exitCode: 1, lines: [errorLine(`wc: ${f}: ${res.error}`)] };
          out.push(line(formatCounts(res.content, f)));
        }
        return { exitCode: 0, lines: out };
      },
    },
    {
      name: "chmod",
      category: "filesystem",
      summary: "Change file mode bits (simulated)",
      usage: "chmod <+x|-x|mode> <file>",
      manPage: "CHMOD(1) — Change simulated permissions on a virtual file.",
      handler: ({ args, getCwd, env, vfs }) => {
        if (args.length < 2) return { exitCode: 1, lines: [errorLine("usage: chmod mode file")] };
        const home = env.get("HOME") || "/Users/sourav";
        const res = vfs.chmod(args[0], vfs.normalizePath(args[1], getCwd(), home), "/");
        if (res.error) return { exitCode: 1, lines: [errorLine(`chmod: ${res.error}`)] };
        return { exitCode: 0, lines: [successLine(`Updated permissions on ${args[1]}`)] };
      },
    },
  ];
}
