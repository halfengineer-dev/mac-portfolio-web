import { useEffect, useState } from "react";
import { Check, Monitor } from "lucide-react";
import { useDesktopStore } from "../../../store/desktopStore";
import {
  SettingsGroup,
  SettingsHeroCard,
  SettingsInfoBanner,
  SettingsRow,
  SettingsSelectRow,
  SettingsSliderRow,
  SettingsToggleRow,
} from "../components/SettingsPrimitives";

export default function DisplaysScreen() {
  const wallpaperBrightness = useDesktopStore((s) => s.wallpaperBrightness);
  const setWallpaperBrightness = useDesktopStore((s) => s.setWallpaperBrightness);
  const nightShift = useDesktopStore((s) => s.nightShift);
  const toggleNightShift = useDesktopStore((s) => s.toggleNightShift);
  const nightShiftWarmth = useDesktopStore((s) => s.nightShiftWarmth);
  const setNightShiftWarmth = useDesktopStore((s) => s.setNightShiftWarmth);
  const trueTone = useDesktopStore((s) => s.trueTone);
  const setTrueTone = useDesktopStore((s) => s.setTrueTone);
  const uiScale = useDesktopStore((s) => s.uiScale);
  const setUiScale = useDesktopStore((s) => s.setUiScale);
  const screenMirroring = useDesktopStore((s) => s.screenMirroring);
  const setScreenMirroring = useDesktopStore((s) => s.setScreenMirroring);

  const [viewport, setViewport] = useState(() =>
    typeof window !== "undefined"
      ? { w: window.innerWidth, h: window.innerHeight, dpr: window.devicePixelRatio || 1 }
      : { w: 1440, h: 900, dpr: 2 }
  );

  useEffect(() => {
    const onResize = () =>
      setViewport({
        w: window.innerWidth,
        h: window.innerHeight,
        dpr: window.devicePixelRatio || 1,
      });
    window.addEventListener("resize", onResize);
    return () => window.removeEventListener("resize", onResize);
  }, []);

  return (
    <div className="space-y-4">
      <SettingsHeroCard
        iconId="displays"
        title="Displays"
        subtitle="Adjust simulated desktop brightness, Night Shift warmth, scaling, and display visual effects."
      />

      {/* Simulated Display Arrangement Card */}
      <SettingsGroup title="Portfolio Viewport Display">
        <div className="p-4 flex flex-col items-center gap-2">
          <div className="w-40 h-24 rounded-[10px] border-2 border-[var(--accent-primary)] bg-gradient-to-br from-[#1b2b4a] via-[#274060] to-[#3a506b] flex flex-col items-center justify-center text-white shadow-md">
            <Monitor className="w-6 h-6 mb-1 opacity-90" />
            <span className="text-[11px] font-semibold">Portfolio Viewport</span>
            <span className="text-[10px] opacity-75 tabular-nums">
              {viewport.w} × {viewport.h} ({viewport.dpr}x)
            </span>
          </div>
          <span className="text-[11px] text-[var(--text-secondary)]">
            Live browser viewport dimensions (read-only)
          </span>
        </div>

        <SettingsSelectRow
          title="Interface Scaling"
          subtitle="Adjusts relative UI typography density across the desktop"
          value={uiScale}
          onChange={setUiScale}
          options={[
            { value: "compact", label: "More Space (Compact)" },
            { value: "default", label: "Default" },
            { value: "comfortable", label: "Larger Text (Comfortable)" },
          ]}
        />
      </SettingsGroup>

      <SettingsGroup title="Brightness & Color (Simulated Visual Effect)">
        <SettingsSliderRow
          title="Desktop Brightness"
          subtitle="Dims or brightens the simulated portfolio wallpaper (does not alter hardware backlight)"
          value={wallpaperBrightness}
          min={25}
          max={100}
          unit="%"
          onChange={setWallpaperBrightness}
        />
        <SettingsToggleRow
          title="True Tone (Visual Effect)"
          subtitle="Applies a gentle warm paper-white color balance across the desktop"
          checked={trueTone}
          onChange={() => setTrueTone(!trueTone)}
        />
        <SettingsToggleRow
          title="Night Shift"
          subtitle="Shifts desktop colors toward the warmer end of the spectrum"
          checked={nightShift}
          onChange={toggleNightShift}
        />
        {nightShift && (
          <SettingsSliderRow
            title="Color Temperature Warmth"
            value={nightShiftWarmth}
            min={15}
            max={100}
            unit="%"
            onChange={setNightShiftWarmth}
          />
        )}
      </SettingsGroup>

      <SettingsGroup title="Simulated AirPlay / Mirroring Targets">
        {["Studio Display (5K)", "Living Room Apple TV"].map((target) => {
          const active = screenMirroring === target;
          return (
            <SettingsRow
              key={target}
              title={target}
              subtitle="Synced with Control Center Screen Mirroring"
              onClick={() => setScreenMirroring(target)}
              right={
                active ? (
                  <Check className="w-4 h-4 text-[var(--accent-primary)]" />
                ) : (
                  <span className="text-[11.5px] text-[var(--text-secondary)]">Connect</span>
                )
              }
            />
          );
        })}
      </SettingsGroup>

      <SettingsInfoBanner title="Browser Display Boundaries">
        Hardware monitor brightness and physical display ICC profiles cannot be controlled by web
        applications. These controls adjust the simulated macOS portfolio desktop layer only.
      </SettingsInfoBanner>
    </div>
  );
}
