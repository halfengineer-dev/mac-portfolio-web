import { useDesktopStore } from "../../../store/desktopStore";
import { DEFAULT_DOCK_ORDER, areDockOrdersEqual } from "../../../constants/dockConfig";
import {
  SettingsGroup,
  SettingsHeroCard,
  SettingsRow,
  SettingsSelectRow,
  SettingsSliderRow,
  SettingsToggleRow,
} from "../components/SettingsPrimitives";

const DESKTOP_ICON_LABELS = [
  { id: "mac-hd", label: "Macintosh HD" },
  { id: "about-me", label: "About Me" },
  { id: "projects", label: "Projects" },
  { id: "resume", label: "Resume" },
  { id: "contact", label: "Contact" },
];

const DESKTOP_WIDGET_LABELS = [
  { id: "clock", label: "Analog Clock Widget" },
  { id: "weather", label: "Weather Widget" },
  { id: "terminal", label: "Terminal Widget" },
  { id: "music", label: "Music Widget" },
];

export default function DesktopDockScreen() {
  const dockSize = useDesktopStore((s) => s.dockSize);
  const setDockSize = useDesktopStore((s) => s.setDockSize);
  const dockMagnification = useDesktopStore((s) => s.dockMagnification);
  const setDockMagnification = useDesktopStore((s) => s.setDockMagnification);
  const dockMagnificationSize = useDesktopStore((s) => s.dockMagnificationSize);
  const setDockMagnificationSize = useDesktopStore((s) => s.setDockMagnificationSize);
  const dockAutoHide = useDesktopStore((s) => s.dockAutoHide);
  const setDockAutoHide = useDesktopStore((s) => s.setDockAutoHide);
  const dockPosition = useDesktopStore((s) => s.dockPosition);
  const setDockPosition = useDesktopStore((s) => s.setDockPosition);
  const dockMinimizeEffect = useDesktopStore((s) => s.dockMinimizeEffect);
  const setDockMinimizeEffect = useDesktopStore((s) => s.setDockMinimizeEffect);
  const dockShowRecents = useDesktopStore((s) => s.dockShowRecents);
  const setDockShowRecents = useDesktopStore((s) => s.setDockShowRecents);
  const dockOrder = useDesktopStore((s) => s.dockOrder);
  const resetDockOrder = useDesktopStore((s) => s.resetDockOrder);
  const isDefaultDockOrder = areDockOrdersEqual(dockOrder, DEFAULT_DOCK_ORDER);

  const desktopIconSize = useDesktopStore((s) => s.desktopIconSize);
  const setDesktopIconSize = useDesktopStore((s) => s.setDesktopIconSize);
  const doubleClickWallpaper = useDesktopStore((s) => s.doubleClickWallpaper);
  const setDoubleClickWallpaper = useDesktopStore((s) => s.setDoubleClickWallpaper);

  const desktopIcons = useDesktopStore((s) => s.desktopIcons);
  const setDesktopIconVisible = useDesktopStore((s) => s.setDesktopIconVisible);
  const desktopWidgets = useDesktopStore((s) => s.desktopWidgets);
  const setDesktopWidgetVisible = useDesktopStore((s) => s.setDesktopWidgetVisible);
  const desktopHeroVisible = useDesktopStore((s) => s.desktopHeroVisible);
  const setDesktopHeroVisible = useDesktopStore((s) => s.setDesktopHeroVisible);
  const clearWholeDesktop = useDesktopStore((s) => s.clearWholeDesktop);
  const restoreDefaultDesktop = useDesktopStore((s) => s.restoreDefaultDesktop);

  return (
    <div className="space-y-4">
      <SettingsHeroCard
        iconId="desktopDock"
        title="Desktop & Dock"
        subtitle="Control Dock sizing, magnification, screen edge placement, desktop icons, and interactive widgets."
      />

      <SettingsGroup title="Dock">
        <SettingsSliderRow
          title="Size"
          subtitle="Adjust icon size in the Dock"
          value={dockSize}
          min={32}
          max={60}
          unit="px"
          onChange={setDockSize}
        />
        <SettingsToggleRow
          title="Magnification"
          subtitle="Enlarge Dock icons when hovering with a pointer"
          checked={dockMagnification}
          onChange={() => setDockMagnification(!dockMagnification)}
        />
        {dockMagnification && (
          <SettingsSliderRow
            title="Magnification Scale"
            value={dockMagnificationSize}
            min={1.15}
            max={1.65}
            step={0.05}
            unit="x"
            onChange={setDockMagnificationSize}
          />
        )}
        <SettingsSelectRow
          title="Position on Screen"
          subtitle="Desktop edge placement (bottom on narrow mobile viewports)"
          value={dockPosition}
          onChange={setDockPosition}
          options={[
            { value: "left", label: "Left" },
            { value: "bottom", label: "Bottom" },
            { value: "right", label: "Right" },
          ]}
        />
        <SettingsSelectRow
          title="Minimize Windows Using"
          value={dockMinimizeEffect}
          onChange={setDockMinimizeEffect}
          options={[
            { value: "genie", label: "Genie Effect" },
            { value: "scale", label: "Scale Effect" },
          ]}
        />
        <SettingsToggleRow
          title="Automatically Hide and Show the Dock"
          subtitle="Move pointer to the Dock edge to reveal it"
          checked={dockAutoHide}
          onChange={() => setDockAutoHide(!dockAutoHide)}
        />
        <SettingsToggleRow
          title="Show Suggested and Recent Applications in Dock"
          checked={dockShowRecents}
          onChange={() => setDockShowRecents(!dockShowRecents)}
        />
        <SettingsRow
          title="Dock App Order"
          subtitle="Drag icons directly on the Dock to rearrange them"
          right={
            <button
              type="button"
              disabled={isDefaultDockOrder}
              onClick={resetDockOrder}
              className="px-2.5 py-1 rounded-[7px] border border-[var(--os-separator)] text-[11.5px] font-medium hover:bg-black/5 dark:hover:bg-white/10 disabled:opacity-45 disabled:pointer-events-none"
            >
              {isDefaultDockOrder ? "Default Order" : "Reset Order"}
            </button>
          }
        />
      </SettingsGroup>

      <SettingsGroup title="Desktop & Widgets">
        <SettingsSelectRow
          title="Desktop Icon Size"
          value={desktopIconSize}
          onChange={setDesktopIconSize}
          options={[
            { value: "small", label: "Small" },
            { value: "medium", label: "Medium" },
            { value: "large", label: "Large" },
          ]}
        />
        <SettingsSelectRow
          title="Double-Click Wallpaper"
          subtitle="Action when double-clicking empty desktop space"
          value={doubleClickWallpaper}
          onChange={setDoubleClickWallpaper}
          options={[
            { value: "none", label: "Do Nothing" },
            { value: "reveal-desktop", label: "Reveal Desktop (Minimize Windows)" },
            { value: "spotlight", label: "Open Spotlight Search" },
          ]}
        />
        <SettingsToggleRow
          title="Show Desktop Hero Title"
          subtitle="Editorial 'SOURAV DUBEY' typography on desktop"
          checked={desktopHeroVisible}
          onChange={() => setDesktopHeroVisible(!desktopHeroVisible)}
        />
      </SettingsGroup>

      <SettingsGroup title="Visible Desktop Icons">
        {DESKTOP_ICON_LABELS.map((item) => (
          <SettingsToggleRow
            key={item.id}
            title={item.label}
            checked={desktopIcons[item.id] !== false}
            onChange={() => setDesktopIconVisible(item.id, desktopIcons[item.id] === false)}
          />
        ))}
      </SettingsGroup>

      <SettingsGroup title="Visible Desktop Widgets">
        {DESKTOP_WIDGET_LABELS.map((w) => (
          <SettingsToggleRow
            key={w.id}
            title={w.label}
            checked={desktopWidgets[w.id] !== false}
            onChange={() => setDesktopWidgetVisible(w.id, desktopWidgets[w.id] === false)}
          />
        ))}
        <SettingsRow
          title="Quick Workspace Actions"
          right={
            <div className="flex items-center gap-2">
              <button
                type="button"
                onClick={() => clearWholeDesktop({ includeHero: true })}
                className="px-2.5 py-1 rounded-[7px] border border-[#ff3b30]/35 text-[#ff3b30] hover:bg-[#ff3b30]/10 text-[11.5px] font-medium"
              >
                Clear Desktop
              </button>
              <button
                type="button"
                onClick={restoreDefaultDesktop}
                className="px-2.5 py-1 rounded-[7px] bg-[var(--accent-primary)] text-white text-[11.5px] font-medium"
              >
                Restore Defaults
              </button>
            </div>
          }
        />
      </SettingsGroup>
    </div>
  );
}
