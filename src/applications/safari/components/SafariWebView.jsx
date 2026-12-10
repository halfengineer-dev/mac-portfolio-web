import { useEffect, useRef, useState } from "react";
import { Check, Copy, ExternalLink, Globe, KeyRound, Loader2, X } from "lucide-react";
import { useDesktopStore } from "../../../store/desktopStore.js";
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
  const [demoBarDismissedKey, setDemoBarDismissedKey] = useState(null);
  const [copiedField, setCopiedField] = useState(null);
  const showToast = useDesktopStore((s) => s.showToast);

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

  const isFaceonnSite =
    tab.pageType === "external" && /(?:^|\.)faceonn\.com$/i.test(externalDomain || "");
  const showFaceonnDemoBar = isFaceonnSite && demoBarDismissedKey !== tabKey;

  const copyCredential = (field, value) => {
    navigator.clipboard?.writeText(value).catch(() => {});
    setCopiedField(field);
    showToast?.(`Copied Faceonn ${field}`, value);
    setTimeout(() => {
      setCopiedField((prev) => (prev === field ? null : prev));
    }, 1800);
  };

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
            {/* Faceonn Working Demo Credentials Banner */}
            {showFaceonnDemoBar && (
              <div className="px-3 py-2 bg-gradient-to-r from-[#eef2ff] via-[#f5f3ff] to-[#ecfeff] dark:from-[#1b1834] dark:via-[#1e1b3a] dark:to-[#13293d] border-b border-indigo-200/80 dark:border-indigo-500/30 text-[var(--text-primary)] text-[11.5px] flex flex-wrap items-center justify-between gap-2 shrink-0">
                <div className="flex flex-wrap items-center gap-2 min-w-0">
                  <span className="inline-flex items-center gap-1.5 font-semibold text-indigo-700 dark:text-indigo-200">
                    <img
                      src="/images/apps/faceonn/app-icon.png"
                      alt=""
                      className="w-4 h-4 rounded-[4px] object-cover shrink-0"
                    />
                    <KeyRound className="w-3.5 h-3.5 shrink-0" />
                    <span>Demo Account</span>
                  </span>

                  <div className="inline-flex items-center gap-1 px-2 py-0.5 rounded-[7px] bg-white/85 dark:bg-black/30 border border-black/10 dark:border-white/15">
                    <span className="opacity-65">Email:</span>
                    <code className="font-mono font-semibold select-all">demo@gmail.com</code>
                    <button
                      type="button"
                      onClick={() => copyCredential("Email", "demo@gmail.com")}
                      className="ml-0.5 p-0.5 rounded hover:bg-black/8 dark:hover:bg-white/12 text-[#007aff]"
                      title="Copy demo email"
                    >
                      {copiedField === "Email" ? (
                        <Check className="w-3 h-3 text-emerald-500" />
                      ) : (
                        <Copy className="w-3 h-3" />
                      )}
                    </button>
                  </div>

                  <div className="inline-flex items-center gap-1 px-2 py-0.5 rounded-[7px] bg-white/85 dark:bg-black/30 border border-black/10 dark:border-white/15">
                    <span className="opacity-65">Password:</span>
                    <code className="font-mono font-semibold select-all">demo@123</code>
                    <button
                      type="button"
                      onClick={() => copyCredential("Password", "demo@123")}
                      className="ml-0.5 p-0.5 rounded hover:bg-black/8 dark:hover:bg-white/12 text-[#007aff]"
                      title="Copy demo password"
                    >
                      {copiedField === "Password" ? (
                        <Check className="w-3 h-3 text-emerald-500" />
                      ) : (
                        <Copy className="w-3 h-3" />
                      )}
                    </button>
                  </div>
                </div>

                <div className="flex items-center gap-2 shrink-0">
                  <span
                    className="hidden lg:inline text-[10.5px] opacity-70"
                    title="Cross-site iframe previews may block session cookies in some browsers"
                  >
                    If login loops, open directly:
                  </span>
                  <a
                    href={tab.url}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="px-2 py-0.5 rounded-[6px] bg-[#007aff] text-white font-semibold hover:brightness-110 inline-flex items-center gap-1"
                  >
                    <span>Open Full App</span>
                    <ExternalLink className="w-3 h-3" />
                  </a>
                  <button
                    type="button"
                    onClick={() => setDemoBarDismissedKey(tabKey)}
                    aria-label="Hide demo credentials banner"
                    className="p-0.5 rounded hover:bg-black/10 dark:hover:bg-white/15 opacity-70 hover:opacity-100"
                  >
                    <X className="w-3.5 h-3.5" />
                  </button>
                </div>
              </div>
            )}

            {isFaceonnSite && !showFaceonnDemoBar && (
              <button
                type="button"
                onClick={() => setDemoBarDismissedKey(null)}
                className="absolute bottom-3 right-3 z-20 px-2.5 py-1.5 rounded-full bg-indigo-600 text-white text-[11px] font-semibold shadow-lg flex items-center gap-1.5 hover:brightness-110"
              >
                <KeyRound className="w-3 h-3" />
                <span>Demo Credentials</span>
              </button>
            )}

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
              sandbox="allow-scripts allow-same-origin allow-forms allow-popups allow-popups-to-escape-sandbox allow-modals"
              allow="camera; microphone; display-capture; clipboard-write; fullscreen"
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
