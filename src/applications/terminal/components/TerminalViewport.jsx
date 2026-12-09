import { useEffect, useRef } from "react";
import { Search, X } from "lucide-react";
import { isApprovedUrl } from "../config/terminal.config.js";
import TerminalInput from "./TerminalInput.jsx";
import InteractiveEditor from "./apps/InteractiveEditor.jsx";
import InteractiveMonitor from "./apps/InteractiveMonitor.jsx";
import { InteractiveMatrix, InteractivePager, InteractiveSl } from "./apps/InteractiveVisuals.jsx";
import { InteractiveDevServer, InteractiveSsh } from "./apps/InteractiveWorkstation.jsx";

function getToneColor(tone, palette) {
  switch (tone) {
    case "prompt":
      return palette.prompt;
    case "dir":
      return palette.directory;
    case "exec":
      return palette.executable;
    case "success":
      return palette.success;
    case "error":
      return palette.error;
    case "warning":
      return palette.warning;
    case "info":
      return palette.info;
    case "muted":
      return palette.muted;
    default:
      return palette.foreground;
  }
}

export default function TerminalViewport({
  activeTab,
  vfs,
  palette,
  settings,
  prompt,
  inputRef,
  inputValue,
  onInputChange,
  onSubmit,
  onInputKeyDown,
  onCancel,
  onCloseInteractiveApp,
  desktopActions,
  searchOpen,
  searchQuery,
  searchMatches,
  onSearchQueryChange,
  onSelectSearchMatch,
  onCloseSearch,
  onSelectCompletion,
}) {
  const scrollRef = useRef(null);

  useEffect(() => {
    const el = scrollRef.current;
    if (!el) return;
    el.scrollTo({
      top: el.scrollHeight,
      behavior: settings.reducedMotion ? "auto" : "smooth",
    });
  }, [activeTab?.lines?.length, activeTab?.completions?.length, activeTab?.isRunning, settings.reducedMotion]);

  if (activeTab?.interactiveApp) {
    const app = activeTab.interactiveApp;
    const handleExit = (msg) => {
      onCloseInteractiveApp(activeTab.id, msg);
      requestAnimationFrame(() => inputRef.current?.focus());
    };

    if (app.type === "editor") {
      return <InteractiveEditor app={app} vfs={vfs} palette={palette} onExit={handleExit} />;
    }
    if (app.type === "monitor") {
      return <InteractiveMonitor variant={app.variant} palette={palette} onExit={handleExit} />;
    }
    if (app.type === "matrix") {
      return <InteractiveMatrix reducedMotion={settings.reducedMotion} onExit={handleExit} />;
    }
    if (app.type === "sl") {
      return <InteractiveSl onExit={handleExit} />;
    }
    if (app.type === "pager") {
      return <InteractivePager app={app} palette={palette} onExit={handleExit} />;
    }
    if (app.type === "ssh") {
      return (
        <InteractiveSsh
          palette={palette}
          desktopActions={desktopActions}
          onExit={handleExit}
        />
      );
    }
    if (app.type === "devserver") {
      return (
        <InteractiveDevServer
          app={app}
          palette={palette}
          desktopActions={desktopActions}
          onExit={handleExit}
        />
      );
    }
  }

  return (
    <div className="relative flex-1 min-h-0 flex flex-col overflow-hidden">
      {/* Reverse History Search Bar (Ctrl+R) */}
      {searchOpen && (
        <div className="px-3 py-1.5 border-b border-white/15 bg-black/40 backdrop-blur-md flex flex-col gap-1 shrink-0 z-10">
          <div className="flex items-center gap-2 text-[12px]">
            <Search className="w-3.5 h-3.5 text-sky-400 shrink-0" />
            <span className="text-sky-400 shrink-0">reverse-i-search:</span>
            <input
              type="text"
              value={searchQuery}
              onChange={(e) => onSearchQueryChange(e.target.value)}
              onKeyDown={(e) => {
                if (e.key === "Escape") {
                  e.preventDefault();
                  onCloseSearch();
                } else if (e.key === "Enter" && searchMatches[0]) {
                  e.preventDefault();
                  onSelectSearchMatch(searchMatches[0].command);
                }
              }}
              autoFocus
              placeholder="type to search history..."
              className="flex-1 bg-transparent outline-none text-white placeholder:text-white/40"
            />
            <button
              type="button"
              onClick={onCloseSearch}
              aria-label="Close history search"
              className="p-0.5 rounded hover:bg-white/10"
            >
              <X className="w-3.5 h-3.5" />
            </button>
          </div>
          {searchMatches.length > 0 && (
            <div className="flex flex-wrap gap-1.5 pt-0.5">
              {searchMatches.slice(0, 5).map((m) => (
                <button
                  key={m.id}
                  type="button"
                  onClick={() => onSelectSearchMatch(m.command)}
                  className="px-2 py-0.5 rounded bg-white/10 hover:bg-sky-500/30 text-[11px] truncate max-w-[260px]"
                >
                  {m.command}
                </button>
              ))}
            </div>
          )}
        </div>
      )}

      {/* Scrollable Output + Active Input */}
      <div
        ref={scrollRef}
        onClick={(e) => {
          const sel = window.getSelection?.();
          if (sel && sel.toString().length > 0) return;
          if (e.target.closest("a") || e.target.closest("button")) return;
          inputRef.current?.focus();
        }}
        className="terminal-selection flex-1 min-h-0 overflow-y-auto overflow-x-auto os-scroll px-3.5 sm:px-4 py-3 select-text cursor-text overscroll-contain"
        style={{
          color: palette.foreground,
          "--term-selection": palette.selection,
        }}
      >
        <div className="min-w-0 space-y-0.5">
          {(activeTab?.lines || []).map((entry) => (
            <div
              key={entry.id}
              className="whitespace-pre-wrap break-words sm:whitespace-pre"
            >
              {entry.spans?.length === 1 && entry.spans[0].text === "" ? (
                <span>&nbsp;</span>
              ) : (
                entry.spans?.map((sp, idx) => {
                  const color = getToneColor(sp.tone, palette);
                  if (sp.href && isApprovedUrl(sp.href)) {
                    return (
                      <a
                        key={idx}
                        href={sp.href}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="underline underline-offset-2 hover:opacity-80"
                        style={{ color }}
                      >
                        {sp.text}
                      </a>
                    );
                  }
                  return (
                    <span key={idx} style={{ color }}>
                      {sp.text}
                    </span>
                  );
                })
              )}
            </div>
          ))}

          {/* Current Interactive Shell Prompt */}
          <TerminalInput
            inputRef={inputRef}
            prompt={prompt}
            value={inputValue}
            onChange={onInputChange}
            onSubmit={onSubmit}
            onKeyDown={onInputKeyDown}
            palette={palette}
            settings={settings}
            isRunning={Boolean(activeTab?.isRunning)}
            onCancel={onCancel}
          />

          {/* Tab Autocomplete Suggestions */}
          {activeTab?.completions?.length > 1 && (
            <div className="pt-2 pb-1 flex flex-wrap gap-x-4 gap-y-1 text-[12px]">
              {activeTab.completions.slice(0, 24).map((item) => (
                <button
                  key={item}
                  type="button"
                  onClick={() => onSelectCompletion(item)}
                  className="hover:underline text-left"
                  style={{ color: item.endsWith("/") ? palette.directory : palette.info }}
                >
                  {item}
                </button>
              ))}
              {activeTab.completions.length > 24 && (
                <span style={{ color: palette.muted }}>
                  ...and {activeTab.completions.length - 24} more
                </span>
              )}
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
