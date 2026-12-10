import { useEffect, useRef } from "react";
import { Briefcase, Check, Lock, Wifi } from "lucide-react";
import { useDesktopStore } from "../../../store/desktopStore";
import { useCmsStore } from "../../../store/cmsStore";
import { SIMULATED_WIFI_NETWORKS } from "../../../constants/systemData";
import { animateMenuOpen } from "../../../animations/menuAnimations";
import SystemToggle from "../../ui/SystemToggle";
import {
  BatteryGlyph,
  BluetoothGlyph,
  ControlCenterGlyph,
  FocusMoonGlyph,
  SpotlightGlyph,
  WifiGlyph,
} from "../../ui/SystemIcons";

function StatusPopover({ children, label }) {
  const ref = useRef(null);
  useEffect(() => {
    const el = ref.current;
    const tween = animateMenuOpen(el);
    return () => {
      tween?.kill();
    };
  }, []);

  return (
    <div
      ref={ref}
      role="dialog"
      aria-label={label}
      className="tahoe-glass-elevated absolute top-[calc(100%+8px)] right-0 w-[274px] rounded-[18px] p-3 text-[12.5px] z-[9150] select-none"
    >
      {children}
    </div>
  );
}

export default function StatusIcons() {
  const activeMenu = useDesktopStore((s) => s.activeMenu);
  const toggleMenu = useDesktopStore((s) => s.toggleMenu);
  const closeAllMenus = useDesktopStore((s) => s.closeAllMenus);

  const isControlCenterOpen = useDesktopStore((s) => s.isControlCenterOpen);
  const toggleControlCenter = useDesktopStore((s) => s.toggleControlCenter);
  const isSpotlightOpen = useDesktopStore((s) => s.isSpotlightOpen);
  const toggleSpotlight = useDesktopStore((s) => s.toggleSpotlight);

  const focusMode = useDesktopStore((s) => s.focusMode);
  const setFocusMode = useDesktopStore((s) => s.setFocusMode);
  const focusShowInMenuBar = useDesktopStore((s) => s.focusShowInMenuBar);
  const showFocusMenu = useDesktopStore((s) => s.showFocusMenu);

  const wifiEnabled = useDesktopStore((s) => s.wifiEnabled);
  const toggleWifi = useDesktopStore((s) => s.toggleWifi);
  const activeWifiNetwork = useDesktopStore((s) => s.activeWifiNetwork);
  const selectWifiNetwork = useDesktopStore((s) => s.selectWifiNetwork);
  const showWifiMenu = useDesktopStore((s) => s.showWifiMenu);

  const bluetoothEnabled = useDesktopStore((s) => s.bluetoothEnabled);
  const toggleBluetooth = useDesktopStore((s) => s.toggleBluetooth);
  const bluetoothDevices = useDesktopStore((s) => s.bluetoothDevices);
  const toggleBluetoothDevice = useDesktopStore((s) => s.toggleBluetoothDevice);
  const showBluetoothMenu = useDesktopStore((s) => s.showBluetoothMenu);

  const batteryLevel = useDesktopStore((s) => s.batteryLevel);
  const isCharging = useDesktopStore((s) => s.isCharging);
  const showBatteryPercent = useDesktopStore((s) => s.showBatteryPercent);
  const setShowBatteryPercent = useDesktopStore((s) => s.setShowBatteryPercent);
  const showBatteryMenu = useDesktopStore((s) => s.showBatteryMenu);
  const showSpotlightMenu = useDesktopStore((s) => s.showSpotlightMenu);
  const showControlCenterMenu = useDesktopStore((s) => s.showControlCenterMenu);

  const openWindow = useDesktopStore((s) => s.openWindow);
  const recruiterModeOpen = useDesktopStore((s) => s.recruiterModeOpen);
  const enterRecruiterMode = useDesktopStore((s) => s.enterRecruiterMode);
  const exitRecruiterMode = useDesktopStore((s) => s.exitRecruiterMode);
  const cmsData = useCmsStore((s) => s.data);
  const isPreviewMode = useCmsStore((s) => s.isPreviewMode);
  const recruiterEnabled = cmsData?.recruiterMode?.enabled !== false || isPreviewMode;

  const triggerClass = (isActive) =>
    `relative flex items-center justify-center h-[22px] px-[7px] rounded-[7px] transition-colors duration-150 focus-visible:outline-2 focus-visible:outline-[var(--accent-primary)] ${
      isActive ? "bg-[var(--menubar-active)]" : "hover:bg-[var(--menubar-hover)]"
    }`;

  const showFocusIcon =
    focusShowInMenuBar !== false &&
    showFocusMenu !== "never" &&
    (showFocusMenu === "always" || focusMode !== "off");

  return (
    <div className="flex items-center gap-[2px]">
      {/* Recruiter Mode Status Bar Toggle */}
      {recruiterEnabled && (
        <button
          type="button"
          role="switch"
          aria-checked={Boolean(recruiterModeOpen)}
          aria-label={recruiterModeOpen ? "Exit Recruiter Mode" : "Open Recruiter Mode"}
          title="Toggle Recruiter Mode (⌥⇧R)"
          onClick={() => {
            if (recruiterModeOpen) {
              exitRecruiterMode();
            } else {
              enterRecruiterMode({ source: "status-bar" });
            }
          }}
          className={`h-[22px] px-2 rounded-full flex items-center gap-1.5 text-[11.5px] font-semibold tracking-tight transition-colors duration-150 mr-1 cursor-pointer focus-visible:outline-2 focus-visible:outline-[var(--accent-primary)] ${
            recruiterModeOpen
              ? "bg-[var(--accent-primary)] text-white shadow-xs"
              : "bg-[var(--menubar-pill-bg)] hover:bg-[var(--menubar-pill-hover)] border border-[var(--menubar-pill-border)]"
          }`}
        >
          <Briefcase className="w-[12px] h-[12px] shrink-0" />
          <span className="hidden md:inline">Recruiter Mode</span>
        </button>
      )}

      {/* Focus / Do Not Disturb */}
      {showFocusIcon && (
        <div className="relative">
          <button
            type="button"
            onClick={() => toggleMenu("status-focus")}
            aria-label="Focus mode"
            aria-expanded={activeMenu === "status-focus"}
            title={focusMode === "off" ? "Focus: Off" : `Focus: ${focusMode.toUpperCase()}`}
            className={triggerClass(activeMenu === "status-focus")}
          >
            <FocusMoonGlyph
              active={focusMode !== "off"}
              className={`w-[13px] h-[13px] ${
                focusMode !== "off" ? "text-[#7c5cff]" : "opacity-85"
              }`}
            />
          </button>

          {activeMenu === "status-focus" && (
            <StatusPopover label="Focus Modes">
              <div className="flex items-center justify-between mb-2">
                <span className="font-semibold text-[13px]">Focus</span>
                <span className="text-[11px] opacity-60">
                  {focusMode === "off" ? "Off" : "Active"}
                </span>
              </div>
              <div className="space-y-1">
                {[
                  { id: "dnd", label: "Do Not Disturb", desc: "Silences toast alerts" },
                  { id: "work", label: "Deep Work", desc: "Minimal distractions" },
                  { id: "personal", label: "Personal", desc: "Balanced personal alerts" },
                  { id: "sleep", label: "Sleep", desc: "Quiet overnight mode" },
                  { id: "coding", label: "Coding Flow", desc: "Shipping mode" },
                ].map((mode) => {
                  const active = focusMode === mode.id;
                  return (
                    <button
                      key={mode.id}
                      type="button"
                      onClick={() => setFocusMode(mode.id)}
                      className={`w-full flex items-center justify-between px-2.5 py-2 rounded-[8px] text-left transition-colors ${
                        active
                          ? "bg-[#5e5ce6]/20 text-[#5e5ce6] dark:text-[#9c9aff]"
                          : "hover:bg-black/5 dark:hover:bg-white/10"
                      }`}
                    >
                      <div>
                        <div className="font-medium text-[12.5px]">{mode.label}</div>
                        <div className="text-[11px] opacity-65">{mode.desc}</div>
                      </div>
                      {active && <Check className="w-3.5 h-3.5" />}
                    </button>
                  );
                })}
              </div>
            </StatusPopover>
          )}
        </div>
      )}

      {/* Wi-Fi (hidden on narrow mobile, still accessible inside Control Center) */}
      {showWifiMenu && (
      <div className="relative hidden sm:block">
        <button
          type="button"
          onClick={() => toggleMenu("status-wifi")}
          aria-label="Wi-Fi settings"
          aria-expanded={activeMenu === "status-wifi"}
          title={wifiEnabled ? `Wi-Fi: ${activeWifiNetwork}` : "Wi-Fi: Off"}
          className={triggerClass(activeMenu === "status-wifi")}
        >
          <WifiGlyph enabled={wifiEnabled} className="w-[15px] h-[13px]" />
        </button>

        {activeMenu === "status-wifi" && (
          <StatusPopover label="Wi-Fi">
            <div className="flex items-center justify-between pb-2.5 mb-2 border-b border-[var(--os-separator)]">
              <div className="flex items-center gap-2">
                <span className="font-semibold text-[13px]">Wi-Fi</span>
                <span className="text-[10px] px-1.5 py-0.5 rounded bg-black/8 dark:bg-white/10 opacity-65">
                  Simulated
                </span>
              </div>
              <SystemToggle
                checked={wifiEnabled}
                onChange={toggleWifi}
                label="Toggle simulated Wi-Fi"
                size="sm"
              />
            </div>

            {wifiEnabled ? (
              <div className="space-y-1">
                <div className="text-[11px] font-medium opacity-55 px-1 pb-0.5">
                  Known Networks
                </div>
                {SIMULATED_WIFI_NETWORKS.map((net) => {
                  const isConnected = activeWifiNetwork === net.name;
                  return (
                    <button
                      key={net.id}
                      type="button"
                      onClick={() => selectWifiNetwork(net.name)}
                      className="w-full flex items-center justify-between px-2 py-1.5 rounded-[7px] hover:bg-black/6 dark:hover:bg-white/10 text-left"
                    >
                      <div className="flex items-center gap-2 min-w-0">
                        <span
                          className={`w-5 h-5 rounded-full flex items-center justify-center ${
                            isConnected
                              ? "bg-[#007aff] text-white"
                              : "bg-black/8 dark:bg-white/12 opacity-75"
                          }`}
                        >
                          <Wifi className="w-3 h-3" />
                        </span>
                        <span className="truncate font-medium">{net.name}</span>
                      </div>
                      <div className="flex items-center gap-1.5 opacity-60 shrink-0">
                        {net.secured && <Lock className="w-3 h-3" />}
                        {isConnected && <Check className="w-3.5 h-3.5 text-[#007aff]" />}
                      </div>
                    </button>
                  );
                })}
              </div>
            ) : (
              <p className="text-[12px] opacity-60 py-2">
                Simulated Wi-Fi is turned off. Toggle on to view demo networks.
              </p>
            )}
          </StatusPopover>
        )}
      </div>
      )}

      {/* Bluetooth (hidden on mobile, accessible in Control Center) */}
      {showBluetoothMenu && (
      <div className="relative hidden md:block">
        <button
          type="button"
          onClick={() => toggleMenu("status-bluetooth")}
          aria-label="Bluetooth settings"
          aria-expanded={activeMenu === "status-bluetooth"}
          title={bluetoothEnabled ? "Bluetooth: On" : "Bluetooth: Off"}
          className={triggerClass(activeMenu === "status-bluetooth")}
        >
          <BluetoothGlyph enabled={bluetoothEnabled} className="w-[12px] h-[13px]" />
        </button>

        {activeMenu === "status-bluetooth" && (
          <StatusPopover label="Bluetooth">
            <div className="flex items-center justify-between pb-2.5 mb-2 border-b border-[var(--os-separator)]">
              <div className="flex items-center gap-2">
                <span className="font-semibold text-[13px]">Bluetooth</span>
                <span className="text-[10px] px-1.5 py-0.5 rounded bg-black/8 dark:bg-white/10 opacity-65">
                  Simulated
                </span>
              </div>
              <SystemToggle
                checked={bluetoothEnabled}
                onChange={toggleBluetooth}
                label="Toggle simulated Bluetooth"
                size="sm"
              />
            </div>

            {bluetoothEnabled ? (
              <div className="space-y-1">
                <div className="text-[11px] font-medium opacity-55 px-1 pb-0.5">
                  My Devices
                </div>
                {bluetoothDevices.map((dev) => (
                  <button
                    key={dev.id}
                    type="button"
                    onClick={() => toggleBluetoothDevice(dev.id)}
                    className="w-full flex items-center justify-between px-2 py-1.5 rounded-[7px] hover:bg-black/6 dark:hover:bg-white/10 text-left"
                  >
                    <div className="min-w-0">
                      <div className="font-medium truncate">{dev.name}</div>
                      <div className="text-[10.5px] opacity-60">
                        {dev.connected ? `Connected · ${dev.battery}%` : "Not Connected"}
                      </div>
                    </div>
                    <span
                      className={`text-[10.5px] font-medium px-2 py-0.5 rounded-full ${
                        dev.connected
                          ? "bg-[#007aff] text-white"
                          : "bg-black/8 dark:bg-white/10 opacity-75"
                      }`}
                    >
                      {dev.connected ? "On" : "Connect"}
                    </span>
                  </button>
                ))}
              </div>
            ) : (
              <p className="text-[12px] opacity-60 py-2">
                Simulated Bluetooth is off.
              </p>
            )}
          </StatusPopover>
        )}
      </div>
      )}

      {/* Battery */}
      {showBatteryMenu && (
      <div className="relative hidden sm:block">
        <button
          type="button"
          onClick={() => toggleMenu("status-battery")}
          aria-label={`Battery ${batteryLevel}%`}
          aria-expanded={activeMenu === "status-battery"}
          className={`${triggerClass(activeMenu === "status-battery")} gap-1`}
        >
          {showBatteryPercent && (
            <span className="text-[11.5px] font-medium tabular-nums tracking-tight">
              {batteryLevel}%
            </span>
          )}
          <BatteryGlyph level={batteryLevel} charging={isCharging} className="w-[22px] h-[12px]" />
        </button>

        {activeMenu === "status-battery" && (
          <StatusPopover label="Battery">
            <div className="flex items-center justify-between mb-1">
              <span className="font-semibold text-[13px]">Battery</span>
              <span className="font-semibold tabular-nums">{batteryLevel}%</span>
            </div>
            <p className="text-[11.5px] opacity-65 mb-2.5">
              Power Source: {isCharging ? "Power Adapter · Fully Charged Soon" : "Battery"}
            </p>
            <div className="pt-2 border-t border-[var(--os-separator)] flex items-center justify-between">
              <span className="text-[12px]">Show Percentage</span>
              <SystemToggle
                checked={showBatteryPercent}
                onChange={() => setShowBatteryPercent(!showBatteryPercent)}
                label="Show battery percentage in menu bar"
                size="sm"
              />
            </div>
            <button
              type="button"
              onClick={() => {
                closeAllMenus();
                openWindow("systemSettings", null, { settingsTab: "battery" });
              }}
              className="mt-2 w-full text-left px-2 py-1.5 rounded-[6px] hover:bg-[var(--os-menu-highlight)] hover:text-white text-[12px]"
            >
              Battery Settings...
            </button>
          </StatusPopover>
        )}
      </div>
      )}

      {/* Spotlight Search */}
      {showSpotlightMenu && (
        <button
          type="button"
          onClick={toggleSpotlight}
          aria-label="Spotlight Search"
          aria-expanded={isSpotlightOpen}
          title="Spotlight Search (⌘K)"
          className={triggerClass(isSpotlightOpen)}
        >
          <SpotlightGlyph className="w-[13.5px] h-[13.5px]" />
        </button>
      )}

      {/* Control Center */}
      {showControlCenterMenu && (
        <button
          type="button"
          onClick={toggleControlCenter}
          aria-label="Control Center"
          aria-expanded={isControlCenterOpen}
          title="Control Center"
          className={triggerClass(isControlCenterOpen)}
        >
          <ControlCenterGlyph className="w-[15px] h-[13.5px]" />
        </button>
      )}
    </div>
  );
}
