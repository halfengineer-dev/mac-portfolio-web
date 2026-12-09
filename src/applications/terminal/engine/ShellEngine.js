import { locations } from "../../../constants/index.js";
import { createDeveloperCommands } from "../commands/developer.js";
import { createFilesystemCommands } from "../commands/filesystem.js";
import { createGitCommands } from "../commands/git.js";
import { createNavigationCommands } from "../commands/navigation.js";
import { createNetworkCommands } from "../commands/network.js";
import { createPortfolioCommands } from "../commands/portfolio.js";
import { createSystemCommands } from "../commands/system.js";
import { createTextCommands } from "../commands/text.js";
import { createUtilityCommands } from "../commands/utilities.js";
import { parseCommandLine } from "./CommandParser.js";
import { CommandRegistry } from "./CommandRegistry.js";
import { findGitRoot, getGitBranch } from "./GitEngine.js";
import { errorLine } from "./OutputFormatter.js";
import { PipelineExecutor } from "./PipelineExecutor.js";
import { ShellEnvironment } from "./ShellEnvironment.js";
import { VirtualFileSystem } from "./VirtualFileSystem.js";

export function createDefaultCommandRegistry(sessionStartedAt = Date.now()) {
  const registry = new CommandRegistry();
  registry.registerMany([
    ...createNavigationCommands(),
    ...createFilesystemCommands(),
    ...createTextCommands(),
    ...createSystemCommands(sessionStartedAt),
    ...createGitCommands(),
    ...createDeveloperCommands(),
    ...createPortfolioCommands(),
    ...createNetworkCommands(),
    ...createUtilityCommands(),
  ]);
  return registry;
}

export class ShellEngine {
  constructor(options = {}) {
    this.vfs = options.vfs || new VirtualFileSystem();
    this.env = options.env || new ShellEnvironment();
    this.history = options.history;
    this.sessionStartedAt = options.sessionStartedAt || Date.now();
    this.registry = options.registry || createDefaultCommandRegistry(this.sessionStartedAt);
    this.executor = new PipelineExecutor(this.registry);
    this.cwd = this.vfs.normalizePath(
      options.initialCwd || this.env.get("PWD") || "/Users/sourav",
      "/"
    );
    this.env.set("PWD", this.cwd);
    this.desktopActions = options.desktopActions || {};

    // Load ~/.zshrc on startup
    const zshrc = this.vfs.readFile(`${this.env.get("HOME") || "/Users/sourav"}/.zshrc`, "/");
    if (!zshrc.error && zshrc.content) {
      this.env.loadRcContent(zshrc.content);
    }
  }

  setDesktopActions(actions) {
    this.desktopActions = actions || {};
  }

  getCwd() {
    return this.cwd;
  }

  setCwd(nextCwd) {
    const abs = this.vfs.normalizePath(nextCwd, "/", this.env.get("HOME"));
    this.env.set("OLDPWD", this.cwd);
    this.cwd = abs;
    this.env.set("PWD", abs);
  }

  getDisplayDir() {
    const home = this.env.get("HOME") || "/Users/sourav";
    if (this.cwd === home) return "~";
    if (this.cwd.startsWith(`${home}/`)) {
      const rel = this.cwd.slice(home.length + 1);
      const parts = rel.split("/");
      return parts[parts.length - 1] || "~";
    }
    if (this.cwd === "/") return "/";
    return this.cwd.split("/").pop() || this.cwd;
  }

  getShortTildePath() {
    const home = this.env.get("HOME") || "/Users/sourav";
    if (this.cwd === home) return "~";
    if (this.cwd.startsWith(`${home}/`)) return `~/${this.cwd.slice(home.length + 1)}`;
    return this.cwd;
  }

  getGitBranch() {
    return getGitBranch(this.vfs, this.cwd);
  }

  async execute(rawInput, { signal, emitLine, recordHistory = true } = {}) {
    const trimmed = String(rawInput || "").trim();
    if (!trimmed) {
      return { exitCode: 0, lines: [] };
    }

    if (recordHistory && this.history) {
      this.history.add(trimmed);
    }

    const { chains, error } = parseCommandLine(trimmed, this.env);
    if (error) {
      this.env.set("?", "2");
      return { exitCode: 2, lines: [errorLine(error)] };
    }

    if (chains.length === 0) {
      return { exitCode: 0, lines: [] };
    }

    const context = {
      vfs: this.vfs,
      env: this.env,
      history: this.history,
      registry: this.registry,
      desktopActions: this.desktopActions,
      signal,
      emitLine,
      getCwd: () => this.getCwd(),
      setCwd: (next) => this.setCwd(next),
      executeCommand: (cmdStr) =>
        this.execute(cmdStr, { signal, emitLine, recordHistory: false }),
    };

    return this.executor.execute(chains, context);
  }

  /**
   * Context-aware Tab autocomplete for commands, aliases, paths, git branches, and projects.
   */
  getCompletions(inputValue) {
    const raw = String(inputValue || "");
    const beforeCursor = raw;
    const hasTrailingSpace = /\s$/.test(beforeCursor);
    const parts = beforeCursor.trimStart().split(/\s+/);

    if (parts.length === 0 || (parts.length === 1 && !hasTrailingSpace)) {
      const prefix = parts[0] || "";
      const candidates = [
        ...new Set([...this.registry.listNames(), ...Object.keys(this.env.allAliases())]),
      ].sort();
      const matches = candidates.filter((c) => c.startsWith(prefix));
      return { prefix, tokenStart: raw.length - prefix.length, matches };
    }

    const cmd = parts[0];
    const token = hasTrailingSpace ? "" : parts[parts.length - 1];
    const tokenStart = raw.length - token.length;

    // `projects <name>` completion
    if (cmd === "projects") {
      const projNames = locations.work.children.map((p) => p.name);
      const matches = projNames.filter((n) => n.toLowerCase().startsWith(token.toLowerCase()));
      return { prefix: token, tokenStart, matches };
    }

    // `git checkout / switch / branch` completion
    if (cmd === "git" && ["checkout", "switch", "branch"].includes(parts[1])) {
      const root = findGitRoot(this.vfs, this.cwd);
      if (root) {
        const res = this.vfs.readFile(`${root}/.git/state.json`, "/");
        if (!res.error) {
          try {
            const st = JSON.parse(res.content);
            const branches = Object.keys(st.branches || {});
            const matches = branches.filter((b) => b.startsWith(token));
            if (matches.length > 0) return { prefix: token, tokenStart, matches };
          } catch {
            // ignore
          }
        }
      }
    }

    // `man <cmd>` or `help <cmd>` completion
    if ((cmd === "man" || cmd === "help" || cmd === "which") && parts.length <= 2) {
      const matches = this.registry
        .listNames()
        .filter((n) => n.startsWith(token));
      return { prefix: token, tokenStart, matches };
    }

    // Path completion
    const home = this.env.get("HOME") || "/Users/sourav";
    const lastSlash = token.lastIndexOf("/");
    const dirPart = lastSlash === -1 ? "" : token.slice(0, lastSlash + 1);
    const namePrefix = lastSlash === -1 ? token : token.slice(lastSlash + 1);
    const searchDir = dirPart
      ? this.vfs.normalizePath(dirPart, this.cwd, home)
      : this.cwd;

    const listed = this.vfs.listDir(searchDir, "/", { almostAll: namePrefix.startsWith(".") });
    if (listed.error || listed.isFile) {
      return { prefix: token, tokenStart, matches: [] };
    }

    const dirsOnly = cmd === "cd" || cmd === "rmdir";
    const matches = listed.entries
      .filter((e) => (!dirsOnly || e.type === "dir") && e.name.startsWith(namePrefix))
      .map((e) => {
        const full = `${dirPart}${e.name}${e.type === "dir" ? "/" : ""}`;
        return full.includes(" ") ? `"${full}"` : full;
      });

    return { prefix: token, tokenStart, matches };
  }
}
