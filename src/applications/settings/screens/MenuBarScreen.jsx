import { useDesktopStore } from "../../../store/desktopStore";
import { formatMenuBarDateTime, useSystemClock } from "../../../hooks/useSystemClock";
import {
  BatteryGlyph,
  BluetoothGlyph,
  ControlCenterGlyph,
  FocusMoonGlyph,
  SpotlightGlyph,
  WifiGlyph,
} from "../../../components/ui/SystemIcons";
import {
  SettingsGroup,
  SettingsHeroCard,
  SettingsSelectRow,
  SettingsToggleRow,
} from "../components/SettingsPrimitives";

export default function MenuBarScreen() {
  const now = useSystemClock(1000);
  const showClock = useDesktopStore((s) => s.showClock);
  const setShowClock = useDesktopStore((s) => s.setShowClock);
  const use24Hour = useDesktopStore((s) => s.use24Hour);
  const setUse24Hour = useDesktopStore((s) => s.setUse24Hour);
  const showSeconds = useDesktopStore((s) => s.showSeconds);
  const setShowSeconds = useDesktopStore((s) => s.setShowSeconds);
  const showWeekday = useDesktopStore((s) => s.showWeekday);
  const setShowWeekday = useDesktopStore((s) => s.setShowWeekday);
  const showDate = useDesktopStore((s) => s.showDate);
  const setShowDate = useDesktopStore((s) => s.setShowDate);
  const dateFormat = useDesktopStore((s) => s.dateFormat);
  const setDateFormat = useDesktopStore((s) => s.setDateFormat);

  const showBatteryMenu = useDesktopStore((s) => s.showBatteryMenu);
  const setShowBatteryMenu = useDesktopStore((s) => s.setShowBatteryMenu);
  const showBatteryPercent = useDesktopStore((s) => s.showBatteryPercent);
  const setShowBatteryPercent = useDesktopStore((s) => s.setShowBatteryPercent);
  const showWifiMenu = useDesktopStore((s) => s.showWifiMenu);
  const setShowWifiMenu = useDesktopStore((s) => s.setShowWifiMenu);
  const showBluetoothMenu = useDesktopStore((s) => s.showBluetoothMenu);
  const setShowBluetoothMenu = useDesktopStore((s) => s.setShowBluetoothMenu);
  const showFocusMenu = useDesktopStore((s) => s.showFocusMenu);
  const setShowFocusMenu = useDesktopStore((s) => s.setShowFocusMenu);
  const showSpotlightMenu = useDesktopStore((s) => s.showSpotlightMenu);
  const setShowSpotlightMenu = useDesktopStore((s) => s.setShowSpotlightMenu);
  const showControlCenterMenu = useDesktopStore((s) => s.showControlCenterMenu);
  const setShowControlCenterMenu = useDesktopStore((s) => s.setShowControlCenterMenu);
  const batteryLevel = useDesktopStore((s) => s.batteryLevel);
  const isCharging = useDesktopStore((s) => s.isCharging);
  const wifiEnabled = useDesktopStore((s) => s.wifiEnabled);
  const bluetoothEnabled = useDesktopStore((s) => s.bluetoothEnabled);
  const focusMode = useDesktopStore((s) => s.focusMode);

  const { fullLabel } = formatMenuBarDateTime(now, {
    use24Hour,
    showSeconds,
    showWeekday,
    showDate,
    showClock,
    dateFormat,
  });

  return (
    <div className="space-y-4">
      <SettingsHeroCard
        iconId="menuBar"
        title="Menu Bar"
        subtitle="Customize clock formatting, date visibility, and which system status controls appear in the Menu Bar."
      />

      {/* Live Menu Bar Strip Preview */}
      <SettingsGroup title="Live Menu Bar Preview">
        <div className="px-3.5 py-3">
          <div className="h-8 px-3 rounded-[9px] bg-gradient-to-r from-[#243b55] via-[#34495e] to-[#2c3e50] text-white flex items-center justify-between text-[11.5px] shadow-inner">
            <span className="font-semibold opacity-90">System Settings</span>
            <div className="flex items-center gap-2">
              {showFocusMenu !== "never" && (
                <FocusMoonGlyph active={focusMode !== "off"} className="w-3 h-3 opacity-90" />
              )}
              {showWifiMenu && <WifiGlyph enabled={wifiEnabled} className="w-3.5 h-3" />}
              {showBluetoothMenu && (
                <BluetoothGlyph enabled={bluetoothEnabled} className="w-2.5 h-3" />
              )}
              {showBatteryMenu && (
                <span className="inline-flex items-center gap-1">
                  {showBatteryPercent && <span className="tabular-nums">{batteryLevel}%</span>}
                  <BatteryGlyph level={batteryLevel} charging={isCharging} className="w-5 h-2.5" />
                </span>
              )}
              {showSpotlightMenu && <SpotlightGlyph className="w-3 h-3" />}
              {showControlCenterMenu && <ControlCenterGlyph className="w-3.5 h-3" />}
              <span className="font-medium tabular-nums">
                {fullLabel || "Notification Center"}
              </span>
            </div>
          </div>
        </div>
      </SettingsGroup>

      <SettingsGroup title="Clock & Date">
        <SettingsToggleRow
          title="Show Clock"
          subtitle="Display live time in the Menu Bar"
          checked={showClock}
          onChange={() => setShowClock(!showClock)}
        />
        <SettingsToggleRow
          title="Use 24-Hour Clock"
          checked={use24Hour}
          onChange={() => setUse24Hour(!use24Hour)}
        />
        <SettingsToggleRow
          title="Show Seconds"
          checked={showSeconds}
          onChange={() => setShowSeconds(!showSeconds)}
        />
        <SettingsToggleRow
          title="Show Day of the Week"
          checked={showWeekday}
          onChange={() => setShowWeekday(!showWeekday)}
        />
        <SettingsToggleRow
          title="Show Date"
          checked={showDate}
          onChange={() => setShowDate(!showDate)}
        />
        <SettingsSelectRow
          title="Date Format"
          value={dateFormat}
          onChange={setDateFormat}
          options={[
            { value: "short", label: "Short (Dec 8)" },
            { value: "medium", label: "Medium (December 8)" },
            { value: "numeric", label: "Numeric (12/8)" },
          ]}
        />
      </SettingsGroup>

      <SettingsGroup title="Menu Bar Indicators">
        <SettingsToggleRow
          iconId="battery"
          title="Show Battery in Menu Bar"
          checked={showBatteryMenu}
          onChange={() => setShowBatteryMenu(!showBatteryMenu)}
        />
        <SettingsToggleRow
          title="Show Battery Percentage"
          checked={showBatteryPercent}
          disabled={!showBatteryMenu}
          onChange={() => setShowBatteryPercent(!showBatteryPercent)}
        />
        <SettingsToggleRow
          iconId="wifi"
          title="Show Wi-Fi"
          checked={showWifiMenu}
          onChange={() => setShowWifiMenu(!showWifiMenu)}
        />
        <SettingsToggleRow
          iconId="bluetooth"
          title="Show Bluetooth"
          checked={showBluetoothMenu}
          onChange={() => setShowBluetoothMenu(!showBluetoothMenu)}
        />
        <SettingsSelectRow
          iconId="focus"
          title="Focus"
          value={showFocusMenu}
          onChange={setShowFocusMenu}
          options={[
            { value: "always", label: "Always Show in Menu Bar" },
            { value: "active", label: "Show When Active" },
            { value: "never", label: "Don't Show in Menu Bar" },
          ]}
        />
        <SettingsToggleRow
          iconId="spotlight"
          title="Show Spotlight Search Icon"
          checked={showSpotlightMenu}
          onChange={() => setShowSpotlightMenu(!showSpotlightMenu)}
        />
        <SettingsToggleRow
          iconId="menuBar"
          title="Show Control Center Icon"
          checked={showControlCenterMenu}
          onChange={() => setShowControlCenterMenu(!showControlCenterMenu)}
        />
      </SettingsGroup>
    </div>
  );
}
