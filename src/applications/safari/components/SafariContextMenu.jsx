import { useEffect, useRef } from "react";
import {
  BookmarkPlus,
  Copy,
  Download,
  ExternalLink,
  Plus,
  RotateCw,
  Search,
  X,
} from "lucide-react";
import { useOutsideClick } from "../../../hooks/useOutsideClick.js";
import { useDesktopStore } from "../../../store/desktopStore.js";
import { isExternalHttpUrl } from "../engine/URLResolver.js";
import { useSafariStore } from "../store/safariStore.js";

export default function SafariContextMenu({ menu, onClose }) {
  const ref = useRef(null);
  const navigate = useSafariStore((s) => s.navigate);
  const reloadTab = useSafariStore((s) => s.reloadTab);
  const duplicateTab = useSafariStore((s) => s.duplicateTab);
  const closeTab = useSafariStore((s) => s.closeTab);
  const addBookmark = useSafariStore((s) => s.addBookmark);
  const startDownload = useSafariStore((s) => s.startDownload);
  const showToast = useDesktopStore((s) => s.showToast);

  useOutsideClick(ref, onClose, Boolean(menu));

  useEffect(() => {
    if (!menu) return undefined;
    const onEsc = (e) => {
      if (e.key === "Escape") onClose();
    };
    window.addEventListener("keydown", onEsc);
    return () => window.removeEventListener("keydown", onEsc);
  }, [menu, onClose]);

  if (!menu) return null;

  const { x, y, kind, linkUrl, selectedText, tab } = menu;
  const safeX = Math.max(8, Math.min(window.innerWidth - 230, x));
  const safeY = Math.max(40, Math.min(window.innerHeight - 280, y));

  return (
    <div
      ref={ref}
      role="menu"
      aria-label="Safari context menu"
      style={{ left: safeX, top: safeY }}
      className="tahoe-glass-elevated fixed z-[9300] w-54 rounded-[14px] p-1.5 text-[12px] select-none shadow-2xl"
    >
      {kind === "tab" && tab && (
        <>
          <button
            type="button"
            role="menuitem"
            onClick={() => {
              reloadTab(tab.id);
              onClose();
            }}
            className="w-full flex items-center gap-2 px-2.5 py-1.5 rounded-[8px] hover:bg-[#0a84ff] hover:text-white text-left"
          >
            <RotateCw className="w-3.5 h-3.5" />
            <span>Reload Tab</span>
          </button>
          <button
            type="button"
            role="menuitem"
            onClick={() => {
              duplicateTab(tab.id);
              onClose();
            }}
            className="w-full flex items-center gap-2 px-2.5 py-1.5 rounded-[8px] hover:bg-[#0a84ff] hover:text-white text-left"
          >
            <Plus className="w-3.5 h-3.5" />
            <span>Duplicate Tab</span>
          </button>
          <button
            type="button"
            role="menuitem"
            onClick={() => {
              addBookmark({
                title: tab.title,
                url: tab.url,
                favicon: tab.favicon,
              });
              showToast("Bookmarked", tab.title);
              onClose();
            }}
            className="w-full flex items-center gap-2 px-2.5 py-1.5 rounded-[8px] hover:bg-[#0a84ff] hover:text-white text-left"
          >
            <BookmarkPlus className="w-3.5 h-3.5" />
            <span>Bookmark Tab</span>
          </button>
          <div className="my-1 mx-2 h-[1px] bg-[var(--os-separator)]" />
          <button
            type="button"
            role="menuitem"
            onClick={() => {
              closeTab(tab.id);
              onClose();
            }}
            className="w-full flex items-center gap-2 px-2.5 py-1.5 rounded-[8px] hover:bg-[#ff3b30] hover:text-white text-left"
          >
            <X className="w-3.5 h-3.5" />
            <span>Close Tab</span>
          </button>
        </>
      )}

      {kind === "page" && (
        <>
          {linkUrl && (
            <>
              <button
                type="button"
                role="menuitem"
                onClick={() => {
                  navigate(linkUrl, { newTab: true });
                  onClose();
                }}
                className="w-full flex items-center gap-2 px-2.5 py-1.5 rounded-[8px] hover:bg-[#0a84ff] hover:text-white text-left"
              >
                <Plus className="w-3.5 h-3.5" />
                <span>Open Link in New Tab</span>
              </button>
              <button
                type="button"
                role="menuitem"
                onClick={() => {
                  navigator.clipboard?.writeText(linkUrl).catch(() => {});
                  showToast("Link Copied", linkUrl);
                  onClose();
                }}
                className="w-full flex items-center gap-2 px-2.5 py-1.5 rounded-[8px] hover:bg-[#0a84ff] hover:text-white text-left"
              >
                <Copy className="w-3.5 h-3.5" />
                <span>Copy Link Address</span>
              </button>
              <button
                type="button"
                role="menuitem"
                onClick={() => {
                  addBookmark({ title: linkUrl, url: linkUrl });
                  showToast("Link Bookmarked", linkUrl);
                  onClose();
                }}
                className="w-full flex items-center gap-2 px-2.5 py-1.5 rounded-[8px] hover:bg-[#0a84ff] hover:text-white text-left"
              >
                <BookmarkPlus className="w-3.5 h-3.5" />
                <span>Bookmark Link</span>
              </button>
              <button
                type="button"
                role="menuitem"
                onClick={() => {
                  startDownload(linkUrl);
                  onClose();
                }}
                className="w-full flex items-center gap-2 px-2.5 py-1.5 rounded-[8px] hover:bg-[#0a84ff] hover:text-white text-left"
              >
                <Download className="w-3.5 h-3.5" />
                <span>Download Linked File</span>
              </button>
              {isExternalHttpUrl(linkUrl) && (
                <a
                  href={linkUrl}
                  target="_blank"
                  rel="noopener noreferrer"
                  onClick={onClose}
                  className="w-full flex items-center gap-2 px-2.5 py-1.5 rounded-[8px] hover:bg-[#0a84ff] hover:text-white text-left"
                >
                  <ExternalLink className="w-3.5 h-3.5" />
                  <span>Open Externally</span>
                </a>
              )}
              <div className="my-1 mx-2 h-[1px] bg-[var(--os-separator)]" />
            </>
          )}

          {selectedText && (
            <>
              <button
                type="button"
                role="menuitem"
                onClick={() => {
                  navigator.clipboard?.writeText(selectedText).catch(() => {});
                  showToast("Text Copied", selectedText.slice(0, 48));
                  onClose();
                }}
                className="w-full flex items-center gap-2 px-2.5 py-1.5 rounded-[8px] hover:bg-[#0a84ff] hover:text-white text-left"
              >
                <Copy className="w-3.5 h-3.5" />
                <span>Copy Selected Text</span>
              </button>
              <button
                type="button"
                role="menuitem"
                onClick={() => {
                  navigate(selectedText, { newTab: true });
                  onClose();
                }}
                className="w-full flex items-center gap-2 px-2.5 py-1.5 rounded-[8px] hover:bg-[#0a84ff] hover:text-white text-left"
              >
                <Search className="w-3.5 h-3.5" />
                <span className="truncate">
                  Search Web for &ldquo;{selectedText.slice(0, 18)}&rdquo;
                </span>
              </button>
              <div className="my-1 mx-2 h-[1px] bg-[var(--os-separator)]" />
            </>
          )}

          <button
            type="button"
            role="menuitem"
            onClick={() => {
              reloadTab(tab?.id);
              onClose();
            }}
            className="w-full flex items-center gap-2 px-2.5 py-1.5 rounded-[8px] hover:bg-[#0a84ff] hover:text-white text-left"
          >
            <RotateCw className="w-3.5 h-3.5" />
            <span>Reload Page</span>
          </button>
          <button
            type="button"
            role="menuitem"
            onClick={() => {
              addBookmark({
                title: tab?.title || "Page",
                url: tab?.url,
                favicon: tab?.favicon,
              });
              showToast("Bookmarked", tab?.title || "");
              onClose();
            }}
            className="w-full flex items-center gap-2 px-2.5 py-1.5 rounded-[8px] hover:bg-[#0a84ff] hover:text-white text-left"
          >
            <BookmarkPlus className="w-3.5 h-3.5" />
            <span>Bookmark Page</span>
          </button>
        </>
      )}
    </div>
  );
}
