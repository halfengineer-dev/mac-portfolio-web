import { useState } from "react";
import { AlertTriangle, X } from "lucide-react";
import { APP_NAMES, useDesktopStore } from "../../../store/desktopStore";

export default function ForceQuitModal() {
  const isOpen = useDesktopStore((s) => s.isForceQuitOpen);
  const closeForceQuit = useDesktopStore((s) => s.closeForceQuit);
  const windows = useDesktopStore((s) => s.windows);
  const closeWindow = useDesktopStore((s) => s.closeWindow);
  const openWindow = useDesktopStore((s) => s.openWindow);

  const openEntries = Object.entries(windows).filter(([, w]) => w.isOpen);
  const [selectedId, setSelectedId] = useState(null);

  if (!isOpen) return null;

  const activeSelection =
    selectedId && windows[selectedId]?.isOpen
      ? selectedId
      : openEntries[0]?.[0] || null;

  return (
    <div className="fixed inset-0 z-[9600] flex items-center justify-center p-4 bg-black/30 backdrop-blur-[2px]">
      <div
        role="dialog"
        aria-modal="true"
        aria-label="Force Quit Applications"
        className="os-surface tahoe-glass-elevated w-full max-w-[410px] rounded-[22px] p-4 shadow-2xl"
      >
        <div className="flex items-center justify-between mb-2">
          <div className="flex items-center gap-2">
            <AlertTriangle className="w-4 h-4 text-[#ff9500]" />
            <h3 className="text-[14px] font-bold">Force Quit Applications</h3>
          </div>
          <button
            type="button"
            onClick={closeForceQuit}
            aria-label="Close Force Quit"
            className="w-6 h-6 rounded-full hover:bg-black/10 dark:hover:bg-white/15 flex items-center justify-center"
          >
            <X className="w-3.5 h-3.5" />
          </button>
        </div>

        <p className="text-[11.5px] opacity-70 mb-3">
          Select an open portfolio window to force close it immediately.
        </p>

        <div className="border border-[var(--os-separator)] rounded-[10px] bg-black/[0.03] dark:bg-white/[0.04] h-44 overflow-y-auto os-scroll p-1.5 space-y-0.5">
          {openEntries.length === 0 ? (
            <div className="h-full flex items-center justify-center text-[12px] opacity-55">
              No open application windows
            </div>
          ) : (
            openEntries.map(([id, win]) => {
              const selected = activeSelection === id;
              return (
                <button
                  key={id}
                  type="button"
                  onClick={() => setSelectedId(id)}
                  onDoubleClick={() => closeWindow(id)}
                  className={`w-full flex items-center justify-between px-3 py-1.5 rounded-[7px] text-[12.5px] text-left ${
                    selected
                      ? "bg-[#007aff] text-white font-medium"
                      : "hover:bg-black/6 dark:hover:bg-white/10"
                  }`}
                >
                  <span>{APP_NAMES[id] || id}</span>
                  <span className="text-[10.5px] opacity-75">
                    {win.isMinimized ? "Minimized" : "Running"}
                  </span>
                </button>
              );
            })
          )}
        </div>

        <div className="mt-3.5 flex items-center justify-between gap-2">
          <button
            type="button"
            onClick={() => {
              closeForceQuit();
              openWindow("finder", null, { finderLocation: "work", finderFolderId: null });
            }}
            className="px-3 py-1.5 rounded-[8px] bg-black/8 dark:bg-white/12 hover:bg-black/14 dark:hover:bg-white/18 text-[12px] font-medium"
          >
            Relaunch Finder
          </button>

          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={closeForceQuit}
              className="px-3 py-1.5 rounded-[8px] bg-black/8 dark:bg-white/12 text-[12px] font-medium"
            >
              Done
            </button>
            <button
              type="button"
              disabled={!activeSelection}
              onClick={() => activeSelection && closeWindow(activeSelection)}
              className="px-3 py-1.5 rounded-[8px] bg-[#ff3b30] text-white text-[12px] font-semibold disabled:opacity-40"
            >
              Force Quit
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}
