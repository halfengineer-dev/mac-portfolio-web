import { Check } from "lucide-react";
import { useDesktopStore } from "../../../store/desktopStore";
import { ACCENT_COLORS, HIGHLIGHT_COLORS } from "../config/settingsConfig";
import {
  SettingsGroup,
  SettingsHeroCard,
  SettingsRow,
  SettingsSelectRow,
  SettingsToggleRow,
} from "../components/SettingsPrimitives";

export default function AppearanceScreen() {
  const appearanceMode = useDesktopStore((s) => s.appearanceMode);
  const resolvedTheme = useDesktopStore((s) => s.resolvedTheme);
  const setAppearanceMode = useDesktopStore((s) => s.setAppearanceMode);
  const accentColor = useDesktopStore((s) => s.accentColor);
  const setAccentColor = useDesktopStore((s) => s.setAccentColor);
  const highlightColor = useDesktopStore((s) => s.highlightColor);
  const setHighlightColor = useDesktopStore((s) => s.setHighlightColor);
  const wallpaperTinting = useDesktopStore((s) => s.wallpaperTinting);
  const setWallpaperTinting = useDesktopStore((s) => s.setWallpaperTinting);
  const reduceTransparency = useDesktopStore((s) => s.reduceTransparency);
  const setReduceTransparency = useDesktopStore((s) => s.setReduceTransparency);
  const reduceMotion = useDesktopStore((s) => s.reduceMotion);
  const setReduceMotion = useDesktopStore((s) => s.setReduceMotion);

  const modes = [
    {
      id: "light",
      label: "Light",
      preview: "bg-gradient-to-br from-[#eef4ff] via-[#dce9ff] to-[#b8d4ff]",
      windowBg: "bg-white/95 border-slate-300",
    },
    {
      id: "dark",
      label: "Dark",
      preview: "bg-gradient-to-br from-[#141a2b] via-[#1b2238] to-[#0b0e17]",
      windowBg: "bg-[#1f222c]/95 border-white/20",
    },
    {
      id: "auto",
      label: "Auto",
      preview: "bg-gradient-to-r from-[#eef4ff] via-[#8ea3c4] to-[#141a2b]",
      windowBg: "bg-gradient-to-r from-white/90 to-[#1f222c]/90 border-slate-400",
    },
  ];

  return (
    <div className="space-y-4">
      <SettingsHeroCard
        iconId="appearance"
        title="Appearance"
        subtitle="Customize Light or Dark mode, accent color, highlight selection, and Liquid Glass materials across the entire desktop."
      />

      <SettingsGroup title={`Theme (${resolvedTheme === "dark" ? "Dark Active" : "Light Active"})`}>
        <div className="p-3.5 grid grid-cols-3 gap-3">
          {modes.map((m) => {
            const selected = appearanceMode === m.id;
            return (
              <button
                key={m.id}
                type="button"
                onClick={() => setAppearanceMode(m.id)}
                className="group flex flex-col items-center gap-1.5 focus-visible:outline-none"
              >
                <div
                  className={`w-full h-16 rounded-[10px] p-2 relative overflow-hidden border transition-all ${
                    m.preview
                  } ${
                    selected
                      ? "ring-2 ring-[var(--accent-primary)] border-[var(--accent-primary)] shadow-md"
                      : "border-[var(--os-separator)] group-hover:brightness-105"
                  }`}
                >
                  <div className={`w-3/4 h-9 rounded-[5px] border shadow-xs ${m.windowBg} p-1`}>
                    <div className="flex gap-0.5">
                      <span className="w-1 h-1 rounded-full bg-[#ff5f57]" />
                      <span className="w-1 h-1 rounded-full bg-[#febc2e]" />
                      <span className="w-1 h-1 rounded-full bg-[#28c840]" />
                    </div>
                  </div>
                </div>
                <span
                  className={`text-[12px] font-medium ${
                    selected ? "text-[var(--accent-primary)] font-semibold" : ""
                  }`}
                >
                  {m.label}
                </span>
              </button>
            );
          })}
        </div>
      </SettingsGroup>

      <SettingsGroup title="Accent & Highlight">
        <SettingsRow
          title="Accent Color"
          subtitle="Updates highlights, active controls, Finder, Dock, and System Settings"
          right={
            <div className="flex items-center gap-1.5 flex-wrap justify-end">
              {ACCENT_COLORS.map((c) => {
                const hex = resolvedTheme === "dark" ? c.dark : c.light;
                const active = accentColor === c.id;
                return (
                  <button
                    key={c.id}
                    type="button"
                    aria-label={`Accent color ${c.label}`}
                    title={c.label}
                    onClick={() => setAccentColor(c.id)}
                    style={{ backgroundColor: hex }}
                    className={`w-5 h-5 rounded-full flex items-center justify-center transition-transform hover:scale-110 ${
                      active ? "ring-2 ring-offset-2 ring-[var(--text-primary)]/45 ring-offset-transparent" : ""
                    }`}
                  >
                    {active && <Check className="w-3 h-3 text-white drop-shadow" strokeWidth={3} />}
                  </button>
                );
              })}
            </div>
          }
        />

        <SettingsSelectRow
          title="Highlight Color"
          subtitle="Used when selecting text across portfolio apps"
          value={highlightColor}
          onChange={setHighlightColor}
          options={HIGHLIGHT_COLORS.map((h) => ({ value: h.id, label: h.label }))}
        />
      </SettingsGroup>

      <SettingsGroup title="Materials & Effects">
        <SettingsToggleRow
          title="Allow Wallpaper Tinting in Windows"
          subtitle="Subtle ambient glass tint on cards and panels"
          checked={wallpaperTinting}
          onChange={() => setWallpaperTinting(!wallpaperTinting)}
        />
        <SettingsToggleRow
          title="Reduce Transparency"
          subtitle="Replaces translucent Liquid Glass blur with solid high-legibility surfaces"
          checked={reduceTransparency}
          onChange={() => setReduceTransparency(!reduceTransparency)}
        />
        <SettingsToggleRow
          title="Reduce Motion"
          subtitle="Minimizes GSAP window, Dock, and panel spring transitions"
          checked={reduceMotion}
          onChange={() => setReduceMotion(!reduceMotion)}
        />
      </SettingsGroup>
    </div>
  );
}
