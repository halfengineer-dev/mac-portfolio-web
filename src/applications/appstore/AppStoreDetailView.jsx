import { useState } from "react";
import {
  ArrowUpRight,
  Check,
  CheckCircle2,
  ChevronLeft,
  Copy,
  FolderOpen,
  Globe,
  KeyRound,
  Maximize2,
  Star,
  X,
} from "lucide-react";
import { useDesktopStore } from "../../store/desktopStore";

export default function AppStoreDetailView({
  item,
  onBack,
  onLaunch,
  onOpenInSafariCaseStudy,
  onOpenInFinder,
}) {
  const showToast = useDesktopStore((s) => s.showToast);
  const screenshots = item.screenshots?.length ? item.screenshots : [item.coverImage];
  const [activeShotIdx, setActiveShotIdx] = useState(0);
  const [lightboxOpen, setLightboxOpen] = useState(false);
  const [copiedField, setCopiedField] = useState(null);

  const activeShot = screenshots[activeShotIdx] || item.coverImage;

  const copyText = (field, value) => {
    navigator.clipboard?.writeText(value).catch(() => {});
    setCopiedField(field);
    showToast(`Copied ${item.name} ${field}`, value);
    setTimeout(() => {
      setCopiedField((prev) => (prev === field ? null : prev));
    }, 1800);
  };

  return (
    <div className="relative flex-1 flex flex-col min-h-0 overflow-hidden">
      {/* Sticky Sub-Header */}
      <div className="px-5 sm:px-7 py-2.5 border-b border-[var(--os-separator)] flex items-center justify-between gap-3 shrink-0 bg-[var(--surface-primary)]/85 backdrop-blur-md">
        <button
          type="button"
          onClick={onBack}
          className="inline-flex items-center gap-1 px-2.5 py-1 -ml-2 rounded-[8px] hover:bg-black/6 dark:hover:bg-white/10 text-[12.5px] font-medium text-[#0a84ff]"
        >
          <ChevronLeft className="w-4 h-4" />
          <span>Back</span>
        </button>

        <div className="text-[12.5px] font-semibold truncate opacity-80">{item.name}</div>

        <button
          type="button"
          onClick={() => onLaunch(item)}
          className="px-4 py-1 rounded-full bg-[#0a84ff] text-white text-[11.5px] font-bold hover:brightness-110 transition-all shrink-0"
        >
          {item.launchLabel || "OPEN"}
        </button>
      </div>

      {/* Scrollable Product Page */}
      <div className="flex-1 overflow-y-auto os-scroll px-5 sm:px-7 py-6 space-y-6">
        <div className="max-w-4xl mx-auto space-y-6">
          {/* App Header */}
          <div className="flex flex-col sm:flex-row sm:items-center gap-5">
            <img
              src={item.icon}
              alt={item.name}
              draggable={false}
              className={`w-22 h-22 sm:w-24 sm:h-24 rounded-[22px] shrink-0 shadow-lg ${
                item.roundedSquircle
                  ? "object-cover ring-1 ring-black/10 dark:ring-white/15"
                  : "object-contain bg-black/[0.03] dark:bg-white/[0.05] p-2"
              }`}
            />

            <div className="flex-1 min-w-0 space-y-2">
              <div className="flex flex-wrap items-center gap-2">
                <span className="px-2 py-0.5 rounded-full bg-[#0a84ff]/14 text-[#0a84ff] text-[10.5px] font-bold uppercase tracking-wider">
                  {item.category}
                </span>
                <span className="px-2 py-0.5 rounded-full bg-emerald-500/15 text-emerald-600 dark:text-emerald-400 text-[10.5px] font-semibold">
                  {item.status}
                </span>
              </div>

              <h1 className="text-[24px] sm:text-[26px] font-bold tracking-tight leading-tight">
                {item.name}
              </h1>
              <p className="text-[13px] opacity-75">{item.subtitle}</p>

              <div className="flex flex-wrap items-center gap-2 pt-1">
                <button
                  type="button"
                  onClick={() => onLaunch(item)}
                  className="px-5 py-1.5 rounded-full bg-[#0a84ff] text-white text-[12.5px] font-bold hover:brightness-110 transition-all inline-flex items-center gap-1.5 shadow-sm"
                >
                  <span>{item.launchLabel || "OPEN"}</span>
                  <ArrowUpRight className="w-3.5 h-3.5" />
                </button>

                {item.internalUrl && (
                  <button
                    type="button"
                    onClick={() => onOpenInSafariCaseStudy(item)}
                    className="px-3.5 py-1.5 rounded-full bg-black/[0.06] dark:bg-white/[0.1] hover:bg-black/10 dark:hover:bg-white/15 text-[12px] font-semibold inline-flex items-center gap-1.5 transition-colors"
                  >
                    <Globe className="w-3.5 h-3.5" />
                    <span>Case Study</span>
                  </button>
                )}

                {item.finderFolderKey && (
                  <button
                    type="button"
                    onClick={() => onOpenInFinder(item)}
                    className="px-3.5 py-1.5 rounded-full bg-black/[0.06] dark:bg-white/[0.1] hover:bg-black/10 dark:hover:bg-white/15 text-[12px] font-semibold inline-flex items-center gap-1.5 transition-colors"
                  >
                    <FolderOpen className="w-3.5 h-3.5" />
                    <span>Finder</span>
                  </button>
                )}

                {item.repoUrl && (
                  <a
                    href={item.repoUrl}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="px-3.5 py-1.5 rounded-full bg-black/[0.06] dark:bg-white/[0.1] hover:bg-black/10 dark:hover:bg-white/15 text-[12px] font-semibold inline-flex items-center gap-1 transition-colors"
                  >
                    <span>GitHub</span>
                    <ArrowUpRight className="w-3.5 h-3.5" />
                  </a>
                )}
              </div>
            </div>
          </div>

          {/* macOS App Store 4-Column Metadata Strip */}
          <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 py-3.5 border-y border-[var(--os-separator)] text-center">
            <div className="space-y-0.5 sm:border-r border-[var(--os-separator)]">
              <div className="text-[10px] font-semibold uppercase tracking-wider opacity-50">
                Rating
              </div>
              <div className="text-[16px] font-bold inline-flex items-center justify-center gap-1">
                <span>{item.rating}</span>
                <Star className="w-3.5 h-3.5 fill-amber-400 text-amber-400" />
              </div>
              <div className="text-[10.5px] opacity-55">Portfolio Pick</div>
            </div>

            <div className="space-y-0.5 sm:border-r border-[var(--os-separator)]">
              <div className="text-[10px] font-semibold uppercase tracking-wider opacity-50">
                Platform
              </div>
              <div className="text-[14px] font-bold truncate px-2">{item.platform}</div>
              <div className="text-[10.5px] opacity-55">Runtime</div>
            </div>

            <div className="space-y-0.5 sm:border-r border-[var(--os-separator)]">
              <div className="text-[10px] font-semibold uppercase tracking-wider opacity-50">
                Version
              </div>
              <div className="text-[15px] font-bold">v{item.version}</div>
              <div className="text-[10.5px] opacity-55">{item.status}</div>
            </div>

            <div className="space-y-0.5">
              <div className="text-[10px] font-semibold uppercase tracking-wider opacity-50">
                Developer
              </div>
              <div className="text-[14px] font-bold truncate px-2">Sourav Dubey</div>
              <div className="text-[10.5px] opacity-55">Full Stack</div>
            </div>
          </div>

          {/* Demo Credentials Callout (e.g. Faceonn) */}
          {item.demoCredentials && (
            <div className="p-4 rounded-[16px] border border-indigo-200/80 dark:border-indigo-500/30 bg-indigo-50/75 dark:bg-indigo-950/35 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
              <div className="space-y-1">
                <div className="inline-flex items-center gap-1.5 text-[12.5px] font-bold text-indigo-700 dark:text-indigo-200">
                  <KeyRound className="w-4 h-4" />
                  <span>Working Demo Account ({item.liveUrl?.replace(/^https?:\/\//, "")})</span>
                </div>
                <div className="flex flex-wrap items-center gap-2 text-[12px]">
                  <span className="px-2 py-0.5 rounded-[7px] bg-white/85 dark:bg-black/30 border border-black/10 dark:border-white/15">
                    Email: <code className="font-mono font-semibold">{item.demoCredentials.email}</code>
                  </span>
                  <span className="px-2 py-0.5 rounded-[7px] bg-white/85 dark:bg-black/30 border border-black/10 dark:border-white/15">
                    Password: <code className="font-mono font-semibold">{item.demoCredentials.password}</code>
                  </span>
                </div>
              </div>

              <div className="flex flex-wrap items-center gap-2 shrink-0">
                <button
                  type="button"
                  onClick={() => copyText("Email", item.demoCredentials.email)}
                  className="px-3 py-1.5 rounded-[9px] bg-white/90 dark:bg-white/10 border border-black/10 dark:border-white/15 text-[11.5px] font-medium inline-flex items-center gap-1"
                >
                  {copiedField === "Email" ? (
                    <Check className="w-3 h-3 text-emerald-500" />
                  ) : (
                    <Copy className="w-3 h-3" />
                  )}
                  <span>Copy Email</span>
                </button>
                <button
                  type="button"
                  onClick={() => copyText("Password", item.demoCredentials.password)}
                  className="px-3 py-1.5 rounded-[9px] bg-white/90 dark:bg-white/10 border border-black/10 dark:border-white/15 text-[11.5px] font-medium inline-flex items-center gap-1"
                >
                  {copiedField === "Password" ? (
                    <Check className="w-3 h-3 text-emerald-500" />
                  ) : (
                    <Copy className="w-3 h-3" />
                  )}
                  <span>Copy Password</span>
                </button>
              </div>
            </div>
          )}

          {/* Cover Photo & Screenshots Showcase */}
          <section className="space-y-3">
            <div className="flex items-center justify-between">
              <h2 className="text-[16px] font-bold tracking-tight">Preview &amp; Cover Photo</h2>
              <button
                type="button"
                onClick={() => setLightboxOpen(true)}
                className="text-[11.5px] font-medium text-[#0a84ff] hover:underline inline-flex items-center gap-1"
              >
                <Maximize2 className="w-3 h-3" />
                <span>Expand</span>
              </button>
            </div>

            <div
              role="button"
              tabIndex={0}
              onClick={() => setLightboxOpen(true)}
              onKeyDown={(e) => {
                if (e.key === "Enter" || e.key === " ") {
                  e.preventDefault();
                  setLightboxOpen(true);
                }
              }}
              className="group relative rounded-[18px] overflow-hidden border border-[var(--os-separator)] bg-slate-950 shadow-md cursor-zoom-in"
            >
              <img
                src={activeShot}
                alt={`${item.name} preview`}
                className="w-full max-h-[340px] object-cover transition-transform duration-300 group-hover:scale-[1.01]"
              />
              <div className="absolute bottom-3 right-3 px-2.5 py-1 rounded-full bg-black/60 backdrop-blur-md text-white text-[11px] font-medium opacity-0 group-hover:opacity-100 transition-opacity inline-flex items-center gap-1">
                <Maximize2 className="w-3 h-3" />
                <span>Click to inspect</span>
              </div>
            </div>

            {screenshots.length > 1 && (
              <div className="flex items-center gap-2.5 overflow-x-auto pb-1 os-scroll">
                {screenshots.map((shot, idx) => (
                  <button
                    key={shot}
                    type="button"
                    onClick={() => setActiveShotIdx(idx)}
                    className={`relative w-28 h-16 rounded-[10px] overflow-hidden border-2 shrink-0 transition-all ${
                      idx === activeShotIdx
                        ? "border-[#0a84ff] ring-2 ring-[#0a84ff]/25"
                        : "border-transparent opacity-70 hover:opacity-100"
                    }`}
                  >
                    <img src={shot} alt="" className="w-full h-full object-cover" />
                  </button>
                ))}
              </div>
            )}
          </section>

          {/* Description & Key Highlights */}
          <section className="grid grid-cols-1 md:grid-cols-[1.25fr_1fr] gap-5">
            <div className="space-y-4">
              <div className="space-y-1.5">
                <h2 className="text-[16px] font-bold tracking-tight">About {item.name}</h2>
                <p className="text-[13px] opacity-85 leading-relaxed">
                  {item.description || item.summary || item.subtitle}
                </p>
              </div>

              {item.highlights?.length > 0 && (
                <div className="space-y-2">
                  <h3 className="text-[13.5px] font-bold">Key Highlights</h3>
                  <ul className="space-y-2">
                    {item.highlights.map((h, i) => (
                      <li key={i} className="flex items-start gap-2 text-[12.5px] opacity-85">
                        <CheckCircle2 className="w-4 h-4 text-[#34c759] shrink-0 mt-0.5" />
                        <span>{h}</span>
                      </li>
                    ))}
                  </ul>
                </div>
              )}
            </div>

            {/* Tech Stack & Architecture Box */}
            <div className="space-y-3">
              {item.techStack?.length > 0 && (
                <div className="p-4 rounded-[15px] border border-[var(--os-separator)] bg-black/[0.025] dark:bg-white/[0.035] space-y-2.5">
                  <h3 className="text-[13px] font-bold">Tech Stack</h3>
                  <div className="flex flex-wrap gap-1.5">
                    {item.techStack.map((tech) => (
                      <span
                        key={tech}
                        className="px-2.5 py-1 rounded-[8px] bg-black/[0.06] dark:bg-white/[0.1] text-[11.5px] font-medium"
                      >
                        {tech}
                      </span>
                    ))}
                  </div>
                </div>
              )}

              {(item.architectureSummary || item.challenges || item.contribution) && (
                <div className="p-4 rounded-[15px] border border-[var(--os-separator)] bg-black/[0.025] dark:bg-white/[0.035] space-y-2.5 text-[12px]">
                  <h3 className="text-[13px] font-bold">Engineering Notes</h3>
                  {item.architectureSummary && (
                    <div>
                      <span className="font-semibold opacity-70">Architecture: </span>
                      <span className="opacity-85">{item.architectureSummary}</span>
                    </div>
                  )}
                  {item.challenges && (
                    <div>
                      <span className="font-semibold opacity-70">Challenges: </span>
                      <span className="opacity-85">{item.challenges}</span>
                    </div>
                  )}
                  {item.contribution && (
                    <div>
                      <span className="font-semibold opacity-70">Role: </span>
                      <span className="opacity-85">{item.contribution}</span>
                    </div>
                  )}
                </div>
              )}
            </div>
          </section>
        </div>
      </div>

      {/* Full Cover Photo Lightbox */}
      {lightboxOpen && (
        <div
          role="dialog"
          aria-label={`${item.name} preview`}
          onClick={() => setLightboxOpen(false)}
          className="absolute inset-0 z-50 bg-black/80 backdrop-blur-md flex items-center justify-center p-4"
        >
          <button
            type="button"
            onClick={() => setLightboxOpen(false)}
            aria-label="Close preview"
            className="absolute top-3 right-3 p-2 rounded-full bg-white/15 hover:bg-white/25 text-white"
          >
            <X className="w-4 h-4" />
          </button>
          <img
            src={activeShot}
            alt={item.name}
            onClick={(e) => e.stopPropagation()}
            className="max-w-full max-h-full rounded-[14px] object-contain shadow-2xl"
          />
        </div>
      )}
    </div>
  );
}
