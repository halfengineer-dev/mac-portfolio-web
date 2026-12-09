import { SIMULATED_PACKAGES } from "../config/terminal.config.js";
import { OWNER_PROFILE } from "../../../constants/systemData.js";
import { errorLine, infoLine, line, span, successLine, textLines, warningLine } from "../engine/OutputFormatter.js";
import { formatJsValue, runSafeJsSnippet, runSafePythonSnippet } from "../engine/SafeEvaluators.js";

function sleep(ms, signal) {
  return new Promise((resolve, reject) => {
    if (signal?.aborted) {
      reject(new Error("Aborted"));
      return;
    }
    const timer = setTimeout(() => {
      signal?.removeEventListener("abort", onAbort);
      resolve();
    }, ms);
    const onAbort = () => {
      clearTimeout(timer);
      reject(new Error("Aborted"));
    };
    signal?.addEventListener("abort", onAbort, { once: true });
  });
}

function getDockerContainers(env) {
  const raw = env.get("__DOCKER_CONTAINERS");
  if (raw) {
    try {
      return JSON.parse(raw);
    } catch {
      // fallthrough
    }
  }
  return [
    {
      id: "8f3a19c2d41e",
      image: "postgres:16-alpine",
      command: "docker-entrypoint.s…",
      status: "Up 3 hours (simulated)",
      ports: "0.0.0.0:5432->5432/tcp",
      name: "jikeleza-db",
      running: true,
    },
    {
      id: "4b7c22e90a11",
      image: "redis:7-alpine",
      command: "redis-server",
      status: "Up 3 hours (simulated)",
      ports: "0.0.0.0:6379->6379/tcp",
      name: "portfolio-cache",
      running: true,
    },
  ];
}

function saveDockerContainers(env, list) {
  env.set("__DOCKER_CONTAINERS", JSON.stringify(list));
}

export function createDeveloperCommands() {
  return [
    {
      name: "node",
      category: "developer",
      summary: "Safe JavaScript expression/script sandbox simulator",
      usage: "node [-v | -e 'code' | file.js]",
      examples: ["node --version", "node -e \"console.log('Hello Sourav')\""],
      manPage: "NODE(1) — Browser-safe Node.js subset simulator (no eval/new Function; supports console.log, Math, JSON, strings, arrays, variables).",
      handler: ({ args, getCwd, env, vfs }) => {
        if (args.length === 0) {
          return {
            exitCode: 0,
            lines: [
              infoLine("Node.js v22.14.0 (Safe Browser Subset)"),
              line([span("Pass -e \"console.log('Hello')\" or a .js file path.", "muted")]),
            ],
          };
        }
        if (args[0] === "-v" || args[0] === "--version") {
          return { exitCode: 0, lines: [line("v22.14.0")] };
        }
        let code;
        if (args[0] === "-e" || args[0] === "--eval") {
          code = args.slice(1).join(" ");
        } else {
          const home = env.get("HOME") || "/Users/sourav";
          const res = vfs.readFile(vfs.normalizePath(args[0], getCwd(), home), "/");
          if (res.error) return { exitCode: 1, lines: [errorLine(`node: ${args[0]}: ${res.error}`)] };
          code = res.content;
        }

        const evalRes = runSafeJsSnippet(code);
        const out = evalRes.logs.map((l) => line(l));
        if (!evalRes.ok) {
          out.push(errorLine(evalRes.error));
          return { exitCode: 1, lines: out };
        }
        if (evalRes.logs.length === 0 && evalRes.result !== undefined && args[0] === "-e") {
          out.push(line(formatJsValue(evalRes.result)));
        }
        return { exitCode: 0, lines: out };
      },
    },
    {
      name: "npm",
      category: "developer",
      summary: "Simulated Node Package Manager",
      usage: "npm <--version|init|install|list|run>",
      examples: ["npm init -y", "npm install gsap", "npm run dev"],
      manPage: "NPM(1) — Simulated npm CLI operating on virtual package.json files.\n\nCOMMANDS\n  init [-y]      Create package.json\n  install [pkg]  Install simulated packages into package.json\n  list           Show dependencies\n  run <script>   Run package.json script (try `npm run dev`!)",
      handler: async ({ args, getCwd, env, vfs, emitLine, signal }) => {
        const sub = args[0];
        const home = env.get("HOME") || "/Users/sourav";
        const cwd = vfs.normalizePath(getCwd(), "/", home);
        const pkgPath = cwd === "/" ? "/package.json" : `${cwd}/package.json`;

        if (!sub || sub === "--help") {
          return {
            exitCode: 0,
            lines: textLines("npm <command>\n\nUsage:\n  npm --version\n  npm init [-y]\n  npm install [pkg ...]\n  npm list\n  npm run [script]"),
          };
        }
        if (sub === "--version" || sub === "-v") {
          return { exitCode: 0, lines: [line("10.9.2")] };
        }

        if (sub === "init") {
          const folderName = cwd.split("/").filter(Boolean).pop() || "app";
          const pkg = {
            name: folderName.toLowerCase().replace(/[^a-z0-9-]/g, "-"),
            version: "1.0.0",
            description: "",
            main: "index.js",
            scripts: {
              dev: "vite",
              build: "vite build",
              test: 'echo "Error: no test specified" && exit 1',
            },
            author: OWNER_PROFILE.name,
            license: "MIT",
          };
          const jsonStr = JSON.stringify(pkg, null, 2) + "\n";
          vfs.writeFile(pkgPath, jsonStr, "/");
          return {
            exitCode: 0,
            lines: [
              infoLine(`Wrote to ${pkgPath}:`),
              ...textLines(jsonStr),
            ],
          };
        }

        if (sub === "install" || sub === "i") {
          const pkgNames = args.slice(1).filter((a) => !a.startsWith("-"));
          let pkgObj = {
            name: cwd.split("/").filter(Boolean).pop() || "project",
            version: "1.0.0",
            dependencies: {},
          };
          const existing = vfs.readFile(pkgPath, "/");
          if (!existing.error) {
            try {
              pkgObj = JSON.parse(existing.content);
            } catch {
              // ignore
            }
          }
          if (!pkgObj.dependencies) pkgObj.dependencies = {};

          const toInstall =
            pkgNames.length > 0 ? pkgNames : Object.keys(pkgObj.dependencies);

          if (toInstall.length === 0) {
            return {
              exitCode: 0,
              lines: [warningLine("No packages specified and no dependencies in package.json.")],
            };
          }

          emitLine?.(line([span("⠋ resolving simulated registry metadata...", "muted")]));
          await sleep(180, signal);
          emitLine?.(line([span("⠙ fetching tarballs (browser simulation, zero network requests)...", "muted")]));
          await sleep(220, signal);

          for (const rawName of toInstall) {
            const cleanName = rawName.split("@")[0];
            const known = SIMULATED_PACKAGES[cleanName];
            pkgObj.dependencies[cleanName] = known ? `^${known.version}` : "^1.0.0";
          }

          vfs.writeFile(pkgPath, JSON.stringify(pkgObj, null, 2) + "\n", "/");
          return {
            exitCode: 0,
            lines: [
              successLine(`added ${toInstall.length} package${toInstall.length === 1 ? "" : "s"} in 0.4s (simulated)`),
              line([span(`Updated ${pkgPath}`, "muted")]),
            ],
          };
        }

        if (sub === "list" || sub === "ls") {
          const existing = vfs.readFile(pkgPath, "/");
          if (existing.error) {
            return { exitCode: 0, lines: [line(`${cwd} (empty — no package.json)`)] };
          }
          try {
            const pkg = JSON.parse(existing.content);
            const deps = Object.entries(pkg.dependencies || {});
            return {
              exitCode: 0,
              lines: [
                line([span(`${pkg.name}@${pkg.version}`, "info"), span(` ${cwd}`, "muted")]),
                ...(deps.length > 0
                  ? deps.map(([k, v], i) =>
                      line(`${i === deps.length - 1 ? "└── " : "├── "}${k}@${v}`)
                    )
                  : [line([span("└── (no dependencies)", "muted")])]),
              ],
            };
          } catch {
            return { exitCode: 1, lines: [errorLine("npm: invalid package.json")] };
          }
        }

        if (sub === "run") {
          const script = args[1];
          if (!script) {
            const existing = vfs.readFile(pkgPath, "/");
            if (existing.error) return { exitCode: 1, lines: [errorLine("npm ERR! Missing package.json")] };
            const pkg = JSON.parse(existing.content);
            const entries = Object.entries(pkg.scripts || {});
            return {
              exitCode: 0,
              lines: [
                line("Lifecycle scripts available:"),
                ...entries.map(([k, v]) => line([span(`  ${k}`, "success"), span(` -> ${v}`, "muted")])),
              ],
            };
          }

          if (script === "dev") {
            emitLine?.(line([span("> vite", "muted")]));
            await sleep(180, signal);
            emitLine?.(line([span("  VITE v8.4.2  ready in 142 ms (simulated)", "success")]));
            return {
              exitCode: 0,
              lines: [],
              interactiveApp: {
                type: "devserver",
                projectName: cwd.split("/").filter(Boolean).pop() || "sourav-portfolio",
                cwd,
                port: 5173,
              },
            };
          }

          if (script === "build") {
            emitLine?.(line([span("> vite build", "muted")]));
            await sleep(220, signal);
            return {
              exitCode: 0,
              lines: [
                line([span("✓ 184 modules transformed (simulated)", "success")]),
                line("dist/index.html   0.93 kB | gzip: 0.47 kB"),
                successLine("✓ built in 240ms"),
              ],
            };
          }

          return {
            exitCode: 0,
            lines: [infoLine(`Executed simulated script '${script}'`)],
          };
        }

        return { exitCode: 1, lines: [errorLine(`npm: unknown command '${sub}'`)] };
      },
    },
    {
      name: "npx",
      category: "developer",
      summary: "Execute simulated package binaries",
      usage: "npx <command> [args]",
      handler: async ({ args, executeCommand }) => {
        if (!args[0]) return { exitCode: 1, lines: [errorLine("usage: npx <package> [args]")] };
        const tool = args[0];
        if (tool === "cowsay" || tool === "figlet") {
          return executeCommand(`${tool} ${args.slice(1).map((a) => `"${a}"`).join(" ")}`);
        }
        return {
          exitCode: 0,
          lines: [
            infoLine(`npx (simulated): executing ${tool} ${args.slice(1).join(" ")}`),
            line([span("Done (no external packages downloaded).", "muted")]),
          ],
        };
      },
    },
    {
      name: "bun",
      category: "developer",
      summary: "Simulated Bun JavaScript runtime & package manager",
      usage: "bun <--version|init|install|run>",
      handler: async ({ args, getCwd, env, vfs, emitLine, signal }) => {
        const sub = args[0];
        if (!sub || sub === "--version" || sub === "-v") {
          return { exitCode: 0, lines: [line("1.2.4")] };
        }
        if (sub === "init") {
          const home = env.get("HOME") || "/Users/sourav";
          const cwd = vfs.normalizePath(getCwd(), "/", home);
          const pkgPath = `${cwd}/package.json`;
          vfs.writeFile(
            pkgPath,
            JSON.stringify(
              { name: cwd.split("/").pop() || "bun-app", module: "index.ts", type: "module" },
              null,
              2
            ) + "\n",
            "/"
          );
          vfs.touch(`${cwd}/index.ts`, "/");
          return {
            exitCode: 0,
            lines: [successLine("✓ Created package.json and index.ts (bun init simulated)")],
          };
        }
        if (sub === "install" || sub === "add") {
          emitLine?.(line([span("bun add v1.2.4 (simulated)", "muted")]));
          await sleep(160, signal);
          return { exitCode: 0, lines: [successLine("Installed packages in 18ms (simulated)")] };
        }
        return { exitCode: 0, lines: [infoLine(`bun ${args.join(" ")} (simulated)`)] };
      },
    },
    {
      name: "python3",
      category: "developer",
      summary: "Restricted Python-like snippet simulator",
      usage: "python3 [-V | -c 'code' | file.py]",
      examples: ["python3 --version", "python3 -c \"print('Hello World')\""],
      manPage: "PYTHON3(1) — Restricted Python subset simulator (supports print(), variables, lists, len/sum/min/max/sorted/range).",
      handler: ({ args, getCwd, env, vfs }) => {
        if (args.length === 0) {
          return {
            exitCode: 0,
            lines: [
              infoLine("Python 3.13.2 (Restricted Browser Subset)"),
              line([span("Pass -c \"print('Hello World')\" or a .py file.", "muted")]),
            ],
          };
        }
        if (args[0] === "-V" || args[0] === "--version") {
          return { exitCode: 0, lines: [line("Python 3.13.2")] };
        }
        let code;
        if (args[0] === "-c") {
          code = args.slice(1).join(" ");
        } else {
          const home = env.get("HOME") || "/Users/sourav";
          const res = vfs.readFile(vfs.normalizePath(args[0], getCwd(), home), "/");
          if (res.error) return { exitCode: 1, lines: [errorLine(`python3: can't open file '${args[0]}': ${res.error}`)] };
          code = res.content;
        }
        const res = runSafePythonSnippet(code);
        const out = res.logs.map((l) => line(l));
        if (!res.ok) {
          out.push(errorLine(res.error));
          return { exitCode: 1, lines: out };
        }
        return { exitCode: 0, lines: out };
      },
    },
    {
      name: "pip",
      category: "developer",
      summary: "Simulated Python package installer",
      usage: "pip <--version|list|install pkg>",
      handler: ({ args }) => {
        const sub = args[0];
        if (!sub || sub === "--version" || sub === "-V") {
          return { exitCode: 0, lines: [line("pip 25.0.1 (simulated)")] };
        }
        if (sub === "list") {
          return {
            exitCode: 0,
            lines: [
              line("Package    Version"),
              line("---------- -------"),
              line("pip        25.0.1"),
              line("pytest     8.3.4"),
            ],
          };
        }
        if (sub === "install") {
          return {
            exitCode: 0,
            lines: [
              infoLine(`Simulated pip install: ${args.slice(1).join(", ") || "(none)"}`),
              line([span("Note: Arbitrary PyPI downloads are disabled in browser mode.", "muted")]),
            ],
          };
        }
        return { exitCode: 1, lines: [errorLine(`pip: unknown command '${sub}'`)] };
      },
    },
    {
      name: "docker",
      category: "developer",
      summary: "Educational Docker container simulator",
      usage: "docker <--version|ps|images|run|stop|rm|compose>",
      manPage: "DOCKER(1) — Simulated Docker CLI for educational demonstration (no real containers run).",
      handler: ({ args, env }) => {
        const sub = args[0];
        if (!sub || sub === "--version" || sub === "-v") {
          return { exitCode: 0, lines: [line("Docker version 27.5.1, build sim-portfolio (simulated)")] };
        }
        const containers = getDockerContainers(env);

        if (sub === "ps") {
          const all = args.includes("-a");
          const visible = all ? containers : containers.filter((c) => c.running);
          return {
            exitCode: 0,
            lines: [
              line([span("SIMULATED DOCKER CONTAINERS (educational preview)", "muted")]),
              line("CONTAINER ID   IMAGE                COMMAND                  STATUS                    NAMES"),
              ...visible.map((c) =>
                line(
                  `${c.id.slice(0, 12).padEnd(15)}${c.image.padEnd(21)}${c.command.padEnd(25)}${c.status.padEnd(26)}${c.name}`
                )
              ),
            ],
          };
        }

        if (sub === "images") {
          return {
            exitCode: 0,
            lines: [
              line("REPOSITORY       TAG        IMAGE ID       SIZE (simulated)"),
              line("postgres         16-alpine  9a41d8b102f4   248MB"),
              line("redis            7-alpine   2e881a54c910   41MB"),
              line("node             22-alpine  7c12d9a8110b   136MB"),
            ],
          };
        }

        if (sub === "run") {
          const img = args.slice(1).find((a) => !a.startsWith("-")) || "alpine:latest";
          const id = Math.random().toString(16).slice(2, 14);
          const next = [
            ...containers,
            {
              id,
              image: img,
              command: "/bin/sh",
              status: "Up 2 seconds (simulated)",
              ports: "",
              name: `sim_${img.replace(/[^a-z0-9]/gi, "_")}_${id.slice(0, 4)}`,
              running: true,
            },
          ];
          saveDockerContainers(env, next);
          return { exitCode: 0, lines: [successLine(`${id} (simulated container started for ${img})`)] };
        }

        if (sub === "stop" || sub === "rm") {
          const target = args[1];
          if (!target) return { exitCode: 1, lines: [errorLine(`usage: docker ${sub} <container>`)] };
          const idx = containers.findIndex((c) => c.id.startsWith(target) || c.name === target);
          if (idx === -1) return { exitCode: 1, lines: [errorLine(`Error response from daemon: No such container: ${target}`)] };
          if (sub === "stop") {
            containers[idx].running = false;
            containers[idx].status = "Exited (0) just now (simulated)";
            saveDockerContainers(env, containers);
            return { exitCode: 0, lines: [line(target)] };
          }
          containers.splice(idx, 1);
          saveDockerContainers(env, containers);
          return { exitCode: 0, lines: [line(target)] };
        }

        if (sub === "compose") {
          const act = args[1] || "ps";
          return {
            exitCode: 0,
            lines: [
              infoLine(`docker compose ${act} (simulated)`),
              line("✔ Network jikeleza_default   Active"),
              line("✔ Container jikeleza-db      Running (simulated)"),
              line("✔ Container portfolio-cache  Running (simulated)"),
            ],
          };
        }

        return { exitCode: 1, lines: [errorLine(`docker: '${sub}' is not supported in this simulation.`)] };
      },
    },
    {
      name: "brew",
      category: "developer",
      summary: "Simulated Homebrew package manager",
      usage: "brew <--version|list|search|install pkg>",
      handler: async ({ args, emitLine, signal }) => {
        const sub = args[0];
        if (!sub || sub === "--version" || sub === "-v") {
          return { exitCode: 0, lines: [line("Homebrew 4.4.18 (simulated)")] };
        }
        if (sub === "list") {
          return {
            exitCode: 0,
            lines: [
              line([span("==> Formulae", "info")]),
              line("git  node  python@3.13  neovim  zsh  ripgrep  docker"),
            ],
          };
        }
        if (sub === "search") {
          return {
            exitCode: 0,
            lines: [line("==> Formulae (simulated)"), line("node  bun  git  neovim  tmux  fzf  bat")],
          };
        }
        if (sub === "install") {
          const pkg = args[1] || "package";
          emitLine?.(line([span(`==> Downloading https://formulae.brew.sh/${pkg} (simulated)`, "info")]));
          await sleep(220, signal);
          return {
            exitCode: 0,
            lines: [successLine(`🍺  /opt/homebrew/Cellar/${pkg}/1.0.0: installed (simulated)`)],
          };
        }
        return { exitCode: 1, lines: [errorLine(`Error: Unknown command: brew ${sub}`)] };
      },
    },
    {
      name: "xcodebuild",
      category: "developer",
      summary: "Simulated Xcode build runner for portfolio apps",
      usage: "xcodebuild [-version | -scheme Jikeleza]",
      handler: async ({ args, emitLine, signal }) => {
        if (args.includes("-version")) {
          return { exitCode: 0, lines: [line("Xcode 16.2"), line("Build version 16C5032a (simulated)")] };
        }
        emitLine?.(line([span("Command line invocation:", "muted")]));
        emitLine?.(line("    xcodebuild -workspace Jikeleza.xcworkspace -scheme Jikeleza -configuration Release"));
        await sleep(200, signal);
        emitLine?.(line([span("▸ Compiling JikelezaAppDelegate.swift", "info")]));
        await sleep(220, signal);
        emitLine?.(line([span("▸ Linking Jikeleza (arm64)", "info")]));
        await sleep(180, signal);
        return {
          exitCode: 0,
          lines: [successLine("** BUILD SUCCEEDED ** [0.60s simulated]")],
        };
      },
    },
    {
      name: "code",
      category: "developer",
      summary: "Open file in editor or project in Finder",
      usage: "code [file | directory]",
      handler: ({ args, getCwd, env, vfs, desktopActions }) => {
        const target = args[0] || ".";
        const home = env.get("HOME") || "/Users/sourav";
        const abs = vfs.normalizePath(target, getCwd(), home);
        const node = vfs.getNode(abs);
        if (!node) {
          return {
            exitCode: 0,
            lines: [],
            interactiveApp: { type: "editor", mode: "nano", path: abs, content: "" },
          };
        }
        if (node.type === "dir") {
          desktopActions?.openFinder?.("work", node.meta?.finderFolderId ?? null, node.name);
          return { exitCode: 0, lines: [successLine(`Opening ${abs} in workspace explorer...`)] };
        }
        return {
          exitCode: 0,
          lines: [],
          interactiveApp: { type: "editor", mode: "nano", path: abs, content: node.content || "" },
        };
      },
    },
    {
      name: "vim",
      category: "developer",
      summary: "Interactive Vi-style virtual file editor",
      usage: "vim <file>",
      manPage: "VIM(1) — Interactive virtual text editor.\nKeys: i (insert), Esc (normal), :w (save), :q (quit), :wq (save & quit), :q! (force quit).",
      handler: ({ args, getCwd, env, vfs }) => {
        const target = args[0] || "untitled.txt";
        const home = env.get("HOME") || "/Users/sourav";
        const abs = vfs.normalizePath(target, getCwd(), home);
        const node = vfs.getNode(abs);
        if (node?.type === "dir") {
          return { exitCode: 1, lines: [errorLine(`vim: ${target}: Is a directory`)] };
        }
        return {
          exitCode: 0,
          lines: [],
          interactiveApp: {
            type: "editor",
            mode: "vim",
            path: abs,
            content: node ? node.content || "" : "",
            isNew: !node,
          },
        };
      },
    },
    {
      name: "nano",
      category: "developer",
      summary: "Interactive beginner-friendly virtual file editor",
      usage: "nano <file>",
      manPage: "NANO(1) — Simple interactive text editor.\nShortcuts: Ctrl+O / Save button to write, Ctrl+X / Exit to close.",
      handler: ({ args, getCwd, env, vfs }) => {
        const target = args[0] || "untitled.txt";
        const home = env.get("HOME") || "/Users/sourav";
        const abs = vfs.normalizePath(target, getCwd(), home);
        const node = vfs.getNode(abs);
        if (node?.type === "dir") {
          return { exitCode: 1, lines: [errorLine(`nano: ${target}: Is a directory`)] };
        }
        return {
          exitCode: 0,
          lines: [],
          interactiveApp: {
            type: "editor",
            mode: "nano",
            path: abs,
            content: node ? node.content || "" : "",
            isNew: !node,
          },
        };
      },
    },
  ];
}
