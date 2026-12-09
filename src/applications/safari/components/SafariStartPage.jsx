import { useMemo, useRef, useState } from "react";
import {
  BookOpen,
  Check,
  Clock,
  FileText,
  FolderGit2,
  Search,
  Shield,
  ShieldCheck,
  SlidersHorizontal,
  Sparkles,
} from "lucide-react";
import { useOutsideClick } from "../../../hooks/useOutsideClick.js";
import { useDesktopStore } from "../../../store/desktopStore.js";
import { useCmsStore } from "../../../store/cmsStore";
import { getDynamicPortfolioResources } from "../config/portfolioResources.js";
import { START_PAGE_WALLPAPERS } from "../config/safariConfig.js";
import { useSafariStore } from "../store/safariStore.js";

export default function SafariStartPage({ isPrivate = false }) {
  const resolvedTheme = useDesktopStore((s) => s.resolvedTheme);
  const bookmarks = useSafariStore((s) => s.bookmarks);
  const cmsData = useCmsStore((s) => s.data);
  const liveResources = getDynamicPortfolioResources(cmsData);
  const readingList = useSafariStore((s) => s.readingList);
  const history = useSafariStore((s) => s.history);
  const settings = useSafariStore((s) => s.settings);
  const getFrequentlyVisited = useSafariStore((s) => s.getFrequentlyVisited);
  const navigate = useSafariStore((s) => s.navigate);
  const switchTabGroup = useSafariStore((s) => s.switchTabGroup);
  const updateSettings = useSafariStore((s) => s.updateSettings);

  const [query, setQuery] = useState("");
  const [customizeOpen, setCustomizeOpen] = useState(false);
  const [customUrlInput, setCustomUrlInput] = useState(
    settings.startPage.customWallpaperUrl || ""
  );
  const customizeRef = useRef(null);

  useOutsideClick(customizeRef, () => setCustomizeOpen(false), customizeOpen);

  const sp = settings.startPage;
  const cmsSafariLinks = cmsData?.safariLinks;
  const favorites = useMemo(() => {
    if (Array.isArray(cmsSafariLinks) && cmsSafariLinks.length > 0) {
      const cmsFavs = cmsSafariLinks
        .filter((l) => l.visible !== false && (l.folderId === "favorites" || l.category === "favorite" || l.category === "featured"))
        .map((l) => ({
          id: l.id,
          title: l.title,
          url: l.url,
          favicon: l.favicon || "/images/safari.png",
          folderId: "favorites",
          accent: l.accent || "#007aff",
        }));
      const cmsIds = new Set(cmsFavs.map((f) => f.id));
      const userAdded = bookmarks.filter(
        (b) => b.folderId === "favorites" && !b.id.startsWith("fav-") && !cmsIds.has(b.id)
      );
      return [...cmsFavs, ...userAdded];
    }
    return bookmarks.filter((b) => b.folderId === "favorites");
  }, [bookmarks, cmsSafariLinks]);
  const frequentlyVisited = useMemo(
    () => (isPrivate ? [] : getFrequentlyVisited()),
    // eslint-disable-next-line react-hooks/exhaustive-deps
    [history, isPrivate]
  );

  const activeWallpaper = useMemo(() => {
    if (isPrivate) return null;
    if (sp.wallpaperId === "custom" && sp.customWallpaperUrl) {
      return { type: "image", value: sp.customWallpaperUrl };
    }
    return (
      START_PAGE_WALLPAPERS.find((w) => w.id === sp.wallpaperId) ||
      START_PAGE_WALLPAPERS[0]
    );
  }, [isPrivate, sp.wallpaperId, sp.customWallpaperUrl]);

  const isDark =
    settings.appearance === "dark" ||
    (settings.appearance === "system" && resolvedTheme === "dark");

  const backgroundStyle = useMemo(() => {
    if (isPrivate) {
      return {
        background:
          "radial-gradient(circle at 20% 20%, rgba(139,92,246,0.22), transparent 50%), linear-gradient(160deg, #161422 0%, #100f18 100%)",
      };
    }
    if (!activeWallpaper) return {};
    if (activeWallpaper.type === "image") {
      return {
        backgroundImage: `linear-gradient(180deg, rgba(12,16,28,0.28) 0%, rgba(12,16,28,0.52) 100%), url('${activeWallpaper.value}')`,
        backgroundSize: "cover",
        backgroundPosition: "center",
      };
    }
    return {
      background:
        isDark && activeWallpaper.darkValue
          ? activeWallpaper.darkValue
          : activeWallpaper.value,
    };
  }, [isPrivate, activeWallpaper, isDark]);

  const hasPhotoBg = !isPrivate && activeWallpaper?.type === "image";

  const handleSearchSubmit = (e) => {
    e.preventDefault();
    if (!query.trim()) return;
    navigate(query.trim());
  };

  return (
    <div
      style={backgroundStyle}
      className={`relative flex-1 overflow-y-auto os-scroll px-4 sm:px-8 py-6 sm:py-10 ${
        hasPhotoBg || isPrivate ? "text-white" : ""
      }`}
    >
      <div className="max-w-4xl mx-auto space-y-8 pb-12">
        {/* Private Browsing Notice Banner */}
        {isPrivate && (
          <div className="max-w-2xl mx-auto rounded-[16px] bg-white/10 backdrop-blur-xl border border-purple-300/25 p-4 flex items-start gap-3">
            <Shield className="w-5 h-5 text-purple-300 shrink-0 mt-0.5" />
            <div className="text-[12.5px] leading-relaxed">
              <div className="font-semibold text-purple-200">
                Private Browsing Enabled (Simulated Session)
              </div>
              <p className="text-white/75 mt-0.5">
                Safari won&apos;t save pages you visit in this tab group to History or
                persistent session storage. Temporary tabs and search state clear when
                you end the Private session.
              </p>
            </div>
          </div>
        )}

        {/* Hero Greeting & Centered Search Field */}
        <div className="text-center space-y-4 pt-2">
          <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-white/15 backdrop-blur-md border border-white/20 text-[11.5px] font-medium">
            <Sparkles className="w-3.5 h-3.5 text-amber-300" />
            <span>Sourav Dubey · Tahoe Safari</span>
          </div>

          <form onSubmit={handleSearchSubmit} className="max-w-xl mx-auto">
            <div
              className={`flex items-center gap-2.5 px-4 h-12 rounded-[15px] backdrop-blur-xl border transition-all focus-within:ring-2 focus-within:ring-[#0a84ff] ${
                hasPhotoBg || isPrivate
                  ? "bg-white/18 border-white/30 text-white placeholder:text-white/70 shadow-xl"
                  : "bg-white/85 dark:bg-white/10 border-black/10 dark:border-white/15 shadow-lg"
              }`}
            >
              <Search className="w-4 h-4 opacity-70 shrink-0" />
              <input
                type="text"
                value={query}
                onChange={(e) => setQuery(e.target.value)}
                placeholder="Search the web or enter URL (e.g. github.com, resume, jikeleza)"
                aria-label="Safari Start Page search"
                className="flex-1 min-w-0 bg-transparent text-[14px] outline-none placeholder:opacity-70"
              />
              {query.trim() && (
                <button
                  type="submit"
                  className="px-3 py-1 rounded-[9px] bg-[#0a84ff] text-white text-[12px] font-semibold shrink-0 hover:brightness-110"
                >
                  Go
                </button>
              )}
            </div>
          </form>
        </div>

        {/* Favorites Grid */}
        {sp.showFavorites && (
          <section aria-label="Favorites" className="space-y-3">
            <h3 className="text-[13px] font-bold tracking-tight opacity-90">
              Favorites
            </h3>
            <div className="grid grid-cols-3 sm:grid-cols-6 gap-3">
              {favorites.map((fav) => (
                <button
                  key={fav.id}
                  type="button"
                  onClick={() => navigate(fav.url)}
                  className="group flex flex-col items-center gap-2 p-2 rounded-[14px] hover:bg-white/15 transition-colors"
                >
                  <div
                    className={`w-13 h-13 sm:w-14 sm:h-14 rounded-[15px] flex items-center justify-center shadow-lg border transition-transform group-hover:scale-105 ${
                      hasPhotoBg || isPrivate
                        ? "bg-white/22 backdrop-blur-xl border-white/30"
                        : "bg-white/90 dark:bg-white/12 border-black/8 dark:border-white/15"
                    }`}
                  >
                    <img
                      src={fav.favicon || "/images/safari.png"}
                      alt=""
                      onError={(e) => {
                        e.currentTarget.src = "/images/safari.png";
                      }}
                      className="w-7 h-7 object-contain"
                    />
                  </div>
                  <span className="text-[11.5px] font-medium truncate max-w-full">
                    {fav.title}
                  </span>
                </button>
              ))}
            </div>
          </section>
        )}

        {/* Featured Portfolio Quick Launch & Tab Groups */}
        <section aria-label="Portfolio Showcase" className="space-y-3">
          <div className="flex items-center justify-between">
            <h3 className="text-[13px] font-bold tracking-tight opacity-90">
              Explore Sourav&apos;s Portfolio
            </h3>
            <button
              type="button"
              onClick={() => navigate("portfolio://projects")}
              className="text-[11.5px] font-medium text-[#38bdf8] hover:underline"
            >
              View All Projects →
            </button>
          </div>
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
            <button
              type="button"
              onClick={() => navigate("portfolio://resume")}
              className={`p-3.5 rounded-[15px] text-left backdrop-blur-xl border transition-all hover:scale-[1.01] ${
                hasPhotoBg || isPrivate
                  ? "bg-white/15 border-white/25 hover:bg-white/22"
                  : "bg-white/80 dark:bg-white/8 border-black/8 dark:border-white/12 hover:bg-white/95 dark:hover:bg-white/12"
              }`}
            >
              <div className="flex items-center gap-2 font-semibold text-[13px]">
                <FileText className="w-4 h-4 text-[#ff453a]" />
                <span>Interactive Resume PDF</span>
              </div>
              <p className="text-[11.5px] opacity-75 mt-1">
                Read, zoom, print, or download Sourav&apos;s CV directly inside Safari.
              </p>
            </button>

            <button
              type="button"
              onClick={() => switchTabGroup("mobile-apps")}
              className={`p-3.5 rounded-[15px] text-left backdrop-blur-xl border transition-all hover:scale-[1.01] ${
                hasPhotoBg || isPrivate
                  ? "bg-white/15 border-white/25 hover:bg-white/22"
                  : "bg-white/80 dark:bg-white/8 border-black/8 dark:border-white/12 hover:bg-white/95 dark:hover:bg-white/12"
              }`}
            >
              <div className="flex items-center gap-2 font-semibold text-[13px]">
                <FolderGit2 className="w-4 h-4 text-[#0a84ff]" />
                <span>Open Project Tab Groups</span>
              </div>
              <p className="text-[11.5px] opacity-75 mt-1">
                Launch Mobile Apps (Jikeleza, Faceonn), Full Stack, or Blockchain groups.
              </p>
            </button>

            <button
              type="button"
              onClick={() => navigate("portfolio://articles")}
              className={`p-3.5 rounded-[15px] text-left backdrop-blur-xl border transition-all hover:scale-[1.01] ${
                hasPhotoBg || isPrivate
                  ? "bg-white/15 border-white/25 hover:bg-white/22"
                  : "bg-white/80 dark:bg-white/8 border-black/8 dark:border-white/12 hover:bg-white/95 dark:hover:bg-white/12"
              }`}
            >
              <div className="flex items-center gap-2 font-semibold text-[13px]">
                <BookOpen className="w-4 h-4 text-[#30d158]" />
                <span>Engineering Notes</span>
              </div>
              <p className="text-[11.5px] opacity-75 mt-1">
                {liveResources.articles.length} technical case studies on React Native &
                Web3.
              </p>
            </button>
          </div>
        </section>

        {/* Frequently Visited */}
        {sp.showFrequentlyVisited && frequentlyVisited.length > 0 && (
          <section aria-label="Frequently Visited" className="space-y-3">
            <h3 className="text-[13px] font-bold tracking-tight opacity-90 flex items-center gap-1.5">
              <Clock className="w-3.5 h-3.5 opacity-80" />
              <span>Frequently Visited</span>
            </h3>
            <div className="grid grid-cols-1 sm:grid-cols-3 gap-2.5">
              {frequentlyVisited.map((site) => (
                <button
                  key={site.url}
                  type="button"
                  onClick={() => navigate(site.url)}
                  className={`flex items-center gap-2.5 p-2.5 rounded-[12px] text-left backdrop-blur-xl border transition-colors ${
                    hasPhotoBg || isPrivate
                      ? "bg-white/14 border-white/20 hover:bg-white/22"
                      : "bg-white/75 dark:bg-white/8 border-black/8 dark:border-white/12 hover:bg-white"
                  }`}
                >
                  <img
                    src={site.favicon || "/images/safari.png"}
                    alt=""
                    onError={(e) => {
                      e.currentTarget.src = "/images/safari.png";
                    }}
                    className="w-6 h-6 rounded-[6px] object-contain shrink-0"
                  />
                  <div className="min-w-0">
                    <div className="text-[12px] font-semibold truncate">{site.title}</div>
                    <div className="text-[10.5px] opacity-65 truncate">{site.url}</div>
                  </div>
                </button>
              ))}
            </div>
          </section>
        )}

        {/* Reading List Preview */}
        {sp.showReadingList && readingList.length > 0 && (
          <section aria-label="Reading List" className="space-y-3">
            <h3 className="text-[13px] font-bold tracking-tight opacity-90">
              Reading List
            </h3>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
              {readingList.slice(0, 4).map((item) => (
                <button
                  key={item.id}
                  type="button"
                  onClick={() => navigate(item.url)}
                  className={`flex items-center gap-3 p-3 rounded-[13px] text-left backdrop-blur-xl border transition-colors ${
                    hasPhotoBg || isPrivate
                      ? "bg-white/14 border-white/20 hover:bg-white/22"
                      : "bg-white/75 dark:bg-white/8 border-black/8 dark:border-white/12 hover:bg-white"
                  }`}
                >
                  <img
                    src={item.favicon || "/images/safari.png"}
                    alt=""
                    className="w-7 h-7 rounded-[7px] object-contain shrink-0"
                  />
                  <div className="min-w-0 flex-1">
                    <div className="text-[12px] font-semibold truncate">{item.title}</div>
                    <div className="text-[10.5px] opacity-65 truncate">{item.url}</div>
                  </div>
                </button>
              ))}
            </div>
          </section>
        )}

        {/* Privacy Report */}
        {sp.showPrivacyReport && (
          <section aria-label="Privacy Report">
            <div
              className={`rounded-[15px] p-3.5 backdrop-blur-xl border flex flex-col sm:flex-row sm:items-center justify-between gap-3 ${
                hasPhotoBg || isPrivate
                  ? "bg-white/14 border-white/22"
                  : "bg-white/75 dark:bg-white/8 border-black/8 dark:border-white/12"
              }`}
            >
              <div className="flex items-center gap-3">
                <div className="w-9 h-9 rounded-[10px] bg-emerald-500/20 text-emerald-400 flex items-center justify-center shrink-0">
                  <ShieldCheck className="w-5 h-5" />
                </div>
                <div>
                  <div className="text-[12.5px] font-semibold">Privacy Report</div>
                  <div className="text-[11px] opacity-75">
                    Strict URL validation active · Search credentials kept server-side ·
                    Private Tab Group isolates session history
                  </div>
                </div>
              </div>
              {!isPrivate && (
                <button
                  type="button"
                  onClick={() => switchTabGroup("private")}
                  className="px-3 py-1.5 rounded-[9px] bg-purple-500/20 hover:bg-purple-500/30 border border-purple-300/30 text-[11.5px] font-medium shrink-0"
                >
                  Open Private Tab
                </button>
              )}
            </div>
          </section>
        )}

        {/* Start Page Customization Trigger */}
        <div className="flex justify-end relative" ref={customizeRef}>
          <button
            type="button"
            onClick={() => setCustomizeOpen((v) => !v)}
            className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-[10px] text-[12px] font-medium backdrop-blur-xl border ${
              hasPhotoBg || isPrivate
                ? "bg-white/18 border-white/25 hover:bg-white/25"
                : "bg-white/80 dark:bg-white/10 border-black/10 dark:border-white/15 hover:bg-white"
            }`}
          >
            <SlidersHorizontal className="w-3.5 h-3.5" />
            <span>Customize Start Page</span>
          </button>

          {customizeOpen && (
            <div className="tahoe-glass-elevated text-[var(--text-primary)] absolute bottom-11 right-0 z-40 w-72 rounded-[15px] p-3.5 shadow-2xl space-y-3 text-[12px]">
              <div className="font-semibold">Start Page Sections</div>
              <div className="space-y-1.5">
                {[
                  { key: "showFavorites", label: "Favorites" },
                  { key: "showFrequentlyVisited", label: "Frequently Visited" },
                  { key: "showReadingList", label: "Reading List" },
                  { key: "showPrivacyReport", label: "Privacy Report" },
                ].map((opt) => (
                  <label
                    key={opt.key}
                    className="flex items-center justify-between cursor-pointer py-1 px-1.5 rounded-[7px] hover:bg-black/5 dark:hover:bg-white/8"
                  >
                    <span>{opt.label}</span>
                    <input
                      type="checkbox"
                      checked={Boolean(sp[opt.key])}
                      onChange={(e) =>
                        updateSettings({
                          startPage: { [opt.key]: e.target.checked },
                        })
                      }
                      className="accent-[#0a84ff]"
                    />
                  </label>
                ))}
              </div>

              <div className="pt-2 border-t border-[var(--os-separator)] space-y-2">
                <div className="font-semibold">Background</div>
                <div className="grid grid-cols-2 gap-1.5">
                  {START_PAGE_WALLPAPERS.map((wp) => {
                    const selected = sp.wallpaperId === wp.id;
                    return (
                      <button
                        key={wp.id}
                        type="button"
                        onClick={() =>
                          updateSettings({ startPage: { wallpaperId: wp.id } })
                        }
                        className={`flex items-center justify-between px-2 py-1.5 rounded-[8px] border text-[11px] font-medium ${
                          selected
                            ? "border-[#0a84ff] bg-[#0a84ff]/12 text-[#0a84ff]"
                            : "border-[var(--os-separator)] hover:bg-black/5 dark:hover:bg-white/8"
                        }`}
                      >
                        <span className="truncate">{wp.label}</span>
                        {selected && <Check className="w-3 h-3 shrink-0" />}
                      </button>
                    );
                  })}
                </div>

                <form
                  onSubmit={(e) => {
                    e.preventDefault();
                    const trimmed = customUrlInput.trim();
                    if (
                      trimmed.startsWith("https://") ||
                      trimmed.startsWith("/")
                    ) {
                      updateSettings({
                        startPage: {
                          wallpaperId: "custom",
                          customWallpaperUrl: trimmed,
                        },
                      });
                    }
                  }}
                  className="flex gap-1 pt-1"
                >
                  <input
                    type="url"
                    value={customUrlInput}
                    onChange={(e) => setCustomUrlInput(e.target.value)}
                    placeholder="Custom https:// image URL"
                    className="flex-1 min-w-0 px-2 py-1 rounded-[7px] bg-black/5 dark:bg-white/10 text-[11px] outline-none"
                  />
                  <button
                    type="submit"
                    className="px-2 py-1 rounded-[7px] bg-[#0a84ff] text-white text-[11px] font-medium"
                  >
                    Use
                  </button>
                </form>
              </div>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
