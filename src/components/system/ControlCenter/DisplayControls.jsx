import { Monitor, Moon, Sun, Sunrise } from "lucide-react";
import { useDesktopStore } from "../../../store/desktopStore";
import SystemSlider from "../../ui/SystemSlider";

export default function DisplayControls() {
  const wallpaperBrightness = useDesktopStore((s) => s.wallpaperBrightness);
  const setWallpaperBrightness = useDesktopStore((s) => s.setWallpaperBrightness);
  const appearanceMode = useDesktopStore((s) => s.appearanceMode);
  const resolvedTheme = useDesktopStore((s) => s.resolvedTheme);
  const setAppearanceMode = useDesktopStore((s) => s.setAppearanceMode);
  const toggleDarkMode = useDesktopStore((s) => s.toggleDarkMode);
  const nightShift = useDesktopStore((s) => s.nightShift);
  const toggleNightShift = useDesktopStore((s) => s.toggleNightShift);

  return (
    <div data-cc-tile className="os-widget-card rounded-[18px] p-3.5 space-y-3">
      {/* Brightness Slider */}
      <SystemSlider
        label="Display"
        rightLabel={`${wallpaperBrightness}%`}
        min={25}
        max={100}
        value={wallpaperBrightness}
        onChange={setWallpaperBrightness}
        icon={<Sun className="w-3.5 h-3.5" />}
      />

      {/* Appearance Quick Switch + Dark Mode + Night Shift */}
      <div className="grid grid-cols-2 gap-1.5">
        <button
          type="button"
          onClick={toggleDarkMode}
          aria-pressed={resolvedTheme === "dark"}
          className={`flex items-center gap-2 px-2.5 py-2 rounded-[11px] text-left transition-colors ${
            resolvedTheme === "dark"
              ? "bg-[#007aff] text-white"
              : "bg-black/6 dark:bg-white/10 hover:bg-black/10 dark:hover:bg-white/15"
          }`}
        >
          <Moon className="w-3.5 h-3.5 shrink-0" />
          <div className="min-w-0">
            <div className="text-[11.5px] font-semibold leading-tight">Dark Mode</div>
            <div className="text-[10px] opacity-80">
              {resolvedTheme === "dark" ? "On" : "Off"}
            </div>
          </div>
        </button>

        <button
          type="button"
          onClick={toggleNightShift}
          aria-pressed={nightShift}
          className={`flex items-center gap-2 px-2.5 py-2 rounded-[11px] text-left transition-colors ${
            nightShift
              ? "bg-[#ff9500] text-white"
              : "bg-black/6 dark:bg-white/10 hover:bg-black/10 dark:hover:bg-white/15"
          }`}
        >
          <Sunrise className="w-3.5 h-3.5 shrink-0" />
          <div className="min-w-0">
            <div className="text-[11.5px] font-semibold leading-tight">Night Shift</div>
            <div className="text-[10px] opacity-80">{nightShift ? "Warm" : "Off"}</div>
          </div>
        </button>
      </div>

      {/* Appearance Mode: Light / Dark / Auto */}
      <div>
        <div className="flex items-center justify-between text-[10.5px] opacity-65 mb-1">
          <span className="flex items-center gap-1">
            <Monitor className="w-3 h-3" /> Appearance
          </span>
          <span className="capitalize">{appearanceMode}</span>
        </div>
        <div className="grid grid-cols-3 gap-1 p-0.5 rounded-[9px] bg-black/8 dark:bg-white/10">
          {[
            { id: "light", label: "Light" },
            { id: "dark", label: "Dark" },
            { id: "auto", label: "Auto" },
          ].map((opt) => {
            const active = appearanceMode === opt.id;
            return (
              <button
                key={opt.id}
                type="button"
                onClick={() => setAppearanceMode(opt.id)}
                className={`py-1 rounded-[7px] text-[11px] font-medium transition-colors ${
                  active
                    ? "bg-white dark:bg-white/22 text-black dark:text-white shadow-xs"
                    : "opacity-70 hover:opacity-100"
                }`}
              >
                {opt.label}
              </button>
            );
          })}
        </div>
      </div>
    </div>
  );
}
