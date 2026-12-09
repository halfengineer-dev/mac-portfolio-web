import { useEffect, useState } from "react";
import { Check, Clock, Moon, RefreshCw, Sparkles, Sun } from "lucide-react";
import { useDesktopStore } from "../../../store/desktopStore";
import { useCmsStore } from "../../../store/cmsStore";
import { WALLPAPER_BG_COLORS } from "../config/settingsConfig";
import { resolveDynamicWallpaperState } from "../../../utils/dynamicWallpaper";
import {
  SettingsGroup,
  SettingsHeroCard,
  SettingsRow,
  SettingsSelectRow,
} from "../components/SettingsPrimitives";

const MODE_OPTIONS = [
  { id: "dynamic", label: "Dynamic", icon: Clock },
  { id: "automatic", label: "Automatic", icon: Sparkles },
  { id: "light", label: "Light", icon: Sun },
  { id: "dark", label: "Dark", icon: Moon },
];

function WallpaperPreviewBox({
  wallpaper,
  resolvedTheme,
  fit,
  bgColor,
  overrideSrc = null,
  className = "",
}) {
  if (wallpaper.type === "solid") {
    return (
      <div
        className={className}
        style={{ backgroundColor: wallpaper.color }}
      />
    );
  }
  if (wallpaper.type === "dynamic") {
    return (
      <div
        className={className}
        style={{
          backgroundImage:
            resolvedTheme === "dark" ? wallpaper.darkGradient : wallpaper.lightGradient,
          backgroundSize: "cover",
          backgroundPosition: "center",
        }}
      />
    );
  }
  const sizeMap = {
    fill: "cover",
    fit: "contain",
    stretch: "100% 100%",
    center: "auto",
  };
  const src = overrideSrc || wallpaper.previewSrc || wallpaper.src;
  return (
    <div
      className={className}
      style={{
        backgroundColor: bgColor || "#0b1020",
        backgroundImage: src ? `url('${encodeURI(src)}')` : undefined,
        backgroundSize: sizeMap[fit] || "cover",
        backgroundPosition: "center",
        backgroundRepeat: "no-repeat",
      }}
    />
  );
}

export default function WallpaperScreen() {
  const wallpaperCatalog = useDesktopStore((s) => s.wallpaperCatalog);
  const loadWallpaperLibrary = useDesktopStore((s) => s.loadWallpaperLibrary);
  const selectedWallpaper = useDesktopStore((s) => s.selectedWallpaper);
  const setSelectedWallpaper = useDesktopStore((s) => s.setSelectedWallpaper);
  const wallpaperMode = useDesktopStore((s) => s.wallpaperMode);
  const setWallpaperMode = useDesktopStore((s) => s.setWallpaperMode);
  const manualWallpaperSceneId = useDesktopStore((s) => s.manualWallpaperSceneId);
  const setManualWallpaperScene = useDesktopStore((s) => s.setManualWallpaperScene);
  const wallpaperFit = useDesktopStore((s) => s.wallpaperFit);
  const setWallpaperFit = useDesktopStore((s) => s.setWallpaperFit);
  const wallpaperBgColor = useDesktopStore((s) => s.wallpaperBgColor);
  const setWallpaperBgColor = useDesktopStore((s) => s.setWallpaperBgColor);
  const resolvedTheme = useDesktopStore((s) => s.resolvedTheme);
  const resetToPortfolioDefaults = useDesktopStore((s) => s.resetToPortfolioDefaults);
  const cmsData = useCmsStore((s) => s.data);

  const [refreshing, setRefreshing] = useState(false);

  useEffect(() => {
    loadWallpaperLibrary();
  }, [loadWallpaperLibrary]);

  const handleRefreshLibrary = async () => {
    setRefreshing(true);
    try {
      await loadWallpaperLibrary();
    } finally {
      setRefreshing(false);
    }
  };

  const active =
    wallpaperCatalog.find((w) => w.id === selectedWallpaper) || wallpaperCatalog[0];

  const resolvedState = resolveDynamicWallpaperState({
    wallpaper: active,
    wallpaperMode,
    manualSceneId: manualWallpaperSceneId,
    resolvedTheme,
    date: new Date(),
  });

  const dynamicDesktopWallpapers = wallpaperCatalog.filter(
    (w) => w.type === "dynamic-heic"
  );
  const customImageWallpapers = wallpaperCatalog.filter(
    (w) => w.type === "image" && w.custom
  );
  const builtInPhotoWallpapers = wallpaperCatalog.filter(
    (w) => w.type === "image" && !w.custom
  );
  const gradientWallpapers = wallpaperCatalog.filter((w) => w.type === "dynamic");
  const solidWallpapers = wallpaperCatalog.filter((w) => w.type === "solid");

  const renderGrid = (items) => (
    <div className="p-3.5 grid grid-cols-2 sm:grid-cols-3 gap-3">
      {items.map((wp) => {
        const isSelected = wp.id === active.id;
        const previewOverride =
          isSelected && wp.type === "dynamic-heic"
            ? resolvedState.src
            : wp.previewSrc || wp.src;
        return (
          <button
            key={wp.id}
            type="button"
            onClick={() => setSelectedWallpaper(wp.id)}
            aria-pressed={isSelected}
            className="group text-left focus-visible:outline-none"
          >
            <div
              className={`relative aspect-[16/10] w-full rounded-[10px] overflow-hidden border transition-all ${
                isSelected
                  ? "ring-2 ring-[var(--accent-primary)] border-[var(--accent-primary)] shadow-md"
                  : "border-[var(--os-separator)] group-hover:brightness-105"
              }`}
            >
              <WallpaperPreviewBox
                wallpaper={wp}
                overrideSrc={previewOverride}
                resolvedTheme={resolvedTheme}
                fit="fill"
                bgColor={wallpaperBgColor}
                className="w-full h-full"
              />
              {wp.type === "dynamic-heic" && (
                <span className="absolute bottom-1.5 left-1.5 px-1.5 py-0.5 rounded-full bg-black/55 backdrop-blur-xs text-[9.5px] font-medium text-white/95 border border-white/20">
                  {wp.frameCount || wp.scenes?.length || 0} scenes
                </span>
              )}
              {isSelected && (
                <span className="absolute top-1.5 right-1.5 w-5 h-5 rounded-full bg-[var(--accent-primary)] text-white flex items-center justify-center shadow">
                  <Check className="w-3 h-3" strokeWidth={3} />
                </span>
              )}
            </div>
            <div
              className={`mt-1.5 text-[11.5px] font-medium truncate ${
                isSelected ? "text-[var(--accent-primary)] font-semibold" : ""
              }`}
            >
              {wp.name}
            </div>
          </button>
        );
      })}
    </div>
  );

  const supportsFitControls =
    active.type === "image" || active.type === "dynamic-heic";

  return (
    <div className="space-y-4">
      <SettingsHeroCard
        iconId="wallpaper"
        title="Wallpaper"
        subtitle="Select a macOS Dynamic Desktop, add your own wallpapers to public/wallpapers/, or pick a Liquid Glass gradient."
      />

      {/* Current Desktop Live Preview + Dynamic Mode Controls */}
      <SettingsGroup title="Current Desktop">
        <div className="p-3.5 flex flex-col sm:flex-row items-center gap-4">
          <div className="relative w-full sm:w-52 aspect-[16/10] rounded-[11px] overflow-hidden border border-[var(--os-separator)] shadow-md shrink-0">
            <WallpaperPreviewBox
              wallpaper={active}
              overrideSrc={resolvedState.src}
              resolvedTheme={resolvedTheme}
              fit={wallpaperFit}
              bgColor={wallpaperBgColor}
              className="w-full h-full"
            />
            {/* Simulated mini Menu Bar & Dock */}
            <div className="absolute inset-x-0 top-0 h-2.5 bg-white/25 backdrop-blur-xs" />
            <div className="absolute bottom-1.5 left-1/2 -translate-x-1/2 w-20 h-2.5 rounded-full bg-white/35 backdrop-blur-xs border border-white/40" />
          </div>

          <div className="flex-1 min-w-0 w-full space-y-2">
            <div>
              <div className="text-[14px] font-semibold flex items-center gap-2 flex-wrap">
                <span>{active.name}</span>
                {active.type === "dynamic-heic" && resolvedState.scene && (
                  <span className="px-2 py-0.5 rounded-full text-[10.5px] font-medium bg-[var(--accent-primary)]/14 text-[var(--accent-primary)]">
                    {wallpaperMode === "manual" ? "Manual" : wallpaperMode} ·{" "}
                    {resolvedState.scene.label}
                  </span>
                )}
              </div>
              <div className="text-[11.5px] text-[var(--text-secondary)] mt-0.5">
                {active.category} · {active.description}
              </div>
              {active.type === "dynamic-heic" && resolvedState.scene?.timeRange && (
                <div className="text-[11px] text-[var(--text-tertiary)] mt-0.5">
                  Active scene window: {resolvedState.scene.timeRange}
                  {active.resolution
                    ? ` · ${active.resolution.width}×${active.resolution.height}`
                    : ""}
                </div>
              )}
            </div>

            {active.type === "dynamic-heic" && (
              <div className="flex flex-wrap items-center gap-1.5 pt-0.5">
                {MODE_OPTIONS.map((opt) => {
                  const Icon = opt.icon;
                  const isModeActive = wallpaperMode === opt.id;
                  return (
                    <button
                      key={opt.id}
                      type="button"
                      onClick={() => setWallpaperMode(opt.id)}
                      aria-pressed={isModeActive}
                      className={`inline-flex items-center gap-1.5 px-2.5 py-1 rounded-[8px] text-[11.5px] font-medium border transition-colors ${
                        isModeActive
                          ? "bg-[var(--accent-primary)] text-white border-[var(--accent-primary)] shadow-xs"
                          : "bg-black/5 dark:bg-white/8 border-[var(--os-separator)] hover:bg-black/10 dark:hover:bg-white/14"
                      }`}
                    >
                      <Icon className="w-3.5 h-3.5" />
                      <span>{opt.label}</span>
                    </button>
                  );
                })}
                {wallpaperMode === "manual" && (
                  <button
                    type="button"
                    onClick={() => setWallpaperMode("dynamic")}
                    className="inline-flex items-center gap-1 px-2.5 py-1 rounded-[8px] text-[11px] font-medium text-[var(--accent-primary)] hover:underline"
                  >
                    Resume Dynamic Schedule
                  </button>
                )}
              </div>
            )}
          </div>
        </div>

        {/* Individual Scene Preview & Manual Selection for Dynamic HEIC Wallpapers */}
        {active.type === "dynamic-heic" && Array.isArray(active.scenes) && active.scenes.length > 1 && (
          <div className="border-t border-[var(--os-separator)] px-3.5 py-3 space-y-2">
            <div className="flex items-center justify-between">
              <span className="text-[11.5px] font-semibold">
                Scenes ({active.scenes.length})
              </span>
              <span className="text-[10.5px] text-[var(--text-secondary)]">
                {wallpaperMode === "manual"
                  ? "Manual scene locked — select Dynamic to resume schedule"
                  : "Click any scene to preview and lock manually"}
              </span>
            </div>
            <div className="grid grid-cols-3 sm:grid-cols-6 gap-2 max-h-48 overflow-y-auto os-scroll pr-0.5">
              {active.scenes.map((scene) => {
                const isActiveScene = resolvedState.scene?.id === scene.id;
                return (
                  <button
                    key={scene.id}
                    type="button"
                    onClick={() => setManualWallpaperScene(scene.id)}
                    aria-pressed={isActiveScene}
                    title={`${scene.label} (${scene.timeRange || ""})`}
                    className="group text-left focus-visible:outline-none"
                  >
                    <div
                      className={`relative aspect-[16/10] w-full rounded-[7px] overflow-hidden border transition-all ${
                        isActiveScene
                          ? "ring-2 ring-[var(--accent-primary)] border-[var(--accent-primary)]"
                          : "border-[var(--os-separator)] group-hover:brightness-105"
                      }`}
                    >
                      <img
                        src={encodeURI(scene.src)}
                        alt={scene.label}
                        loading="lazy"
                        decoding="async"
                        className="w-full h-full object-cover"
                      />
                    </div>
                    <div className="mt-1 text-[10px] font-medium truncate">
                      {scene.label}
                    </div>
                    {scene.timeRange && (
                      <div className="text-[9.5px] text-[var(--text-tertiary)] truncate tabular-nums">
                        {scene.timeRange}
                      </div>
                    )}
                  </button>
                );
              })}
            </div>
          </div>
        )}

        {supportsFitControls && (
          <>
            <SettingsSelectRow
              title="Positioning"
              subtitle="How the wallpaper fits the desktop viewport"
              value={wallpaperFit}
              onChange={setWallpaperFit}
              options={[
                { value: "fill", label: "Fill Screen" },
                { value: "fit", label: "Fit to Screen" },
                { value: "stretch", label: "Stretch to Fill" },
                { value: "center", label: "Center" },
              ]}
            />
            <SettingsRow
              title="Background Color"
              subtitle="Visible behind Fit to Screen or Center framing"
              right={
                <div className="flex items-center gap-1.5">
                  {WALLPAPER_BG_COLORS.map((hex) => (
                    <button
                      key={hex}
                      type="button"
                      aria-label={`Background color ${hex}`}
                      onClick={() => setWallpaperBgColor(hex)}
                      style={{ backgroundColor: hex }}
                      className={`w-5 h-5 rounded-full border border-white/30 ${
                        wallpaperBgColor === hex
                          ? "ring-2 ring-[var(--accent-primary)]"
                          : ""
                      }`}
                    />
                  ))}
                </div>
              }
            />
          </>
        )}

        <SettingsRow
          title="Portfolio Default"
          subtitle="Reset local wallpaper & appearance overrides to the published default"
          right={
            <button
              type="button"
              onClick={() => resetToPortfolioDefaults(cmsData)}
              className="px-2.5 py-1 rounded-[7px] text-[11px] font-medium bg-black/6 dark:bg-white/10 hover:bg-black/10 dark:hover:bg-white/16 transition-colors"
            >
              Reset to Portfolio Default
            </button>
          }
        />
      </SettingsGroup>

      <SettingsGroup title="Dynamic Desktop">
        {renderGrid(dynamicDesktopWallpapers)}
      </SettingsGroup>

      <SettingsGroup title="Custom Wallpapers (public/wallpapers/)">
        <div className="px-3.5 pt-2.5 flex items-center justify-between gap-2 text-[11px] text-[var(--text-secondary)]">
          <span>
            Drop any <code className="px-1 py-0.5 rounded bg-black/8 dark:bg-white/10">.jpg</code>,{" "}
            <code className="px-1 py-0.5 rounded bg-black/8 dark:bg-white/10">.png</code>,{" "}
            <code className="px-1 py-0.5 rounded bg-black/8 dark:bg-white/10">.webp</code>, or{" "}
            <code className="px-1 py-0.5 rounded bg-black/8 dark:bg-white/10">.heic</code> into{" "}
            <code className="px-1 py-0.5 rounded bg-black/8 dark:bg-white/10">public/wallpapers/</code>.
          </span>
          <button
            type="button"
            onClick={handleRefreshLibrary}
            className="inline-flex items-center gap-1 px-2 py-1 rounded-[7px] bg-black/6 dark:bg-white/10 hover:bg-black/10 dark:hover:bg-white/16 text-[11px] font-medium shrink-0"
          >
            <RefreshCw className={`w-3 h-3 ${refreshing ? "animate-spin" : ""}`} />
            <span>Refresh</span>
          </button>
        </div>
        {customImageWallpapers.length > 0 ? (
          renderGrid(customImageWallpapers)
        ) : (
          <div className="px-3.5 py-4 text-[11.5px] text-[var(--text-tertiary)]">
            No loose custom images in <code className="px-1 py-0.5 rounded bg-black/6 dark:bg-white/10">public/wallpapers/</code> yet. Any image you place there appears here automatically.
          </div>
        )}
      </SettingsGroup>

      <SettingsGroup title="Portfolio & macOS Wallpapers">
        {renderGrid(builtInPhotoWallpapers)}
      </SettingsGroup>

      <SettingsGroup title="Dynamic (Light & Dark Adaptive)">
        {renderGrid(gradientWallpapers)}
      </SettingsGroup>

      <SettingsGroup title="Colors">
        {renderGrid(solidWallpapers)}
      </SettingsGroup>
    </div>
  );
}
