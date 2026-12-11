import { useEffect } from "react";
import {
  ChevronLeft,
  ChevronRight,
  Download,
  ExternalLink,
  Lock,
  X,
  ZoomIn,
  ZoomOut,
} from "lucide-react";
import { SafeMarkdownView } from "../../../utils/safeMarkdown.tsx";
import { computeFolderStats, formatFileSize, getChildren } from "../engine/vfsEngine.js";
import { useFinderStore } from "../store/finderStore.js";
import { formatFinderDate, useResolvedNodeUrl } from "../hooks/useFinderNodeUrl.js";
import { FinderItemThumbnail } from "./FinderIcons.jsx";

function formatJsonPretty(raw) {
  try {
    return JSON.stringify(JSON.parse(raw), null, 2);
  } catch {
    return raw;
  }
}

export default function QuickLookModal({ onOpenItem, onDownloadItems }) {
  const quickLook = useFinderStore((s) => s.quickLook);
  const nodes = useFinderStore((s) => s.nodes);
  const closeQuickLook = useFinderStore((s) => s.closeQuickLook);
  const stepQuickLook = useFinderStore((s) => s.stepQuickLook);
  const setQuickLookZoom = useFinderStore((s) => s.setQuickLookZoom);

  const node = quickLook.open ? nodes[quickLook.nodeId] : null;
  const resolvedUrl = useResolvedNodeUrl(node);

  useEffect(() => {
    if (!quickLook.open) return undefined;
    const onKey = (e) => {
      if (e.key === "Escape" || e.key === " ") {
        e.preventDefault();
        e.stopPropagation();
        closeQuickLook();
      } else if (e.key === "ArrowLeft") {
        e.preventDefault();
        stepQuickLook(-1);
      } else if (e.key === "ArrowRight") {
        e.preventDefault();
        stepQuickLook(1);
      }
    };
    window.addEventListener("keydown", onKey, true);
    return () => window.removeEventListener("keydown", onKey, true);
  }, [quickLook.open, closeQuickLook, stepQuickLook]);

  if (!quickLook.open || !node) return null;

  const canStep = quickLook.itemIds.length > 1;
  const folderStats = node.type === "folder" ? computeFolderStats(nodes, node.id) : null;
  const folderChildren = node.type === "folder" ? getChildren(nodes, node.id).slice(0, 8) : [];

  const appNameForNode =
    node.fileType === "pdf"
      ? "Preview"
      : node.fileType === "img"
      ? "Preview"
      : node.fileType === "video"
      ? "QuickTime Player"
      : node.fileType === "url"
      ? "Safari"
      : node.fileType === "audio"
      ? "Audio Player"
      : node.fileType === "app"
      ? node.name.replace(/\.app$/, "")
      : node.type === "folder"
      ? "Finder"
      : "TextEdit";

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-label={`Quick Look: ${node.name}`}
      onClick={closeQuickLook}
      className="fixed inset-0 z-[9500] bg-black/45 backdrop-blur-sm flex items-center justify-center p-3 sm:p-6"
    >
      <div
        onClick={(e) => e.stopPropagation()}
        className="tahoe-glass-elevated w-[min(94vw,780px)] h-[min(86vh,600px)] rounded-[20px] flex flex-col overflow-hidden shadow-2xl border border-white/25"
      >
        {/* Top Bar */}
        <div className="h-12 px-4 border-b border-[var(--os-separator)] flex items-center justify-between gap-2 shrink-0">
          <div className="flex items-center gap-2 min-w-0">
            <button
              type="button"
              onClick={closeQuickLook}
              aria-label="Close Quick Look"
              className="w-7 h-7 rounded-full bg-black/8 dark:bg-white/12 hover:bg-black/15 flex items-center justify-center"
            >
              <X className="w-4 h-4" />
            </button>
            <div className="min-w-0">
              <div className="text-[13px] font-semibold truncate flex items-center gap-1.5">
                <span className="truncate">{node.name}</span>
                {node.isReadOnly && (
                  <Lock className="w-3 h-3 opacity-55 shrink-0" title="Portfolio-managed file" />
                )}
              </div>
              <div className="text-[10.5px] opacity-60 truncate">
                {node.kind} · {node.type === "folder" ? `${folderStats?.directCount || 0} items` : formatFileSize(node.size)}
              </div>
            </div>
          </div>

          <div className="flex items-center gap-1.5 shrink-0">
            {canStep && (
              <div className="flex items-center gap-0.5 mr-1">
                <button
                  type="button"
                  onClick={() => stepQuickLook(-1)}
                  aria-label="Previous item"
                  className="p-1.5 rounded-[7px] hover:bg-black/8 dark:hover:bg-white/10"
                >
                  <ChevronLeft className="w-4 h-4" />
                </button>
                <button
                  type="button"
                  onClick={() => stepQuickLook(1)}
                  aria-label="Next item"
                  className="p-1.5 rounded-[7px] hover:bg-black/8 dark:hover:bg-white/10"
                >
                  <ChevronRight className="w-4 h-4" />
                </button>
              </div>
            )}

            {(node.fileType === "img" || node.fileType === "txt" || node.fileType === "md" || node.fileType === "json") && (
              <div className="hidden sm:flex items-center gap-0.5 bg-black/6 dark:bg-white/10 rounded-[7px] p-0.5">
                <button
                  type="button"
                  onClick={() => setQuickLookZoom(quickLook.zoom - 0.2)}
                  aria-label="Zoom out"
                  className="p-1 rounded hover:bg-white/60 dark:hover:bg-white/15"
                >
                  <ZoomOut className="w-3.5 h-3.5" />
                </button>
                <button
                  type="button"
                  onClick={() => setQuickLookZoom(1)}
                  className="px-1.5 text-[10.5px] font-medium"
                >
                  {Math.round(quickLook.zoom * 100)}%
                </button>
                <button
                  type="button"
                  onClick={() => setQuickLookZoom(quickLook.zoom + 0.2)}
                  aria-label="Zoom in"
                  className="p-1 rounded hover:bg-white/60 dark:hover:bg-white/15"
                >
                  <ZoomIn className="w-3.5 h-3.5" />
                </button>
              </div>
            )}

            {node.type === "file" && node.fileType !== "app" && (
              <button
                type="button"
                onClick={() => onDownloadItems?.([node.id])}
                title="Download"
                aria-label="Download file"
                className="p-1.5 rounded-[8px] bg-black/7 dark:bg-white/10 hover:bg-black/12"
              >
                <Download className="w-3.5 h-3.5" />
              </button>
            )}

            <button
              type="button"
              onClick={() => {
                closeQuickLook();
                onOpenItem?.(node);
              }}
              className="px-3 py-1 rounded-[8px] bg-[var(--accent-primary)] text-white text-[12px] font-medium flex items-center gap-1.5 hover:opacity-95"
            >
              <ExternalLink className="w-3.5 h-3.5" />
              <span>Open in {appNameForNode}</span>
            </button>
          </div>
        </div>

        {/* Preview Stage */}
        <div className="flex-1 min-h-0 overflow-auto os-scroll p-5 flex items-center justify-center bg-black/[0.03] dark:bg-black/25">
          {node.type === "folder" ? (
            <div className="w-full max-w-md rounded-[16px] border border-[var(--os-separator)] bg-[var(--surface-primary)] p-5 space-y-4">
              <div className="flex items-center gap-3.5">
                <FinderItemThumbnail node={node} sizePx={56} />
                <div className="min-w-0">
                  <div className="text-[15px] font-bold truncate">{node.name}</div>
                  <div className="text-[12px] opacity-65">
                    {folderStats?.directCount || 0} direct · {folderStats?.nestedCount || 0} total items ·{" "}
                    {formatFileSize(folderStats?.totalSize || 0)}
                  </div>
                </div>
              </div>
              {node.summary && <p className="text-[12.5px] opacity-80">{node.summary}</p>}
              {folderChildren.length > 0 && (
                <div className="border-t border-[var(--os-separator)] pt-3 space-y-1">
                  <div className="text-[10.5px] font-semibold uppercase tracking-wider opacity-50">
                    Contents Preview
                  </div>
                  {folderChildren.map((ch) => (
                    <div key={ch.id} className="flex items-center justify-between text-[12px] py-0.5">
                      <span className="truncate">{ch.name}</span>
                      <span className="opacity-55 text-[11px] shrink-0">
                        {ch.type === "folder" ? "Folder" : formatFileSize(ch.size)}
                      </span>
                    </div>
                  ))}
                </div>
              )}
            </div>
          ) : node.fileType === "img" && resolvedUrl ? (
            <img
              src={resolvedUrl}
              alt={node.name}
              style={{ transform: `scale(${quickLook.zoom})` }}
              className="max-h-full max-w-full object-contain rounded-[10px] shadow-lg transition-transform origin-center"
            />
          ) : node.fileType === "pdf" && resolvedUrl ? (
            <iframe
              src={`${resolvedUrl}#view=FitH`}
              title={node.name}
              className="w-full h-full rounded-[10px] border border-[var(--os-separator)] bg-white"
            />
          ) : node.fileType === "video" && resolvedUrl ? (
            <video
              controls
              autoPlay={false}
              src={resolvedUrl}
              className="max-h-full max-w-full rounded-[12px] shadow-lg bg-black"
            />
          ) : node.fileType === "audio" && resolvedUrl ? (
            <div className="w-full max-w-md rounded-[16px] border border-[var(--os-separator)] bg-[var(--surface-primary)] p-6 flex flex-col items-center gap-4 text-center">
              <FinderItemThumbnail node={node} sizePx={84} />
              <div>
                <div className="text-[15px] font-bold">{node.name}</div>
                <div className="text-[12px] opacity-65">{node.kind} · {formatFileSize(node.size)}</div>
              </div>
              <audio controls autoPlay={false} src={resolvedUrl} className="w-full" />
            </div>
          ) : node.fileType === "md" ? (
            <div
              style={{ fontSize: `${Math.round(quickLook.zoom * 100)}%` }}
              className="w-full h-full overflow-y-auto os-scroll rounded-[12px] border border-[var(--os-separator)] bg-[var(--surface-primary)] p-6"
            >
              {node.subtitle && <h3 className="text-[17px] font-bold mb-3">{node.subtitle}</h3>}
              <SafeMarkdownView content={node.content || "_Empty Markdown document._"} />
            </div>
          ) : node.fileType === "txt" || node.fileType === "json" ? (
            <div
              style={{ fontSize: `${Math.round(quickLook.zoom * 100)}%` }}
              className="w-full h-full overflow-y-auto os-scroll rounded-[12px] border border-[var(--os-separator)] bg-[var(--surface-primary)] p-6"
            >
              {node.subtitle && <h3 className="text-[16px] font-bold mb-3">{node.subtitle}</h3>}
              <pre
                className={`whitespace-pre-wrap leading-relaxed ${
                  node.fileType === "json" ? "font-mono text-[12px]" : "font-sans text-[13px]"
                }`}
              >
                {node.fileType === "json"
                  ? formatJsonPretty(node.content || "{}")
                  : node.content || "Empty text file."}
              </pre>
            </div>
          ) : node.fileType === "url" ? (
            <div className="w-full max-w-md rounded-[16px] border border-[var(--os-separator)] bg-[var(--surface-primary)] p-6 text-center space-y-3">
              <FinderItemThumbnail node={node} sizePx={64} className="mx-auto" />
              <div className="text-[15px] font-bold">{node.name}</div>
              <div className="text-[12px] opacity-70 break-all">
                {node.internalUrl || node.href || "Web Shortcut"}
              </div>
              <button
                type="button"
                onClick={() => {
                  closeQuickLook();
                  onOpenItem?.(node);
                }}
                className="px-4 py-1.5 rounded-[9px] bg-[var(--accent-primary)] text-white text-[12.5px] font-medium"
              >
                Open in Safari
              </button>
            </div>
          ) : (
            <div className="w-full max-w-md rounded-[16px] border border-[var(--os-separator)] bg-[var(--surface-primary)] p-6 text-center space-y-3">
              <FinderItemThumbnail node={node} sizePx={72} className="mx-auto" />
              <div className="text-[15px] font-bold">{node.name}</div>
              <div className="text-[12px] opacity-65">
                {node.kind} · {formatFileSize(node.size)}
              </div>
              <p className="text-[12px] opacity-60">
                Modified {formatFinderDate(node.modifiedAt)}
              </p>
              {node.subtitle && <p className="text-[12px] opacity-80">{node.subtitle}</p>}
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
