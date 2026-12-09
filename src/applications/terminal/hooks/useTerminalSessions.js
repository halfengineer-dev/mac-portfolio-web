import { useCallback, useEffect, useRef, useState } from "react";
import { TERMINAL_LIMITS, TERMINAL_STORAGE_KEYS } from "../config/terminal.config.js";
import { CommandHistory } from "../engine/CommandHistory.js";
import { line, span } from "../engine/OutputFormatter.js";
import { ShellEngine } from "../engine/ShellEngine.js";
import { VirtualFileSystem } from "../engine/VirtualFileSystem.js";
import { getCmsRuntimeData } from "../../../store/cmsRuntimeBridge.js";

function formatLoginDate() {
  const now = new Date();
  return now.toDateString().slice(0, 10) + " " + now.toTimeString().slice(0, 8);
}

export function createWelcomeLines() {
  const cms = getCmsRuntimeData();
  const term = cms?.desktopConfig?.terminal;
  const title = term?.bannerTitle || "Welcome to Sourav's Terminal.";
  const sub = term?.welcomeOutput || "macOS Tahoe Portfolio Environment";
  const helpText = term?.helpText;
  const demoCommands =
    Array.isArray(term?.demoCommands) && term.demoCommands.length > 0
      ? term.demoCommands.slice(0, 4)
      : ["help", "about", "projects"];

  const out = [
    line([span(`Last login: ${formatLoginDate()} on ttys001`, "muted")]),
    line(""),
    line([span(title, "success")]),
    line([span(sub, "info")]),
    line(""),
  ];
  if (helpText) {
    out.push(line([span(helpText, "muted")]));
  }
  for (const cmd of demoCommands) {
    out.push(
      line([
        span("Type ", "muted"),
        span(`'${cmd}'`, "success"),
        span(" to run.", "muted"),
      ])
    );
  }
  out.push(line(""));
  return out;
}

function buildPromptText(engine, promptStyle) {
  const cmsTerm = getCmsRuntimeData()?.desktopConfig?.terminal;
  const user = cmsTerm?.promptUsername || engine.env.get("USER") || "sourav";
  const host = cmsTerm?.promptHost || engine.env.get("HOSTNAME") || "macbook";
  const dir = engine.getDisplayDir();
  const branch = engine.getGitBranch();

  if (promptStyle === "minimal") {
    return { prefix: "", dir: "", branch: "", symbol: "%" };
  }
  if (promptStyle === "classic") {
    return {
      prefix: `MacBook-Pro:${dir} ${user}`,
      dir: "",
      branch: branch ? ` (${branch})` : "",
      symbol: "$",
    };
  }
  if (promptStyle === "git-pill") {
    return {
      prefix: "",
      dir: engine.getShortTildePath(),
      branch: branch ? ` (${branch})` : "",
      symbol: "%",
    };
  }
  return {
    prefix: `${user}@${host}`,
    dir,
    branch: branch ? ` (${branch})` : "",
    symbol: "%",
  };
}

let tabSeq = 1;

export function useTerminalSessions({ settings, desktopActions, playBell }) {
  const [vfs] = useState(() => new VirtualFileSystem());
  const [history] = useState(
    () =>
      new CommandHistory({
        persistent: settings.persistentHistory,
      })
  );

  useEffect(() => {
    history.setPersistent(settings.persistentHistory);
  }, [history, settings.persistentHistory]);

  const [enginesMap] = useState(() => new Map());
  const abortControllersRef = useRef(new Map());

  const createTabObject = useCallback(
    (opts = {}) => {
      const id = `tab-${Date.now()}-${tabSeq++}`;
      const cwd = opts.cwd || settings.defaultCwd || "/Users/sourav";
      const engine = new ShellEngine({
        vfs,
        history,
        initialCwd: cwd,
        desktopActions,
      });
      enginesMap.set(id, engine);

      const initialLines = Array.isArray(opts.lines)
        ? opts.lines
        : opts.showWelcome
        ? createWelcomeLines()
        : [line([span(`New session started in ${engine.getShortTildePath()}`, "muted")])];

      return {
        id,
        title: opts.customTitle || engine.getDisplayDir(),
        customTitle: opts.customTitle || null,
        cwd: engine.getCwd(),
        gitBranch: engine.getGitBranch(),
        lines: initialLines,
        isRunning: false,
        interactiveApp: null,
        completions: [],
      };
    },
    [desktopActions, enginesMap, history, settings.defaultCwd, vfs]
  );

  const [tabs, setTabs] = useState(() => {
    if (settings.restoreSession && typeof window !== "undefined" && window.localStorage) {
      try {
        const raw = window.localStorage.getItem(TERMINAL_STORAGE_KEYS.SESSION);
        if (raw) {
          const parsed = JSON.parse(raw);
          if (Array.isArray(parsed?.tabs) && parsed.tabs.length > 0) {
            return parsed.tabs.slice(0, TERMINAL_LIMITS.MAX_TABS).map((saved) =>
              createTabObject({
                cwd: saved.cwd,
                customTitle: saved.customTitle || null,
                lines: Array.isArray(saved.lines) ? saved.lines.slice(-120) : createWelcomeLines(),
              })
            );
          }
        }
      } catch {
        // fallback to fresh session
      }
    }
    return [createTabObject({ showWelcome: true })];
  });

  const [activeTabId, setActiveTabId] = useState(() => tabs[0]?.id);
  const [closedStack, setClosedStack] = useState([]);
  const [vfsReady, setVfsReady] = useState(false);

  // Hydrate persisted VFS once on mount
  useEffect(() => {
    let mounted = true;
    vfs.loadPersisted().then(() => {
      if (!mounted) return;
      setVfsReady(true);
      // Reload .zshrc for all engines
      const home = "/Users/sourav";
      const rc = vfs.readFile(`${home}/.zshrc`, "/");
      for (const eng of enginesMap.values()) {
        if (!rc.error && rc.content) eng.env.loadRcContent(rc.content);
      }
      setTabs((prev) =>
        prev.map((t) => {
          const eng = enginesMap.get(t.id);
          return eng
            ? {
                ...t,
                gitBranch: eng.getGitBranch(),
              }
            : t;
        })
      );
    });
    return () => {
      mounted = false;
    };
  }, [enginesMap, vfs]);

  // Keep desktopActions updated on existing engines
  useEffect(() => {
    for (const eng of enginesMap.values()) {
      eng.desktopActions = desktopActions;
    }
  }, [desktopActions, enginesMap]);

  // Persist session snapshots
  useEffect(() => {
    if (!settings.restoreSession || typeof window === "undefined" || !window.localStorage) return;
    try {
      const payload = {
        activeTabId,
        tabs: tabs.map((t) => ({
          cwd: t.cwd,
          customTitle: t.customTitle,
          lines: t.lines.slice(-80),
        })),
      };
      window.localStorage.setItem(TERMINAL_STORAGE_KEYS.SESSION, JSON.stringify(payload));
    } catch {
      // ignore quota errors
    }
  }, [tabs, activeTabId, settings.restoreSession]);

  const appendLines = useCallback((tabId, newLines) => {
    if (!newLines || newLines.length === 0) return;
    setTabs((prev) =>
      prev.map((t) => {
        if (t.id !== tabId) return t;
        const combined = [...t.lines, ...newLines];
        const trimmed =
          combined.length > TERMINAL_LIMITS.MAX_OUTPUT_LINES
            ? combined.slice(-TERMINAL_LIMITS.MAX_OUTPUT_LINES)
            : combined;
        return { ...t, lines: trimmed };
      })
    );
  }, []);

  const clearTab = useCallback((tabId) => {
    setTabs((prev) =>
      prev.map((t) => (t.id === tabId ? { ...t, lines: [], completions: [] } : t))
    );
  }, []);

  const addTab = useCallback(
    (opts = {}) => {
      if (tabs.length >= TERMINAL_LIMITS.MAX_TABS) return null;
      const newTab = createTabObject(opts);
      setTabs((prev) => [...prev, newTab]);
      setActiveTabId(newTab.id);
      return newTab.id;
    },
    [createTabObject, tabs.length]
  );

  const closeTab = useCallback(
    (tabId) => {
      const target = tabs.find((t) => t.id === tabId);
      if (target) {
        setClosedStack((prev) => [...prev.slice(-5), { cwd: target.cwd, customTitle: target.customTitle }]);
      }
      abortControllersRef.current.get(tabId)?.abort();
      abortControllersRef.current.delete(tabId);
      enginesMap.delete(tabId);

      if (tabs.length <= 1) {
        // Replace single tab with a fresh session or close window via caller
        const fresh = createTabObject({ showWelcome: true });
        setTabs([fresh]);
        setActiveTabId(fresh.id);
        return { closedLast: true };
      }

      const idx = tabs.findIndex((t) => t.id === tabId);
      const nextTabs = tabs.filter((t) => t.id !== tabId);
      setTabs(nextTabs);
      if (activeTabId === tabId) {
        const nextIdx = Math.max(0, idx - 1);
        setActiveTabId(nextTabs[nextIdx]?.id || nextTabs[0]?.id);
      }
      return { closedLast: false };
    },
    [activeTabId, createTabObject, enginesMap, tabs]
  );

  const reopenClosedTab = useCallback(() => {
    if (closedStack.length === 0 || tabs.length >= TERMINAL_LIMITS.MAX_TABS) return;
    const last = closedStack[closedStack.length - 1];
    setClosedStack((prev) => prev.slice(0, -1));
    addTab({ cwd: last.cwd, customTitle: last.customTitle });
  }, [addTab, closedStack, tabs.length]);

  const duplicateTab = useCallback(
    (tabId) => {
      const target = tabs.find((t) => t.id === tabId);
      if (!target) return;
      addTab({ cwd: target.cwd, customTitle: target.customTitle });
    },
    [addTab, tabs]
  );

  const renameTab = useCallback((tabId, title) => {
    const cleaned = String(title || "").trim();
    setTabs((prev) =>
      prev.map((t) =>
        t.id === tabId ? { ...t, customTitle: cleaned || null, title: cleaned || t.title } : t
      )
    );
  }, []);

  const setTabCompletions = useCallback((tabId, completions) => {
    setTabs((prev) => prev.map((t) => (t.id === tabId ? { ...t, completions } : t)));
  }, []);

  const closeInteractiveApp = useCallback((tabId, summaryLine = null) => {
    setTabs((prev) =>
      prev.map((t) => {
        if (t.id !== tabId) return t;
        return {
          ...t,
          interactiveApp: null,
          isRunning: false,
          lines: summaryLine ? [...t.lines, summaryLine] : t.lines,
        };
      })
    );
  }, []);

  const cancelRunning = useCallback((tabId) => {
    const controller = abortControllersRef.current.get(tabId);
    if (controller) {
      controller.abort();
      abortControllersRef.current.delete(tabId);
    }
    setTabs((prev) =>
      prev.map((t) =>
        t.id === tabId
          ? {
              ...t,
              isRunning: false,
              interactiveApp: null,
              lines: [...t.lines, line([span("^C", "error")])],
            }
          : t
      )
    );
  }, []);

  const runCommand = useCallback(
    async (tabId, rawCommand) => {
      const engine = enginesMap.get(tabId);
      if (!engine) return;

      const promptInfo = buildPromptText(engine, settings.promptStyle);
      const promptEcho = line([
        ...(promptInfo.prefix ? [span(`${promptInfo.prefix} `, "prompt")] : []),
        ...(promptInfo.dir ? [span(`${promptInfo.dir} `, "dir")] : []),
        ...(promptInfo.branch ? [span(`${promptInfo.branch} `, "info")] : []),
        span(`${promptInfo.symbol} `, "prompt"),
        span(rawCommand),
      ]);

      const trimmed = String(rawCommand || "").trim();
      if (!trimmed) {
        appendLines(tabId, [promptEcho]);
        return;
      }

      const controller = new AbortController();
      abortControllersRef.current.set(tabId, controller);

      setTabs((prev) =>
        prev.map((t) =>
          t.id === tabId
            ? {
                ...t,
                lines: [...t.lines, promptEcho].slice(-TERMINAL_LIMITS.MAX_OUTPUT_LINES),
                isRunning: true,
                completions: [],
              }
            : t
        )
      );

      const res = await engine.execute(trimmed, {
        signal: controller.signal,
        emitLine: (emitted) => appendLines(tabId, [emitted]),
      });

      abortControllersRef.current.delete(tabId);

      if (res.exitCode !== 0 && res.exitCode !== 130) {
        playBell?.();
      }

      if (res.exitSession) {
        closeTab(tabId);
        return;
      }

      setTabs((prev) =>
        prev.map((t) => {
          if (t.id !== tabId) return t;
          const baseLines = res.clearScreen ? [] : t.lines;
          const nextLines = [...baseLines, ...(res.lines || [])].slice(
            -TERMINAL_LIMITS.MAX_OUTPUT_LINES
          );
          return {
            ...t,
            cwd: engine.getCwd(),
            gitBranch: engine.getGitBranch(),
            title: t.customTitle || engine.getDisplayDir(),
            lines: nextLines,
            isRunning: false,
            interactiveApp: res.interactiveApp || null,
          };
        })
      );
    },
    [appendLines, closeTab, enginesMap, playBell, settings.promptStyle]
  );

  const getPromptForTab = useCallback(
    (tabId) => {
      const engine = enginesMap.get(tabId);
      if (!engine) {
        return { prefix: "sourav@macbook", dir: "~", branch: "", symbol: "%" };
      }
      return buildPromptText(engine, settings.promptStyle);
    },
    [enginesMap, settings.promptStyle]
  );

  const getEngine = useCallback((tabId) => enginesMap.get(tabId) || null, [enginesMap]);

  const resetVfs = useCallback(async () => {
    await vfs.reset();
    for (const eng of enginesMap.values()) {
      eng.setCwd(settings.defaultCwd || "/Users/sourav");
    }
    setTabs((prev) =>
      prev.map((t) => {
        const eng = enginesMap.get(t.id);
        return {
          ...t,
          cwd: eng ? eng.getCwd() : "/Users/sourav",
          gitBranch: eng ? eng.getGitBranch() : null,
          title: t.customTitle || (eng ? eng.getDisplayDir() : "~"),
        };
      })
    );
  }, [enginesMap, settings.defaultCwd, vfs]);

  return {
    vfs,
    vfsReady,
    history,
    tabs,
    activeTabId,
    setActiveTabId,
    addTab,
    closeTab,
    reopenClosedTab,
    canReopenTab: closedStack.length > 0,
    duplicateTab,
    renameTab,
    clearTab,
    runCommand,
    cancelRunning,
    closeInteractiveApp,
    setTabCompletions,
    getPromptForTab,
    getEngine,
    resetVfs,
  };
}
