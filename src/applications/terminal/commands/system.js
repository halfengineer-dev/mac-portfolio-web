import { OWNER_PROFILE } from "../../../constants/systemData.js";
import { errorLine, infoLine, line, span, successLine, textLines } from "../engine/OutputFormatter.js";

const PORTFOLIO_MAN_PAGE = `PORTFOLIO(7) — Sourav Dubey Interactive macOS Tahoe Environment

NAME
  portfolio — explore Sourav Dubey's projects, skills, and credentials via CLI

SYNOPSIS
  about | skills | experience | education | projects [name] | contact | resume | socials

DESCRIPTION
  This macOS Tahoe Terminal integrates directly with the desktop portfolio workspace.
  Explore the virtual filesystem under ~/Projects and ~/Documents, or run portfolio
  commands to inspect work or launch desktop windows.

DESKTOP INTEGRATION
  open Resume.pdf          Launch Resume Preview window
  open Projects/Jikeleza   Open Jikeleza in Finder
  open Contact             Open Contacts card
  open -a Safari           Open Safari Engineering Articles
  ssh sourav@portfolio     Connect to interactive Portfolio Workstation shell
  npm run dev              Boot simulated Vite dev preview server`;

const CATEGORIES = [
  { id: "portfolio", title: "Portfolio Exploration" },
  { id: "navigation", title: "Navigation & Discovery" },
  { id: "filesystem", title: "Files & Directories" },
  { id: "text", title: "Text Processing & Pipes" },
  { id: "developer", title: "Developer & Build Tools" },
  { id: "git", title: "Version Control (Git)" },
  { id: "network", title: "Network & Desktop Open" },
  { id: "utilities", title: "System Monitors & Fun" },
  { id: "system", title: "Shell & System" },
];

export function createSystemCommands(sessionStartedAt = Date.now()) {
  return [
    {
      name: "clear",
      category: "system",
      summary: "Clear the terminal viewport",
      usage: "clear",
      manPage: "CLEAR(1) — Clear the terminal screen without deleting command history.",
      handler: () => ({ exitCode: 0, lines: [], clearScreen: true }),
    },
    {
      name: "history",
      category: "system",
      summary: "Display command history",
      usage: "history [-c] [n]",
      manPage: "HISTORY(1) — Display or clear command history.\n\nOPTIONS\n  -c  Clear command history.",
      handler: ({ args, history }) => {
        if (args[0] === "-c") {
          history.clear();
          return { exitCode: 0, lines: [successLine("Command history cleared.")] };
        }
        const entries = history.list();
        const limit = args[0] && /^\d+$/.test(args[0]) ? Number(args[0]) : entries.length;
        const slice = entries.slice(-limit);
        const offset = entries.length - slice.length;
        return {
          exitCode: 0,
          lines: slice.map((item, idx) =>
            line([
              span(`${String(offset + idx + 1).padStart(5, " ")}  `, "muted"),
              span(item.command),
            ])
          ),
        };
      },
    },
    {
      name: "date",
      category: "system",
      summary: "Display current date and time",
      usage: "date [-u]",
      manPage: "DATE(1) — Display current local or UTC (-u) date and time.",
      handler: ({ args }) => {
        const now = new Date();
        return {
          exitCode: 0,
          lines: [line(args.includes("-u") ? now.toUTCString() : now.toString())],
        };
      },
    },
    {
      name: "cal",
      category: "system",
      summary: "Display a calendar for the current month",
      usage: "cal [month year]",
      manPage: "CAL(1) — Display a calendar.",
      handler: ({ args }) => {
        const now = new Date();
        const year = args[1] ? Number(args[1]) : now.getFullYear();
        const month = args[0] ? Math.max(0, Math.min(11, Number(args[0]) - 1)) : now.getMonth();
        const monthNames = [
          "January", "February", "March", "April", "May", "June",
          "July", "August", "September", "October", "November", "December",
        ];
        const header = `${monthNames[month]} ${year}`;
        const pad = Math.max(0, Math.floor((20 - header.length) / 2));
        const out = [
          line([span(" ".repeat(pad) + header, "info")]),
          line([span("Su Mo Tu We Th Fr Sa", "muted")]),
        ];
        const firstDay = new Date(year, month, 1).getDay();
        const daysInMonth = new Date(year, month + 1, 0).getDate();
        let row = [];
        for (let i = 0; i < firstDay; i += 1) row.push(span("   "));
        for (let d = 1; d <= daysInMonth; d += 1) {
          const isToday =
            d === now.getDate() && month === now.getMonth() && year === now.getFullYear();
          const str = String(d).padStart(2, " ") + " ";
          row.push(span(str, isToday ? "success" : "default"));
          if ((firstDay + d) % 7 === 0) {
            out.push(line(row));
            row = [];
          }
        }
        if (row.length > 0) out.push(line(row));
        return { exitCode: 0, lines: out };
      },
    },
    {
      name: "whoami",
      category: "system",
      summary: "Print effective user name",
      usage: "whoami",
      manPage: "WHOAMI(1) — Display effective user id (sourav).",
      handler: ({ env }) => ({ exitCode: 0, lines: [line(env.get("USER") || "sourav")] }),
    },
    {
      name: "hostname",
      category: "system",
      summary: "Print system host name",
      usage: "hostname",
      manPage: "HOSTNAME(1) — Print simulated host name.",
      handler: ({ env }) => ({ exitCode: 0, lines: [line(env.get("HOSTNAME") || "macbook")] }),
    },
    {
      name: "uname",
      category: "system",
      summary: "Print simulated macOS system information",
      usage: "uname [-a|-s|-n|-r|-m]",
      manPage: "UNAME(1) — Print simulated operating system name and kernel details.",
      handler: ({ args }) => {
        const flags = args.join("");
        if (flags.includes("a")) {
          return {
            exitCode: 0,
            lines: [
              line("Darwin macbook.local 26.5.2 Darwin Kernel Version 26.5.2: macOS Tahoe Simulator arm64"),
            ],
          };
        }
        if (flags.includes("r")) return { exitCode: 0, lines: [line("26.5.2")] };
        if (flags.includes("m")) return { exitCode: 0, lines: [line("arm64")] };
        if (flags.includes("n")) return { exitCode: 0, lines: [line("macbook.local")] };
        return { exitCode: 0, lines: [line("Darwin")] };
      },
    },
    {
      name: "uptime",
      category: "system",
      summary: "Show how long the terminal session has been running",
      usage: "uptime",
      manPage: "UPTIME(1) — Show session uptime.",
      handler: () => {
        const elapsedSec = Math.max(1, Math.floor((Date.now() - sessionStartedAt) / 1000));
        const mins = Math.floor(elapsedSec / 60);
        const secs = elapsedSec % 60;
        const nowStr = new Date().toTimeString().slice(0, 8);
        return {
          exitCode: 0,
          lines: [
            line(`${nowStr}  up ${mins}m ${secs}s, 1 user, load averages: 1.42 1.28 1.19 (simulated)`),
          ],
        };
      },
    },
    {
      name: "env",
      category: "system",
      summary: "Print shell environment variables",
      usage: "env",
      manPage: "ENV(1) — Print current environment variables.",
      handler: ({ env }) => ({
        exitCode: 0,
        lines: Object.entries(env.allVars())
          .sort(([a], [b]) => a.localeCompare(b))
          .map(([k, v]) => line([span(`${k}=`, "info"), span(v)])),
      }),
    },
    {
      name: "printenv",
      category: "system",
      summary: "Print all or specified environment variables",
      usage: "printenv [NAME]",
      manPage: "PRINTENV(1) — Print out the values of environment variables.",
      handler: ({ args, env }) => {
        if (args[0]) {
          const val = env.get(args[0]);
          if (val === undefined) return { exitCode: 1, lines: [] };
          return { exitCode: 0, lines: [line(val)] };
        }
        return {
          exitCode: 0,
          lines: Object.entries(env.allVars()).map(([k, v]) => line(`${k}=${v}`)),
        };
      },
    },
    {
      name: "export",
      category: "system",
      summary: "Set environment variables",
      usage: "export KEY=VALUE",
      manPage: "EXPORT(1) — Set export attribute for shell variables.",
      handler: ({ args, env }) => {
        if (args.length === 0) {
          return {
            exitCode: 0,
            lines: Object.entries(env.allVars()).map(([k, v]) => line(`declare -x ${k}="${v}"`)),
          };
        }
        for (const item of args) {
          const eq = item.indexOf("=");
          if (eq <= 0) return { exitCode: 1, lines: [errorLine(`export: not valid in this context: ${item}`)] };
          const key = item.slice(0, eq);
          const val = item.slice(eq + 1);
          if (!env.set(key, val)) {
            return { exitCode: 1, lines: [errorLine(`export: invalid identifier '${key}'`)] };
          }
        }
        return { exitCode: 0, lines: [] };
      },
    },
    {
      name: "unset",
      category: "system",
      summary: "Remove environment variables",
      usage: "unset KEY ...",
      handler: ({ args, env }) => {
        for (const k of args) env.unset(k);
        return { exitCode: 0, lines: [] };
      },
    },
    {
      name: "alias",
      category: "system",
      summary: "Define or display command aliases",
      usage: "alias [name='value']",
      manPage: "ALIAS(1) — Define or display shell command aliases.",
      handler: ({ args, env }) => {
        if (args.length === 0) {
          return {
            exitCode: 0,
            lines: Object.entries(env.allAliases())
              .sort(([a], [b]) => a.localeCompare(b))
              .map(([k, v]) => line([span(`${k}=`, "info"), span(`'${v}'`, "success")])),
          };
        }
        for (const arg of args) {
          const eq = arg.indexOf("=");
          if (eq <= 0) {
            const existing = env.getAlias(arg);
            if (!existing) return { exitCode: 1, lines: [errorLine(`alias: ${arg}: not found`)] };
            return { exitCode: 0, lines: [line(`${arg}='${existing}'`)] };
          }
          const name = arg.slice(0, eq);
          const val = arg.slice(eq + 1);
          env.setAlias(name, val);
        }
        return { exitCode: 0, lines: [] };
      },
    },
    {
      name: "unalias",
      category: "system",
      summary: "Remove command alias",
      usage: "unalias <name>",
      manPage: "UNALIAS(1) — Remove an alias definition.",
      handler: ({ args, env }) => {
        if (!args[0]) return { exitCode: 1, lines: [errorLine("unalias: not enough arguments")] };
        if (!env.removeAlias(args[0])) {
          return { exitCode: 1, lines: [errorLine(`unalias: no such hash table element: ${args[0]}`)] };
        }
        return { exitCode: 0, lines: [] };
      },
    },
    {
      name: "type",
      category: "system",
      summary: "Describe how a command name would be interpreted",
      usage: "type <command ...>",
      manPage: "TYPE(1) — Indicate how each name would be interpreted if used as a command.",
      handler: ({ args, env, registry }) => {
        if (args.length === 0) return { exitCode: 1, lines: [] };
        const out = [];
        let code = 0;
        for (const name of args) {
          const aliasVal = env.getAlias(name);
          if (aliasVal) {
            out.push(line(`${name} is an alias for ${aliasVal}`));
          } else if (registry.has(name)) {
            out.push(line(`${name} is a shell builtin / simulator command (/usr/local/bin/${name})`));
          } else {
            out.push(errorLine(`${name} not found`));
            code = 1;
          }
        }
        return { exitCode: code, lines: out };
      },
    },
    {
      name: "source",
      category: "system",
      summary: "Load exports and aliases from a shell script (e.g. ~/.zshrc)",
      usage: "source <file>",
      manPage: "SOURCE(1) — Read and apply export/alias statements from a virtual shell config file.",
      handler: ({ args, getCwd, env, vfs }) => {
        const target = args[0] || "~/.zshrc";
        const res = vfs.readFile(vfs.normalizePath(target, getCwd(), env.get("HOME")), "/");
        if (res.error) return { exitCode: 1, lines: [errorLine(`source: ${res.error}: ${target}`)] };
        const { applied } = env.loadRcContent(res.content);
        return { exitCode: 0, lines: [successLine(`Sourced ${target} (${applied} directives applied)`)] };
      },
    },
    {
      name: "help",
      category: "system",
      summary: "Display categorized commands or help for a category",
      usage: "help [category | command]",
      examples: ["help", "help filesystem", "help portfolio", "help developer"],
      manPage: "HELP(1) — Show categorized commands available in Sourav's macOS Terminal simulator.",
      handler: ({ args, registry }) => {
        const filter = args[0]?.toLowerCase();
        if (filter) {
          const cmd = registry.get(filter);
          if (cmd) {
            return {
              exitCode: 0,
              lines: [
                line([span(cmd.name, "success"), span(` — ${cmd.summary}`)]),
                line([span("Usage: ", "muted"), span(cmd.usage)]),
                ...(cmd.examples?.length
                  ? [line([span("Examples: ", "muted"), span(cmd.examples.join("  |  "))])]
                  : []),
              ],
            };
          }

          const cat = CATEGORIES.find((c) => c.id === filter);
          if (cat) {
            const cmds = registry.listByCategory(cat.id);
            return {
              exitCode: 0,
              lines: [
                line([span(`=== ${cat.title} ===`, "info")]),
                ...cmds.map((c) =>
                  line([span(`  ${c.name.padEnd(14, " ")}`, "success"), span(c.summary, "muted")])
                ),
              ],
            };
          }
        }

        const out = [
          line([span("Sourav's macOS Tahoe Terminal — Command Reference", "info")]),
          line([span("Type `help <category>` or `man <command>` for detailed manuals.", "muted")]),
          line(""),
        ];

        for (const cat of CATEGORIES) {
          const cmds = registry.listByCategory(cat.id);
          if (cmds.length === 0) continue;
          out.push(line([span(`${cat.title} (${cat.id})`, "warning")]));
          const names = cmds.map((c) => c.name).join(", ");
          out.push(line([span(`  ${names}`, "default")]));
        }

        out.push(line(""));
        out.push(
          line([
            span("Tip: Try ", "muted"),
            span("about", "success"),
            span(", ", "muted"),
            span("projects", "success"),
            span(", ", "muted"),
            span("ssh sourav@portfolio", "success"),
            span(", or ", "muted"),
            span("npm run dev", "success"),
          ])
        );
        return { exitCode: 0, lines: out };
      },
    },
    {
      name: "man",
      category: "system",
      summary: "Display manual page for a command",
      usage: "man <command | portfolio>",
      examples: ["man ls", "man git", "man portfolio"],
      manPage: "MAN(1) — Format and display the on-line manual pages.",
      handler: ({ args, registry }) => {
        const target = args[0]?.toLowerCase();
        if (!target) return { exitCode: 1, lines: [errorLine("What manual page do you want?")] };
        if (target === "portfolio") {
          return { exitCode: 0, lines: textLines(PORTFOLIO_MAN_PAGE) };
        }
        const cmd = registry.get(target);
        if (!cmd) {
          return { exitCode: 1, lines: [errorLine(`No manual entry for ${target}`)] };
        }
        const page =
          cmd.manPage ||
          `${cmd.name.toUpperCase()}(1) — ${cmd.summary}\n\nSYNOPSIS\n  ${cmd.usage}`;
        return { exitCode: 0, lines: textLines(page) };
      },
    },
    {
      name: "apropos",
      category: "system",
      summary: "Search manual page names and descriptions",
      usage: "apropos <keyword>",
      manPage: "APROPOS(1) — Search the command descriptions for keyword.",
      handler: ({ args, registry }) => {
        const q = args[0]?.toLowerCase();
        if (!q) return { exitCode: 1, lines: [errorLine("apropos what?")] };
        const hits = registry
          .list()
          .filter(
            (c) =>
              c.name.toLowerCase().includes(q) ||
              c.summary.toLowerCase().includes(q) ||
              c.category.toLowerCase().includes(q)
          );
        if (hits.length === 0) return { exitCode: 1, lines: [line(`${q}: nothing appropriate`)] };
        return {
          exitCode: 0,
          lines: hits.map((c) => line(`${c.name}(1) - ${c.summary}`)),
        };
      },
    },
    {
      name: "whatis",
      category: "system",
      summary: "Display one-line manual page description",
      usage: "whatis <command>",
      manPage: "WHATIS(1) — Display short command summary.",
      handler: ({ args, registry }) => {
        if (!args[0]) return { exitCode: 1, lines: [errorLine("whatis what?")] };
        const cmd = registry.get(args[0]);
        if (!cmd) return { exitCode: 1, lines: [line(`${args[0]}: nothing appropriate`)] };
        return { exitCode: 0, lines: [line(`${cmd.name}(1) - ${cmd.summary}`)] };
      },
    },
    {
      name: "sudo",
      category: "system",
      summary: "Playful simulated superuser prefix (browser-safe)",
      usage: "sudo <command>",
      manPage: "SUDO(8) — Simulated superuser prompt. Always runs safely inside the browser sandbox.",
      handler: async ({ args, executeCommand }) => {
        if (args.length === 0) {
          return { exitCode: 1, lines: [errorLine("usage: sudo command ...")] };
        }
        if (args[0] === "rm" && args.includes("-rf") && args.includes("/")) {
          return {
            exitCode: 1,
            lines: [
              errorLine("sudo: nice try! Protecting Macintosh HD from accidental obliteration."),
              infoLine(`(Sourav's portfolio runtime stays safe in the browser sandbox.)`),
            ],
          };
        }
        if (args[0] === "whoami") {
          return { exitCode: 0, lines: [line("root (simulated — actual privileges remain sandboxed)")] };
        }
        if (args[0] === "make" && args[1] === "sandwich") {
          return { exitCode: 0, lines: [successLine("Okay. 🥪 (xkcd #149 approved)")] };
        }
        const subCmd = args.join(" ");
        const res = await executeCommand(subCmd);
        return {
          exitCode: res.exitCode,
          lines: [
            line([span("[sudo] simulated elevation for sourav: ok", "muted")]),
            ...(res.lines || []),
          ],
          clearScreen: res.clearScreen,
          interactiveApp: res.interactiveApp,
        };
      },
    },
    {
      name: "reset",
      category: "system",
      summary: "Reset virtual filesystem or terminal state",
      usage: "reset [--vfs]",
      manPage: "RESET(1) — Clear screen or restore default virtual filesystem with --vfs.",
      handler: async ({ args, vfs }) => {
        if (args.includes("--vfs")) {
          await vfs.reset();
          return {
            exitCode: 0,
            lines: [successLine("Virtual filesystem restored to factory portfolio snapshot.")],
          };
        }
        return { exitCode: 0, lines: [], clearScreen: true };
      },
    },
    {
      name: "welcome",
      category: "system",
      summary: "Display Sourav's portfolio welcome message",
      usage: "welcome",
      handler: () => ({
        exitCode: 0,
        lines: [
          successLine("Welcome to my portfolio!"),
          line("Explore. Learn. Connect."),
          infoLine("Type 'help', 'about', 'projects', or 'ls' to get started."),
        ],
      }),
    },
    {
      name: "desktop",
      category: "system",
      summary: "Manage desktop widgets and folders (clear, restore, widgets, icons)",
      usage: "desktop <clear|restore|widgets on|widgets off|icons on|icons off>",
      examples: ["desktop clear", "desktop restore", "desktop widgets off"],
      manPage: "DESKTOP(1) — Control macOS desktop widgets, icons, and hero visibility from Terminal.",
      handler: ({ args, desktopActions }) => {
        const sub = args[0]?.toLowerCase();
        if (!sub || sub === "help") {
          return {
            exitCode: 0,
            lines: textLines(
              "usage: desktop <command>\n\nCommands:\n  clear          Clear all widgets, folders, and icons from desktop\n  restore        Restore default desktop widgets, folders, and title\n  widgets off    Hide all desktop widgets\n  widgets on     Restore all desktop widgets\n  icons off      Hide all desktop folders & icons\n  icons on       Restore all desktop folders & icons"
            ),
          };
        }
        if (sub === "clear") {
          desktopActions?.clearWholeDesktop?.();
          return { exitCode: 0, lines: [successLine("Cleared whole desktop (widgets, folders, and icons hidden).")] };
        }
        if (sub === "restore") {
          desktopActions?.restoreDefaultDesktop?.();
          return { exitCode: 0, lines: [successLine("Restored default desktop widgets, folders, and icons.")] };
        }
        if (sub === "widgets") {
          const on = args[1] !== "off";
          desktopActions?.setAllWidgets?.(on);
          return { exitCode: 0, lines: [successLine(`Desktop widgets ${on ? "restored" : "hidden"}.`)] };
        }
        if (sub === "icons") {
          const on = args[1] !== "off";
          desktopActions?.setAllIcons?.(on);
          return { exitCode: 0, lines: [successLine(`Desktop folders & icons ${on ? "restored" : "hidden"}.`)] };
        }
        return { exitCode: 1, lines: [errorLine(`desktop: unknown subcommand '${sub}'`)] };
      },
    },
    {
      name: "exit",
      category: "system",
      summary: "Exit the current terminal tab or SSH session",
      usage: "exit",
      manPage: "EXIT(1) — Close current terminal session or tab.",
      handler: () => ({
        exitCode: 0,
        lines: [line([span("[Process completed]", "muted")])],
        exitSession: true,
      }),
    },
  ];
}
