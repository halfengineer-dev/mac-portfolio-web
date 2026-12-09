import {
  AlertTriangle,
  ArrowLeft,
  ExternalLink,
  RotateCw,
  Search,
  ShieldAlert,
  WifiOff,
} from "lucide-react";
import { canTabGoBack } from "../engine/NavigationManager.js";
import { isExternalHttpUrl } from "../engine/URLResolver.js";
import { useSafariStore } from "../store/safariStore.js";

export default function SafariUnavailablePage({ tab }) {
  const goBack = useSafariStore((s) => s.goBack);
  const reloadTab = useSafariStore((s) => s.reloadTab);
  const navigate = useSafariStore((s) => s.navigate);

  const err = tab.error || {};
  const isOffline = err.code === "OFFLINE";
  const isBlocked = err.code === "EMBED_BLOCKED";
  const isInvalid = tab.pageType === "invalid";
  const canOpenExternally =
    Boolean(err.canOpenExternally || isBlocked) && isExternalHttpUrl(tab.url);

  const Icon = isOffline
    ? WifiOff
    : isBlocked || isInvalid
    ? ShieldAlert
    : AlertTriangle;

  return (
    <div className="flex-1 overflow-y-auto os-scroll bg-[var(--surface-primary)] flex items-center justify-center p-6">
      <div className="max-w-lg w-full rounded-[20px] border border-[var(--os-separator)] bg-black/[0.02] dark:bg-white/[0.03] p-6 sm:p-8 text-center space-y-4 shadow-sm">
        <div className="w-14 h-14 mx-auto rounded-[16px] bg-black/6 dark:bg-white/10 flex items-center justify-center">
          <Icon
            className={`w-7 h-7 ${
              isBlocked
                ? "text-amber-500"
                : isInvalid
                ? "text-[#ff3b30]"
                : "opacity-70"
            }`}
          />
        </div>

        <div className="space-y-1.5">
          <h2 className="text-[18px] font-bold">
            {err.title || "Safari Can't Open the Page"}
          </h2>
          <p className="text-[12.5px] opacity-75 leading-relaxed">
            {err.message ||
              "This website cannot be displayed inside an embedded browser view."}
          </p>
          {tab.url && (
            <div className="pt-1 text-[11.5px] font-mono opacity-55 break-all">
              {tab.url}
            </div>
          )}
        </div>

        {isBlocked && (
          <div className="p-3 rounded-[11px] bg-amber-500/10 border border-amber-500/20 text-[11.5px] text-left leading-relaxed opacity-85">
            <strong>Why this happens:</strong> Modern websites like GitHub, Google, and
            LinkedIn send <code>X-Frame-Options</code> or{" "}
            <code>Content-Security-Policy: frame-ancestors</code> security headers to
            protect visitors from clickjacking. Safari respects those headers rather
            than bypassing them.
          </div>
        )}

        {Array.isArray(err.suggestions) && err.suggestions.length > 0 && (
          <div className="text-left space-y-1.5 pt-1">
            <div className="text-[11px] font-semibold uppercase tracking-wider opacity-55">
              Suggestions
            </div>
            <div className="flex flex-wrap gap-1.5">
              {err.suggestions.map((sug) => (
                <button
                  key={sug}
                  type="button"
                  onClick={() => {
                    if (sug.startsWith("portfolio://") || sug.startsWith("https://")) {
                      navigate(sug);
                    }
                  }}
                  className="text-[11.5px] px-2.5 py-1 rounded-[8px] bg-black/6 dark:bg-white/10 hover:bg-[#0a84ff] hover:text-white transition-colors"
                >
                  {sug}
                </button>
              ))}
            </div>
          </div>
        )}

        <div className="flex flex-wrap items-center justify-center gap-2 pt-2">
          {canTabGoBack(tab) && (
            <button
              type="button"
              onClick={() => goBack(tab.id)}
              className="px-3.5 py-2 rounded-[10px] bg-black/8 dark:bg-white/12 hover:bg-black/14 text-[12.5px] font-medium inline-flex items-center gap-1.5"
            >
              <ArrowLeft className="w-3.5 h-3.5" />
              <span>Go Back</span>
            </button>
          )}

          {!isInvalid && !isBlocked && (
            <button
              type="button"
              onClick={() => reloadTab(tab.id)}
              className="px-3.5 py-2 rounded-[10px] bg-black/8 dark:bg-white/12 hover:bg-black/14 text-[12.5px] font-medium inline-flex items-center gap-1.5"
            >
              <RotateCw className="w-3.5 h-3.5" />
              <span>Retry</span>
            </button>
          )}

          {canOpenExternally && (
            <a
              href={tab.url}
              target="_blank"
              rel="noopener noreferrer"
              className="px-4 py-2 rounded-[10px] bg-[#0a84ff] text-white text-[12.5px] font-semibold inline-flex items-center gap-1.5 hover:brightness-110"
            >
              <span>Open Externally</span>
              <ExternalLink className="w-3.5 h-3.5" />
            </a>
          )}

          {tab.url && !tab.url.startsWith("safari://") && (
            <button
              type="button"
              onClick={() => navigate(`safari://search?q=${encodeURIComponent(tab.url)}`)}
              className="px-3.5 py-2 rounded-[10px] bg-black/7 dark:bg-white/10 text-[12px] font-medium inline-flex items-center gap-1.5"
            >
              <Search className="w-3.5 h-3.5" />
              <span>Search Web</span>
            </button>
          )}
        </div>
      </div>
    </div>
  );
}
