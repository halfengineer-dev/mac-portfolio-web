import { ArrowLeft } from "lucide-react";
import { useSwairajPreviewStore } from "../store/swairajPreviewStore";

/**
 * Shared frosted Ek Pehal sub-screen shell mirroring EkPehalScreenShell.tsx:
 * - Soft sky-blue gradient (#E8F1FC -> #F4F8FE -> #EAF2FC)
 * - Top-right flowing tricolor ribbon SVG
 * - Bottom help-bottom.webp monument skyline
 * - Circular frosted back button + optional right action slot
 */
export default function EkPehalScreenShell({
  title,
  subtitle,
  brandHeader = false,
  onBack,
  headerRight = null,
  topBackdrop = null,
  children,
}) {
  const store = useSwairajPreviewStore();
  const isDark = store.scheme === "dark";
  const handleBack = onBack || store.goBack;

  return (
    <div
      style={{
        background: isDark
          ? "linear-gradient(180deg, #0A1128 0%, #0F172A 55%, #111C44 100%)"
          : "linear-gradient(180deg, #E8F1FC 0%, #F4F8FE 52%, #EAF2FC 100%)",
      }}
      className="relative flex-1 min-h-0 flex flex-col overflow-hidden"
    >
      {/* Top-Right Flowing Tricolor Swoosh */}
      {!topBackdrop && (
        <svg
          width="175"
          height="125"
          viewBox="0 0 210 150"
          className="pointer-events-none absolute top-0 right-0 z-0"
          aria-hidden="true"
        >
          <defs>
            <linearGradient id="epShellSaffron" x1="0" y1="0" x2="1" y2="0.4">
              <stop offset="0" stopColor="#FF9933" stopOpacity="0" />
              <stop offset="0.45" stopColor="#FF9933" stopOpacity={isDark ? "0.16" : "0.28"} />
              <stop offset="1" stopColor="#FF9933" stopOpacity={isDark ? "0.22" : "0.36"} />
            </linearGradient>
            <linearGradient id="epShellWhite" x1="0" y1="0" x2="1" y2="0.4">
              <stop offset="0" stopColor="#FFFFFF" stopOpacity="0" />
              <stop offset="0.5" stopColor="#FFFFFF" stopOpacity={isDark ? "0.08" : "0.65"} />
              <stop offset="1" stopColor="#FFFFFF" stopOpacity={isDark ? "0.12" : "0.78"} />
            </linearGradient>
            <linearGradient id="epShellGreen" x1="0" y1="0" x2="1" y2="0.4">
              <stop offset="0" stopColor="#138808" stopOpacity="0" />
              <stop offset="0.45" stopColor="#138808" stopOpacity={isDark ? "0.14" : "0.22"} />
              <stop offset="1" stopColor="#138808" stopOpacity={isDark ? "0.2" : "0.3"} />
            </linearGradient>
          </defs>
          <path d="M 10 0 C 75 34, 140 36, 210 18 L 210 46 C 142 60, 74 52, 2 16 Z" fill="url(#epShellSaffron)" />
          <path d="M 2 16 C 74 52, 142 60, 210 46 L 210 74 C 140 84, 72 74, 0 38 Z" fill="url(#epShellWhite)" />
          <path d="M 0 38 C 72 74, 140 84, 210 74 L 210 98 C 138 106, 70 94, 0 58 Z" fill="url(#epShellGreen)" />
        </svg>
      )}

      {topBackdrop}

      {/* Bottom Monument Skyline & Tricolor Artwork */}
      <img
        src="/images/apps/swairaj/help-bottom.webp"
        alt=""
        className={`pointer-events-none absolute bottom-0 inset-x-0 w-full h-[116px] object-cover z-0 ${
          isDark ? "opacity-15" : "opacity-65"
        }`}
      />

      {/* Header */}
      <header className="relative z-10 flex items-center justify-between px-3.5 pt-2.5 pb-2 gap-2 shrink-0">
        <button
          type="button"
          onClick={handleBack}
          aria-label="Go back"
          className={`w-9 h-9 rounded-full border flex items-center justify-center shrink-0 shadow-xs cursor-pointer transition-opacity hover:opacity-80 ${
            isDark
              ? "bg-white/10 border-white/15 text-white"
              : "bg-white/92 border-slate-300/70 text-[#0B1B48]"
          }`}
        >
          <ArrowLeft className="w-[18px] h-[18px]" />
        </button>

        {brandHeader ? (
          <div className="flex items-center gap-2">
            <img
              src="/images/apps/swairaj/feed-logo.webp"
              alt="Ek Pehal"
              className="w-7 h-7 object-contain"
            />
            <div>
              <div
                className={`text-[15px] font-extrabold leading-tight ${
                  isDark ? "text-white" : "text-[#0B1B48]"
                }`}
              >
                Ek Pehal
              </div>
              <div className="flex items-center gap-1">
                <span className="w-2 h-[1.5px] rounded-full bg-[#FF9933]" />
                <span
                  className={`text-[9px] font-medium ${
                    isDark ? "text-slate-400" : "text-[#64748B]"
                  }`}
                >
                  Voice of Nation
                </span>
                <span className="w-2 h-[1.5px] rounded-full bg-[#138808]" />
              </div>
            </div>
          </div>
        ) : (
          <div className="flex-1 min-w-0">
            <h3
              className={`text-[16.5px] font-extrabold tracking-[-0.02em] truncate ${
                isDark ? "text-white" : "text-[#0B1B48]"
              }`}
            >
              {title}
            </h3>
            {subtitle && (
              <p
                className={`text-[10.5px] font-medium truncate ${
                  isDark ? "text-slate-400" : "text-[#64748B]"
                }`}
              >
                {subtitle}
              </p>
            )}
          </div>
        )}

        <div className="min-w-[36px] flex items-center justify-end">
          {headerRight}
        </div>
      </header>

      {/* Scrollable Body */}
      <div className="relative z-10 flex-1 overflow-y-auto px-3.5 pb-6">
        {children}
      </div>
    </div>
  );
}
