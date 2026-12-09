import { useEffect, useRef, useState } from "react";
import { ExternalLink, Globe, Loader2, X } from "lucide-react";
import { useSafariStore } from "../store/safariStore.js";
import SafariDeveloperPanel from "./SafariDeveloperPanel.jsx";
import SafariFindBar from "./SafariFindBar.jsx";
import SafariPortfolioPages from "./SafariPortfolioPages.jsx";
import SafariResumeViewer from "./SafariResumeViewer.jsx";
import SafariSearchResults from "./SafariSearchResults.jsx";
import SafariStartPage from "./SafariStartPage.jsx";
import SafariUnavailablePage from "./SafariUnavailablePage.jsx";

export default function SafariWebView({ tab, isPrivate = false, onContextMenu }) {
  const reloadNonce = useSafariStore((s) => s.reloadNonceByTab[tab?.id] || 0);
  const markTabLoaded = useSafariStore((s) => s.markTabLoaded);
  const markTabUnavailable = useSafariStore((s) => s.markTabUnavailable);
  const stopLoading = useSafariStore((s) => s.stopLoading);

  const viewportRef = useRef(null);
  const contentRef = useRef(null);
  const [slowHintKey, setSlowHintKey] = useState(null);

  const tabKey = tab ? `${tab.id}-${tab.url}-${reloadNonce}` : "";
  const slowExternalHint = slowHintKey === tabKey;

  useEffect(() => {
    if (!tab || tab.pageType !== "external" || !tab.isLoading) return undefined;
    const keySnapshot = `${tab.id}-${tab.url}-${reloadNonce}`;
    const tabId = tab.id;
    const timer = setTimeout(() => {
      stopLoading(tabId);
      setSlowHintKey(keySnapshot);
    }, 8500);
    return () => clearTimeout(timer);
  }, [tab, reloadNonce, stopLoading]);

  if (!tab) return null;

  const handleContextMenu = (e) => {
    const anchor = e.target.closest?.("a[href]");
    const selection = window.getSelection?.()?.toString()?.trim() || "";
    onContextMenu?.(e, {
      kind: "page",
      linkUrl: anchor?.getAttribute("href") || null,
      selectedText: selection,
      tab,
    });
  };

  const zoomScale = tab.zoom && tab.zoom !== 1 ? tab.zoom : 1;
  const externalDomain = (() => {
    try {
      return new URL(tab.url).hostname;
    } catch {
      return tab.url;
    }
  })();

  return (
    <div
      ref={viewportRef}
      onContextMenu={handleContextMenu}
      className="flex-1 min-w-0 min-h-0 flex flex-col relative overflow-hidden bg-[var(--surface-primary)]"
    >
      {/* Cmd+F Find on Page Bar */}
      <SafariFindBar contentRef={contentRef} tab={tab} />

      {/* Main Content Area */}
      <div
        ref={contentRef}
        style={
          zoomScale !== 1 && tab.pageType !== "pdf" && tab.pageType !== "external"
            ? { zoom: zoomScale }
            : undefined
        }
        className="flex-1 min-h-0 flex flex-col overflow-hidden relative"
      >
        {tab.pageType === "start" && <SafariStartPage isPrivate={isPrivate} />}

        {tab.pageType === "search" && <SafariSearchResults tab={tab} />}

        {tab.pageType === "portfolio" && <SafariPortfolioPages tab={tab} />}

        {tab.pageType === "pdf" && <SafariResumeViewer tab={tab} />}

        {(tab.pageType === "unavailable" || tab.pageType === "invalid") && (
          <SafariUnavailablePage tab={tab} />
        )}

        {tab.pageType === "external" && (
          <div className="relative flex-1 flex flex-col min-h-0 bg-white">
            {/* External Embed Compatibility Notice / Slow Hint Bar */}
            {slowExternalHint && (
              <div className="px-3 py-1.5 bg-amber-50 dark:bg-amber-950/90 border-b border-amber-200 dark:border-amber-800 text-amber-900 dark:text-amber-100 text-[11.5px] flex items-center justify-between gap-2 shrink-0">
                <span>
                  If <strong>{externalDomain}</strong> appears blank, it may restrict
                  third-party framing in your browser.
                </span>
                <div className="flex items-center gap-2 shrink-0">
                  <a
                    href={tab.url}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="font-semibold text-[#007aff] hover:underline inline-flex items-center gap-1"
                  >
                    <span>Open Externally</span>
                    <ExternalLink className="w-3 h-3" />
                  </a>
                  <button
                    type="button"
                    onClick={() => setSlowHintKey(null)}
                    aria-label="Dismiss notice"
                  >
                    <X className="w-3.5 h-3.5" />
                  </button>
                </div>
              </div>
            )}

            {/* Loading Overlay */}
            {tab.isLoading && (
              <div className="px-3 py-1.5 bg-[var(--surface-secondary)] text-[var(--text-primary)] border-b border-[var(--os-separator)] text-[11.5px] flex items-center justify-between gap-2 shrink-0">
                <span className="flex items-center gap-2 truncate">
                  <Loader2 className="w-3.5 h-3.5 animate-spin text-[#0a84ff] shrink-0" />
                  <Globe className="w-3.5 h-3.5 opacity-60 shrink-0" />
                  <span className="truncate">Loading {externalDomain}...</span>
                </span>
                <button
                  type="button"
                  onClick={() => stopLoading(tab.id)}
                  className="px-2 py-0.5 rounded bg-black/8 dark:bg-white/12 text-[11px] font-medium shrink-0"
                >
                  Stop
                </button>
              </div>
            )}

            <iframe
              key={`${tab.id}-${tab.url}-${reloadNonce}`}
              src={tab.url}
              title={tab.title || externalDomain}
              sandbox="allow-scripts allow-same-origin allow-forms allow-popups"
              referrerPolicy="no-referrer"
              onLoad={() => markTabLoaded(tab.id)}
              onError={() =>
                markTabUnavailable(tab.id, {
                  code: "EMBED_BLOCKED",
                  title: "Website Cannot Be Embedded",
                  message: `${externalDomain} refused to display inside an embedded frame.`,
                })
              }
              className="w-full flex-1 border-0 bg-white"
            />
          </div>
        )}
      </div>

      {/* Developer Mode Web Inspector */}
      <SafariDeveloperPanel tab={tab} viewportRef={viewportRef} />
    </div>
  );
}
