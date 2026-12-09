import { useEffect, useState } from "react";
import { Code2, Copy, X } from "lucide-react";
import { useDesktopStore } from "../../../store/desktopStore.js";
import { getSecurityInfo } from "../engine/URLResolver.js";
import { useSafariStore } from "../store/safariStore.js";

export default function SafariDeveloperPanel({ tab, viewportRef }) {
  const developerPanelOpen = useSafariStore((s) => s.developerPanelOpen);
  const setDeveloperPanelOpen = useSafariStore((s) => s.setDeveloperPanelOpen);
  const settings = useSafariStore((s) => s.settings);
  const showToast = useDesktopStore((s) => s.showToast);

  const [dims, setDims] = useState({ width: 0, height: 0 });

  useEffect(() => {
    if (!developerPanelOpen || !viewportRef?.current) return undefined;
    const update = () => {
      const rect = viewportRef.current?.getBoundingClientRect();
      if (rect) {
        setDims({ width: Math.round(rect.width), height: Math.round(rect.height) });
      }
    };
    update();
    window.addEventListener("resize", update);
    return () => window.removeEventListener("resize", update);
  }, [developerPanelOpen, viewportRef, tab?.id]);

  if (!settings.developerMode || !developerPanelOpen || !tab) return null;

  const security = getSecurityInfo(tab.url);
  const isCrossOrigin = tab.pageType === "external";

  return (
    <div className="border-t border-[var(--os-separator)] bg-[var(--surface-secondary)] backdrop-blur-xl p-3 text-[11.5px] max-h-56 overflow-y-auto os-scroll shrink-0 space-y-2.5">
      <div className="flex items-center justify-between">
        <div className="flex items-center gap-1.5 font-semibold">
          <Code2 className="w-3.5 h-3.5 text-[#0a84ff]" />
          <span>Safari Web Inspector (Portfolio Developer Mode)</span>
        </div>
        <button
          type="button"
          onClick={() => setDeveloperPanelOpen(false)}
          aria-label="Close Developer Inspector"
          className="p-1 rounded hover:bg-black/8 dark:hover:bg-white/12"
        >
          <X className="w-3.5 h-3.5" />
        </button>
      </div>

      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-2">
        <div className="p-2 rounded-[9px] bg-black/[0.03] dark:bg-white/[0.04] border border-[var(--os-separator)]">
          <div className="text-[10px] uppercase opacity-55">Current URL</div>
          <div className="font-mono truncate mt-0.5">{tab.url}</div>
          <button
            type="button"
            onClick={() => {
              navigator.clipboard?.writeText(tab.url).catch(() => {});
              showToast("URL Copied", tab.url);
            }}
            className="mt-1 inline-flex items-center gap-1 text-[10.5px] text-[#0a84ff] hover:underline"
          >
            <Copy className="w-3 h-3" /> Copy URL
          </button>
        </div>

        <div className="p-2 rounded-[9px] bg-black/[0.03] dark:bg-white/[0.04] border border-[var(--os-separator)]">
          <div className="text-[10px] uppercase opacity-55">Page State & Security</div>
          <div className="mt-0.5">
            Type: <span className="font-semibold">{tab.pageType}</span> ·{" "}
            {tab.isLoading ? "Loading..." : "Idle"}
          </div>
          <div className="opacity-70 truncate">{security.label}</div>
        </div>

        <div className="p-2 rounded-[9px] bg-black/[0.03] dark:bg-white/[0.04] border border-[var(--os-separator)]">
          <div className="text-[10px] uppercase opacity-55">Viewport & Zoom</div>
          <div className="font-mono mt-0.5">
            {dims.width} × {dims.height} px · {Math.round((tab.zoom || 1) * 100)}%
          </div>
          <div className="opacity-65 truncate">
            {typeof navigator !== "undefined" ? navigator.platform : "Browser"}
          </div>
        </div>

        <div className="p-2 rounded-[9px] bg-black/[0.03] dark:bg-white/[0.04] border border-[var(--os-separator)]">
          <div className="text-[10px] uppercase opacity-55">Tab Navigation Stack</div>
          <div className="mt-0.5">
            Entry {tab.historyIndex + 1} of {tab.historyStack?.length || 1}
          </div>
          <div className="opacity-65 truncate">
            {tab.isPrivate ? "Private Session (Non-Persisted)" : `Group: ${tab.groupId}`}
          </div>
        </div>
      </div>

      {isCrossOrigin ? (
        <div className="text-[11px] opacity-70">
          DOM & source inspection of third-party origins is restricted by browser
          same-origin isolation. Showing observable URL, embed header check, and
          navigation stack only.
        </div>
      ) : (
        <div className="text-[11px] opacity-70">
          Internal Route Metadata: Title=&ldquo;{tab.title}&rdquo; · History Stack=[
          {(tab.historyStack || []).map((e) => e.url).join(" → ")}]
        </div>
      )}
    </div>
  );
}
