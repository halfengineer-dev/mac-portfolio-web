import { useEffect, useMemo, useRef, useState } from "react";
import { Folder, X } from "lucide-react";
import { getVirtualPath } from "../engine/vfsEngine.js";
import { useFinderStore } from "../store/finderStore.js";

function GoToFolderContent({ windowId }) {
  const nodes = useFinderStore((s) => s.nodes);
  const closeGoToFolder = useFinderStore((s) => s.closeGoToFolder);
  const submitGoToFolder = useFinderStore((s) => s.submitGoToFolder);

  const [pathInput, setPathInput] = useState("/Users/Sourav/Documents");
  const [errorMsg, setErrorMsg] = useState("");
  const inputRef = useRef(null);

  useEffect(() => {
    const raf = requestAnimationFrame(() => {
      inputRef.current?.focus();
      inputRef.current?.select();
    });
    return () => cancelAnimationFrame(raf);
  }, []);

  const folderPaths = useMemo(() => {
    return Object.values(nodes)
      .filter((n) => n.type === "folder")
      .map((n) => ({
        id: n.id,
        name: n.name,
        path: getVirtualPath(nodes, n.id),
      }))
      .sort((a, b) => a.path.localeCompare(b.path));
  }, [nodes]);

  const suggestions = useMemo(() => {
    const q = pathInput.trim().toLowerCase();
    if (!q) return folderPaths.slice(0, 6);
    return folderPaths
      .filter((f) => f.path.toLowerCase().includes(q) || f.name.toLowerCase().includes(q))
      .slice(0, 6);
  }, [folderPaths, pathInput]);

  const handleSubmit = (e) => {
    e.preventDefault();
    const res = submitGoToFolder(windowId, pathInput);
    if (res?.error) {
      setErrorMsg(res.error);
    }
  };

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-label="Go to Folder"
      onClick={closeGoToFolder}
      className="fixed inset-0 z-[9550] bg-black/35 backdrop-blur-xs flex items-start justify-center pt-24 p-4"
    >
      <div
        onClick={(e) => e.stopPropagation()}
        className="tahoe-glass-elevated w-[min(92vw,460px)] rounded-[16px] p-4 shadow-2xl border border-white/25 space-y-3"
      >
        <div className="flex items-center justify-between">
          <h3 className="text-[13.5px] font-bold">Go to Folder</h3>
          <button
            type="button"
            onClick={closeGoToFolder}
            aria-label="Close Go to Folder"
            className="p-1 rounded opacity-60 hover:opacity-100"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        <form onSubmit={handleSubmit} className="space-y-2.5">
          <input
            ref={inputRef}
            type="text"
            value={pathInput}
            onChange={(e) => {
              setPathInput(e.target.value);
              setErrorMsg("");
            }}
            onKeyDown={(e) => {
              if (e.key === "Escape") closeGoToFolder();
            }}
            placeholder="e.g. ~/Documents, /Users/Sourav/Projects"
            className="w-full h-9 px-3 rounded-[9px] bg-black/6 dark:bg-white/10 border border-[var(--accent-primary)] text-[13px] outline-none"
          />

          {errorMsg && (
            <p className="text-[11.5px] text-rose-500 font-medium">{errorMsg}</p>
          )}

          {suggestions.length > 0 && (
            <div className="rounded-[10px] border border-[var(--os-separator)] bg-black/[0.02] dark:bg-white/[0.03] divide-y divide-[var(--os-separator)] max-h-44 overflow-y-auto os-scroll">
              {suggestions.map((s) => (
                <button
                  key={s.id}
                  type="button"
                  onClick={() => {
                    setPathInput(s.path);
                    submitGoToFolder(windowId, s.path);
                  }}
                  className="w-full flex items-center gap-2 px-2.5 py-1.5 text-[12px] text-left hover:bg-[var(--accent-primary)] hover:text-white"
                >
                  <Folder className="w-3.5 h-3.5 shrink-0 opacity-75" />
                  <span className="truncate">{s.path}</span>
                </button>
              ))}
            </div>
          )}

          <div className="flex justify-end gap-2 pt-1">
            <button
              type="button"
              onClick={closeGoToFolder}
              className="px-3 py-1.5 rounded-[8px] bg-black/7 dark:bg-white/10 text-[12px] font-medium"
            >
              Cancel
            </button>
            <button
              type="submit"
              className="px-3.5 py-1.5 rounded-[8px] bg-[var(--accent-primary)] text-white text-[12px] font-medium"
            >
              Go
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}

export default function GoToFolderModal() {
  const goToFolder = useFinderStore((s) => s.goToFolder);
  if (!goToFolder.open) return null;
  return <GoToFolderContent key={goToFolder.windowId || "open"} windowId={goToFolder.windowId} />;
}
