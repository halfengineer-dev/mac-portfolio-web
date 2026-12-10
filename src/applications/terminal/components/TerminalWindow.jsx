import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import WindowFrame from "../../../components/windows/WindowFrame.jsx";
import { useDesktopStore } from "../../../store/desktopStore.js";
import { useTerminalSessions } from "../hooks/useTerminalSessions.js";
import { useTerminalSettings } from "../hooks/useTerminalSettings.js";
import { useTerminalSound } from "../hooks/useTerminalSound.js";
import TerminalSettings from "./TerminalSettings.jsx";
import TerminalStatusBar from "./TerminalStatusBar.jsx";
import TerminalTabBar from "./TerminalTabBar.jsx";
import TerminalToolbar from "./TerminalToolbar.jsx";
import TerminalViewport from "./TerminalViewport.jsx";

function hexToRgba(hex, alpha) {
  if (!hex || !hex.startsWith("#") || (hex.length !== 7 && hex.length !== 4)) {
    return `rgba(17, 19, 24, ${alpha})`;
  }
  const full =
    hex.length === 4
      ? `#${hex[1]}${hex[1]}${hex[2]}${hex[2]}${hex[3]}${hex[3]}`
      : hex;
  const r = parseInt(full.slice(1, 3), 16);
  const g = parseInt(full.slice(3, 5), 16);
  const b = parseInt(full.slice(5, 7), 16);
  return `rgba(${r}, ${g}, ${b}, ${alpha})`;
}

export default function TerminalWindow() {
  const resolvedTheme = useDesktopStore((s) => s.resolvedTheme);
  const focusedWindowId = useDesktopStore((s) => s.focusedWindowId);
  const openWindow = useDesktopStore((s) => s.openWindow);
  const closeWindow = useDesktopStore((s) => s.closeWindow);
  const showToast = useDesktopStore((s) => s.showToast);
  const terminalLaunchTrigger = useDesktopStore((s) => s.terminalLaunchTrigger);
  const terminalPendingCommand = useDesktopStore((s) => s.terminalPendingCommand);
  const clearTerminalPendingCommand = useDesktopStore((s) => s.clearTerminalPendingCommand);
  const terminalDraftTrigger = useDesktopStore((s) => s.terminalDraftTrigger);
  const terminalDraftCommand = useDesktopStore((s) => s.terminalDraftCommand);
  const clearTerminalDraftCommand = useDesktopStore((s) => s.clearTerminalDraftCommand);
  const terminalTab = useDesktopStore((s) => s.terminalTab);
  const clearWholeDesktop = useDesktopStore((s) => s.clearWholeDesktop);
  const restoreDefaultDesktop = useDesktopStore((s) => s.restoreDefaultDesktop);
  const clearAllDesktopWidgets = useDesktopStore((s) => s.clearAllDesktopWidgets);
  const clearAllDesktopIcons = useDesktopStore((s) => s.clearAllDesktopIcons);
  const setDesktopWidgetVisible = useDesktopStore((s) => s.setDesktopWidgetVisible);
  const setDesktopIconVisible = useDesktopStore((s) => s.setDesktopIconVisible);

  const { settings, resolvedPalette, updateSetting, resetSettings } =
    useTerminalSettings(resolvedTheme);
  const { playKeyClick, playBell } = useTerminalSound(settings.soundEffects);

  const desktopActions = useMemo(
    () => ({
      openWindow: (id, data = null, opts = {}) => openWindow(id, data, opts),
      openFinder: (location, folderId = null, label = null) =>
        openWindow("finder", null, {
          finderLocation: location,
          finderFolderId: folderId,
          ...(label ? { recentLabel: label } : {}),
        }),
      clearWholeDesktop: () => clearWholeDesktop({ includeHero: true }),
      restoreDefaultDesktop: () => restoreDefaultDesktop(),
      setAllWidgets: (on) => {
        if (on) {
          ["clock", "weather", "terminal", "music"].forEach((id) => setDesktopWidgetVisible(id, true));
        } else {
          clearAllDesktopWidgets();
        }
      },
      setAllIcons: (on) => {
        if (on) {
          ["mac-hd", "about-me", "projects", "resume", "contact"].forEach((id) =>
            setDesktopIconVisible(id, true)
          );
        } else {
          clearAllDesktopIcons();
        }
      },
    }),
    [
      clearAllDesktopIcons,
      clearAllDesktopWidgets,
      clearWholeDesktop,
      openWindow,
      restoreDefaultDesktop,
      setDesktopIconVisible,
      setDesktopWidgetVisible,
    ]
  );

  const {
    vfs,
    history,
    tabs,
    activeTabId,
    setActiveTabId,
    addTab,
    closeTab,
    reopenClosedTab,
    canReopenTab,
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
  } = useTerminalSessions({ settings, desktopActions, playBell });

  const [inputsByTab, setInputsByTab] = useState({});
  const [showSettings, setShowSettings] = useState(false);
  const [searchOpen, setSearchOpen] = useState(false);
  const [searchQuery, setSearchQuery] = useState("");
  const inputRef = useRef(null);
  const lastHandledTriggerRef = useRef(0);
  const lastHandledDraftTriggerRef = useRef(0);
  const [mobileViewportHeight, setMobileViewportHeight] = useState(null);

  useEffect(() => {
    if (typeof window === "undefined" || !window.visualViewport) return undefined;
    const updateVp = () => {
      if (window.innerWidth < 640) {
        setMobileViewportHeight(Math.max(240, window.visualViewport.height - 56));
      } else {
        setMobileViewportHeight(null);
      }
    };
    updateVp();
    window.visualViewport.addEventListener("resize", updateVp);
    return () => window.visualViewport.removeEventListener("resize", updateVp);
  }, []);

  const activeTab = tabs.find((t) => t.id === activeTabId) || tabs[0];
  const currentInput = inputsByTab[activeTab?.id] ?? "";
  const setCurrentInput = useCallback(
    (val) => {
      if (!activeTab) return;
      setInputsByTab((prev) => ({ ...prev, [activeTab.id]: val }));
    },
    [activeTab]
  );

  // Focus input when Terminal window becomes focused or tab switches
  useEffect(() => {
    if (focusedWindowId === "terminal" && !activeTab?.interactiveApp && !showSettings && !searchOpen) {
      requestAnimationFrame(() => inputRef.current?.focus());
    }
  }, [focusedWindowId, activeTabId, activeTab?.interactiveApp, showSettings, searchOpen]);

  // Execute requested command when launched via Spotlight / Menu / Desktop widget
  useEffect(() => {
    if (!terminalLaunchTrigger || terminalLaunchTrigger === lastHandledTriggerRef.current) return;
    lastHandledTriggerRef.current = terminalLaunchTrigger;
    const cmdToRun = terminalPendingCommand || (["skills", "experience", "education"].includes(terminalTab) ? terminalTab : null);
    if (activeTab && cmdToRun) {
      clearTerminalPendingCommand();
      runCommand(activeTab.id, cmdToRun);
    }
  }, [terminalLaunchTrigger, terminalPendingCommand, terminalTab, activeTab, runCommand, clearTerminalPendingCommand]);

  // Insert suggested command into Terminal input without executing automatically
  useEffect(() => {
    if (!terminalDraftTrigger || terminalDraftTrigger === lastHandledDraftTriggerRef.current) return;
    lastHandledDraftTriggerRef.current = terminalDraftTrigger;
    if (activeTab && terminalDraftCommand) {
      const cmd = terminalDraftCommand;
      const tabId = activeTab.id;
      clearTerminalDraftCommand();
      requestAnimationFrame(() => {
        setInputsByTab((prev) => ({ ...prev, [tabId]: cmd }));
        inputRef.current?.focus();
      });
    }
  }, [terminalDraftTrigger, terminalDraftCommand, activeTab, clearTerminalDraftCommand]);

  const handleSubmit = useCallback(() => {
    if (!activeTab) return;
    const cmd = currentInput;
    setCurrentInput("");
    history.resetCursor();
    runCommand(activeTab.id, cmd);
  }, [activeTab, currentInput, history, runCommand, setCurrentInput]);

  const handleTabComplete = useCallback(() => {
    if (!activeTab || !settings.autocomplete) return;
    const engine = getEngine(activeTab.id);
    if (!engine) return;
    const { tokenStart, matches } = engine.getCompletions(currentInput);
    if (matches.length === 0) {
      playBell();
      setTabCompletions(activeTab.id, []);
      return;
    }
    if (matches.length === 1) {
      const nextVal = currentInput.slice(0, tokenStart) + matches[0];
      setCurrentInput(nextVal);
      setTabCompletions(activeTab.id, []);
      return;
    }
    // Longest common prefix
    let common = matches[0];
    for (const m of matches.slice(1)) {
      while (!m.startsWith(common) && common.length > 0) {
        common = common.slice(0, -1);
      }
    }
    if (common.length > currentInput.length - tokenStart) {
      setCurrentInput(currentInput.slice(0, tokenStart) + common);
    }
    setTabCompletions(activeTab.id, matches);
  }, [activeTab, currentInput, getEngine, playBell, setCurrentInput, setTabCompletions, settings.autocomplete]);

  const handleCloseTabAction = useCallback(
    (tabId) => {
      const res = closeTab(tabId);
      if (res?.closedLast) {
        // Keep session clean; Cmd+W on single tab closes window or resets cleanly
      }
    },
    [closeTab]
  );

  const handleInputKeyDown = useCallback(
    (e) => {
      if (!activeTab) return;
      if (settings.soundEffects && e.key.length === 1 && !e.ctrlKey && !e.metaKey) {
        playKeyClick();
      }

      const mod = e.metaKey;
      const ctrl = e.ctrlKey;
      const lower = e.key.toLowerCase();

      // Cmd shortcuts inside Terminal
      if (mod && !ctrl) {
        if (lower === "k") {
          e.preventDefault();
          e.stopPropagation();
          clearTab(activeTab.id);
          return;
        }
        if (lower === "t" && e.shiftKey) {
          e.preventDefault();
          e.stopPropagation();
          reopenClosedTab();
          return;
        }
        if (lower === "t" && !e.shiftKey) {
          e.preventDefault();
          e.stopPropagation();
          addTab();
          return;
        }
        if (lower === "w") {
          e.preventDefault();
          e.stopPropagation();
          if (tabs.length > 1) {
            closeTab(activeTab.id);
          } else {
            closeWindow("terminal");
          }
          return;
        }
      }

      // Ctrl shortcuts (Emacs/zsh bindings)
      if (ctrl && !mod) {
        if (lower === "c") {
          e.preventDefault();
          if (activeTab.isRunning) {
            cancelRunning(activeTab.id);
          } else {
            setCurrentInput("");
            setTabCompletions(activeTab.id, []);
          }
          return;
        }
        if (lower === "l") {
          e.preventDefault();
          clearTab(activeTab.id);
          return;
        }
        if (lower === "a") {
          e.preventDefault();
          inputRef.current?.setSelectionRange(0, 0);
          return;
        }
        if (lower === "e") {
          e.preventDefault();
          const len = currentInput.length;
          inputRef.current?.setSelectionRange(len, len);
          return;
        }
        if (lower === "u") {
          e.preventDefault();
          const pos = inputRef.current?.selectionStart ?? currentInput.length;
          setCurrentInput(currentInput.slice(pos));
          requestAnimationFrame(() => inputRef.current?.setSelectionRange(0, 0));
          return;
        }
        if (lower === "k") {
          e.preventDefault();
          const pos = inputRef.current?.selectionStart ?? currentInput.length;
          setCurrentInput(currentInput.slice(0, pos));
          return;
        }
        if (lower === "w") {
          e.preventDefault();
          const pos = inputRef.current?.selectionStart ?? currentInput.length;
          const before = currentInput.slice(0, pos).replace(/\S+\s*$/, "");
          const after = currentInput.slice(pos);
          setCurrentInput(before + after);
          requestAnimationFrame(() =>
            inputRef.current?.setSelectionRange(before.length, before.length)
          );
          return;
        }
        if (lower === "r") {
          e.preventDefault();
          setSearchOpen((prev) => !prev);
          setSearchQuery("");
          return;
        }
        if (lower === "d") {
          e.preventDefault();
          if (!currentInput) {
            if (tabs.length > 1) {
              closeTab(activeTab.id);
            } else {
              closeWindow("terminal");
            }
          }
          return;
        }
      }

      if (e.key === "Tab") {
        e.preventDefault();
        handleTabComplete();
        return;
      }

      if (e.key === "ArrowUp") {
        e.preventDefault();
        setCurrentInput(history.previous(currentInput));
        return;
      }

      if (e.key === "ArrowDown") {
        e.preventDefault();
        setCurrentInput(history.next());
        return;
      }

      if (e.key === "Escape") {
        setTabCompletions(activeTab.id, []);
      }
    },
    [
      activeTab,
      addTab,
      cancelRunning,
      clearTab,
      closeTab,
      closeWindow,
      currentInput,
      handleTabComplete,
      history,
      playKeyClick,
      reopenClosedTab,
      setCurrentInput,
      setTabCompletions,
      settings.soundEffects,
      tabs.length,
    ]
  );

  // Also capture Cmd+T / Cmd+W / Ctrl+C at terminal container level when running or interactive
  const handleContainerKeyDown = (e) => {
    if (!activeTab) return;
    if ((e.metaKey && e.key.toLowerCase() === "k") && !e.shiftKey) {
      e.preventDefault();
      e.stopPropagation();
      clearTab(activeTab.id);
    } else if (e.ctrlKey && e.key.toLowerCase() === "c" && activeTab.isRunning) {
      e.preventDefault();
      cancelRunning(activeTab.id);
    }
  };

  const searchMatches = useMemo(
    () => (searchOpen ? history.search(searchQuery || " ") : []),
    [history, searchOpen, searchQuery]
  );

  const prompt = activeTab
    ? getPromptForTab(activeTab.id)
    : { prefix: "sourav@macbook", dir: "~", branch: "", symbol: "%" };

  const isLightTheme = resolvedPalette.appearance === "light";
  const bgRgba = hexToRgba(resolvedPalette.background, settings.opacity);

  const titleText = `${activeTab?.title || "~"} — -zsh`;

  return (
    <WindowFrame
      windowId="terminal"
      title={titleText}
      widthClass="w-[calc(100vw-12px)] sm:w-[min(94vw,820px)]"
      heightClass="h-[calc(100dvh-114px)] sm:h-[min(74dvh,560px)]"
      initialPosition={{ top: 52, left: 96 }}
    >
      <div
        onKeyDown={handleContainerKeyDown}
        className="relative flex-1 min-h-0 flex flex-col overflow-hidden backdrop-blur-2xl"
        style={{
          backgroundColor: bgRgba,
          fontFamily: settings.fontFamily,
          fontSize: `${settings.fontSize}px`,
          fontWeight: settings.fontWeight,
          lineHeight: settings.lineHeight,
          ...(mobileViewportHeight ? { maxHeight: `${mobileViewportHeight}px` } : {}),
        }}
      >
        {/* Tab Bar (when >1 tabs or always visible like macOS Terminal tabs) */}
        <TerminalTabBar
          tabs={tabs}
          activeTabId={activeTab?.id}
          canReopenTab={canReopenTab}
          onSelectTab={setActiveTabId}
          onAddTab={() => addTab()}
          onCloseTab={handleCloseTabAction}
          onDuplicateTab={duplicateTab}
          onReopenTab={reopenClosedTab}
          onRenameTab={renameTab}
          isLightTheme={isLightTheme}
        />

        {/* Compact Toolbar */}
        <TerminalToolbar
          activeTab={activeTab}
          isLightTheme={isLightTheme}
          showSettings={showSettings}
          onToggleSettings={() => setShowSettings((s) => !s)}
          onToggleSearch={() => {
            setSearchOpen((s) => !s);
            setSearchQuery("");
          }}
          onClear={() => activeTab && clearTab(activeTab.id)}
          onQuickCommand={(cmd) => activeTab && runCommand(activeTab.id, cmd)}
        />

        {/* Main Terminal Viewport */}
        <TerminalViewport
          activeTab={activeTab}
          vfs={vfs}
          palette={resolvedPalette}
          settings={settings}
          prompt={prompt}
          inputRef={inputRef}
          inputValue={currentInput}
          onInputChange={setCurrentInput}
          onSubmit={handleSubmit}
          onInputKeyDown={handleInputKeyDown}
          onCancel={() => activeTab && cancelRunning(activeTab.id)}
          onCloseInteractiveApp={(tabId, msg) =>
            closeInteractiveApp(
              tabId,
              msg ? { id: `msg-${Date.now()}`, spans: [{ text: msg, tone: "muted" }] } : null
            )
          }
          desktopActions={desktopActions}
          searchOpen={searchOpen}
          searchQuery={searchQuery}
          searchMatches={searchMatches}
          onSearchQueryChange={setSearchQuery}
          onSelectSearchMatch={(cmd) => {
            setCurrentInput(cmd);
            setSearchOpen(false);
            requestAnimationFrame(() => inputRef.current?.focus());
          }}
          onCloseSearch={() => {
            setSearchOpen(false);
            requestAnimationFrame(() => inputRef.current?.focus());
          }}
          onSelectCompletion={(item) => {
            if (!activeTab) return;
            const engine = getEngine(activeTab.id);
            if (!engine) return;
            const { tokenStart } = engine.getCompletions(currentInput);
            setCurrentInput(currentInput.slice(0, tokenStart) + item);
            setTabCompletions(activeTab.id, []);
            requestAnimationFrame(() => inputRef.current?.focus());
          }}
        />

        {/* Mobile Touch Helper Bar (kept compact and touch-friendly on small viewports) */}
        <div
          className={`sm:hidden px-2 py-1.5 border-t flex items-center gap-1.5 overflow-x-auto shrink-0 ${
            isLightTheme ? "border-black/10 bg-black/5" : "border-white/10 bg-white/[0.04]"
          }`}
        >
          {[
            { label: "Tab", action: handleTabComplete },
            { label: "↑", action: () => setCurrentInput(history.previous(currentInput)) },
            { label: "↓", action: () => setCurrentInput(history.next()) },
            {
              label: "Ctrl+C",
              action: () =>
                activeTab?.isRunning ? cancelRunning(activeTab.id) : setCurrentInput(""),
            },
            { label: "Ctrl+L", action: () => activeTab && clearTab(activeTab.id) },
            { label: "help", action: () => activeTab && runCommand(activeTab.id, "help") },
            { label: "projects", action: () => activeTab && runCommand(activeTab.id, "projects") },
          ].map((btn) => (
            <button
              key={btn.label}
              type="button"
              onClick={() => {
                btn.action();
                requestAnimationFrame(() => inputRef.current?.focus());
              }}
              className={`px-2.5 py-1 rounded-[7px] text-[11px] font-mono shrink-0 ${
                isLightTheme ? "bg-black/10 text-black" : "bg-white/10 text-white"
              }`}
            >
              {btn.label}
            </button>
          ))}
        </div>

        {/* Bottom Status Bar */}
        <TerminalStatusBar activeTab={activeTab} isLightTheme={isLightTheme} />

        {/* Slide-Over Terminal Settings Panel */}
        {showSettings && (
          <TerminalSettings
            settings={settings}
            onUpdateSetting={updateSetting}
            onResetSettings={() => {
              resetSettings();
              showToast("Terminal Settings", "Restored default appearance settings.");
            }}
            onClearHistory={() => {
              history.clear();
              showToast("Terminal History", "Command history cleared.");
            }}
            onResetVfs={async () => {
              await resetVfs();
              showToast("Virtual Filesystem", "Restored original portfolio filesystem.");
            }}
            onClose={() => setShowSettings(false)}
          />
        )}
      </div>
    </WindowFrame>
  );
}
