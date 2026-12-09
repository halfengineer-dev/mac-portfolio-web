import { Check } from "lucide-react";
import { useDesktopStore } from "../../../store/desktopStore";
import { WALLPAPER_BG_COLORS, WALLPAPER_CATALOG } from "../config/settingsConfig";
import {
  SettingsGroup,
  SettingsHeroCard,
  SettingsRow,
  SettingsSelectRow,
} from "../components/SettingsPrimitives";

function WallpaperPreviewBox({ wallpaper, resolvedTheme, fit, bgColor, className = "" }) {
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
  return (
    <div
      className={className}
      style={{
        backgroundColor: bgColor || "#0b1020",
        backgroundImage: `url('${encodeURI(wallpaper.src)}')`,
        backgroundSize: sizeMap[fit] || "cover",
        backgroundPosition: "center",
        backgroundRepeat: "no-repeat",
      }}
    />
  );
}

export default function WallpaperScreen() {
  const selectedWallpaper = useDesktopStore((s) => s.selectedWallpaper);
  const setSelectedWallpaper = useDesktopStore((s) => s.setSelectedWallpaper);
  const wallpaperFit = useDesktopStore((s) => s.wallpaperFit);
  const setWallpaperFit = useDesktopStore((s) => s.setWallpaperFit);
  const wallpaperBgColor = useDesktopStore((s) => s.wallpaperBgColor);
  const setWallpaperBgColor = useDesktopStore((s) => s.setWallpaperBgColor);
  const resolvedTheme = useDesktopStore((s) => s.resolvedTheme);

  const active =
    WALLPAPER_CATALOG.find((w) => w.id === selectedWallpaper) || WALLPAPER_CATALOG[0];

  const photoWallpapers = WALLPAPER_CATALOG.filter((w) => w.type === "image");
  const dynamicWallpapers = WALLPAPER_CATALOG.filter((w) => w.type === "dynamic");
  const solidWallpapers = WALLPAPER_CATALOG.filter((w) => w.type === "solid");

  const renderGrid = (items) => (
    <div className="p-3.5 grid grid-cols-2 sm:grid-cols-3 gap-3">
      {items.map((wp) => {
        const isSelected = wp.id === active.id;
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
                resolvedTheme={resolvedTheme}
                fit="fill"
                bgColor={wallpaperBgColor}
                className="w-full h-full"
              />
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

  return (
    <div className="space-y-4">
      <SettingsHeroCard
        iconId="wallpaper"
        title="Wallpaper"
        subtitle="Select a coastal sunset, dynamic Liquid Glass gradient, or solid color for your portfolio desktop."
      />

      {/* Current Desktop Live Preview + Fit Controls */}
      <SettingsGroup title="Current Desktop">
        <div className="p-3.5 flex flex-col sm:flex-row items-center gap-4">
          <div className="relative w-full sm:w-48 aspect-[16/10] rounded-[11px] overflow-hidden border border-[var(--os-separator)] shadow-md shrink-0">
            <WallpaperPreviewBox
              wallpaper={active}
              resolvedTheme={resolvedTheme}
              fit={wallpaperFit}
              bgColor={wallpaperBgColor}
              className="w-full h-full"
            />
            {/* Simulated mini Menu Bar & Dock */}
            <div className="absolute inset-x-0 top-0 h-2.5 bg-white/25 backdrop-blur-xs" />
            <div className="absolute bottom-1.5 left-1/2 -translate-x-1/2 w-20 h-2.5 rounded-full bg-white/35 backdrop-blur-xs border border-white/40" />
          </div>

          <div className="flex-1 min-w-0 w-full space-y-1">
            <div className="text-[14px] font-semibold">{active.name}</div>
            <div className="text-[11.5px] text-[var(--text-secondary)]">
              {active.category} · {active.description}
            </div>
          </div>
        </div>

        {active.type === "image" && (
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
      </SettingsGroup>

      <SettingsGroup title="Portfolio & macOS Wallpapers">
        {renderGrid(photoWallpapers)}
      </SettingsGroup>

      <SettingsGroup title="Dynamic (Light & Dark Adaptive)">
        {renderGrid(dynamicWallpapers)}
      </SettingsGroup>

      <SettingsGroup title="Colors">
        {renderGrid(solidWallpapers)}
      </SettingsGroup>
    </div>
  );
}
