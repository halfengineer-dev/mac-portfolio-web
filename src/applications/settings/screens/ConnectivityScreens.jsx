import { useEffect, useState } from "react";
import { Check, Lock, RefreshCw, Wifi } from "lucide-react";
import { SIMULATED_WIFI_NETWORKS } from "../../../constants/systemData";
import { useDesktopStore } from "../../../store/desktopStore";
import {
  SettingsGroup,
  SettingsHeroCard,
  SettingsInfoBanner,
  SettingsRow,
  SettingsSelectRow,
  SettingsToggleRow,
} from "../components/SettingsPrimitives";

export function WifiScreen() {
  const wifiEnabled = useDesktopStore((s) => s.wifiEnabled);
  const toggleWifi = useDesktopStore((s) => s.toggleWifi);
  const activeWifiNetwork = useDesktopStore((s) => s.activeWifiNetwork);
  const selectWifiNetwork = useDesktopStore((s) => s.selectWifiNetwork);
  const customWifiName = useDesktopStore((s) => s.customWifiName);
  const setCustomWifiName = useDesktopStore((s) => s.setCustomWifiName);
  const [draftName, setDraftName] = useState(customWifiName || "");

  return (
    <div className="space-y-4">
      <SettingsHeroCard
        iconId="wifi"
        title="Wi-Fi"
        subtitle="Manage simulated wireless networks synced with the Menu Bar and Control Center."
        badge="Simulated"
      />

      <SettingsGroup>
        <SettingsToggleRow
          iconId="wifi"
          title="Wi-Fi (Simulated)"
          subtitle={wifiEnabled ? `Connected to ${activeWifiNetwork}` : "Wi-Fi is turned off"}
          checked={wifiEnabled}
          onChange={toggleWifi}
        />
      </SettingsGroup>

      {wifiEnabled && (
        <>
          <SettingsGroup title="Known Networks">
            {SIMULATED_WIFI_NETWORKS.map((net) => {
              const active = activeWifiNetwork === net.name;
              return (
                <SettingsRow
                  key={net.id}
                  title={net.name}
                  subtitle={`${net.band} · Signal ${net.strength}/3`}
                  onClick={() => selectWifiNetwork(net.name)}
                  right={
                    <div className="flex items-center gap-2 text-[var(--text-secondary)]">
                      {net.secured && <Lock className="w-3.5 h-3.5" />}
                      <Wifi className="w-4 h-4" />
                      {active && <Check className="w-4 h-4 text-[var(--accent-primary)]" />}
                    </div>
                  }
                />
              );
            })}
          </SettingsGroup>

          <SettingsGroup title="Custom Display Network Name">
            <div className="p-3.5 flex items-center gap-2">
              <input
                type="text"
                value={draftName}
                onChange={(e) => setDraftName(e.target.value)}
                placeholder="e.g. Studio-Gigabit-6E"
                aria-label="Custom simulated Wi-Fi network name"
                className="flex-1 h-8 px-3 rounded-[8px] text-[12.5px] bg-black/[0.05] dark:bg-white/[0.08] border border-[var(--os-separator)] outline-none focus:ring-2 focus:ring-[var(--accent-primary)]"
              />
              <button
                type="button"
                onClick={() => setCustomWifiName(draftName.trim())}
                className="h-8 px-3 rounded-[8px] bg-[var(--accent-primary)] text-white text-[12px] font-medium hover:brightness-110"
              >
                Apply
              </button>
            </div>
          </SettingsGroup>
        </>
      )}

      <SettingsInfoBanner title="Portfolio Simulation Notice">
        This panel updates the simulated Menu Bar and Control Center network indicator only. It
        never alters your device&apos;s real Wi-Fi hardware or OS network settings.
      </SettingsInfoBanner>
    </div>
  );
}

export function BluetoothScreen() {
  const bluetoothEnabled = useDesktopStore((s) => s.bluetoothEnabled);
  const toggleBluetooth = useDesktopStore((s) => s.toggleBluetooth);
  const bluetoothDevices = useDesktopStore((s) => s.bluetoothDevices);
  const toggleBluetoothDevice = useDesktopStore((s) => s.toggleBluetoothDevice);
  const [scanning, setScanning] = useState(false);

  const handleScan = () => {
    setScanning(true);
    setTimeout(() => setScanning(false), 900);
  };

  return (
    <div className="space-y-4">
      <SettingsHeroCard
        iconId="bluetooth"
        title="Bluetooth"
        subtitle="Connect or disconnect simulated portfolio peripherals synced with Control Center."
        badge="Simulated"
      />

      <SettingsGroup>
        <SettingsToggleRow
          iconId="bluetooth"
          title="Bluetooth (Simulated)"
          subtitle={
            bluetoothEnabled
              ? `${bluetoothDevices.filter((d) => d.connected).length} devices connected`
              : "Bluetooth is turned off"
          }
          checked={bluetoothEnabled}
          onChange={toggleBluetooth}
        />
        <SettingsRow
          title="Discover Simulated Devices"
          right={
            <button
              type="button"
              onClick={handleScan}
              disabled={!bluetoothEnabled || scanning}
              className="px-3 py-1 rounded-[7px] bg-black/[0.06] dark:bg-white/[0.1] text-[12px] font-medium inline-flex items-center gap-1.5 disabled:opacity-45"
            >
              <RefreshCw className={`w-3.5 h-3.5 ${scanning ? "animate-spin" : ""}`} />
              <span>{scanning ? "Scanning..." : "Scan"}</span>
            </button>
          }
        />
      </SettingsGroup>

      <SettingsGroup title="My Devices (Simulated)">
        {bluetoothDevices.map((dev) => {
          const isConnected = bluetoothEnabled && dev.connected;
          return (
            <SettingsRow
              key={dev.id}
              title={dev.name}
              subtitle={
                isConnected
                  ? `Connected · Battery ${dev.battery}%`
                  : bluetoothEnabled
                  ? `Not Connected · ${dev.type}`
                  : "Bluetooth Off"
              }
              right={
                <button
                  type="button"
                  disabled={!bluetoothEnabled}
                  onClick={() => toggleBluetoothDevice(dev.id)}
                  className={`px-3 py-1 rounded-[7px] text-[11.5px] font-medium transition-colors disabled:opacity-40 ${
                    isConnected
                      ? "bg-[var(--accent-primary)] text-white"
                      : "bg-black/[0.06] dark:bg-white/[0.1] hover:bg-black/[0.12]"
                  }`}
                >
                  {isConnected ? "Disconnect" : "Connect"}
                </button>
              }
            />
          );
        })}
      </SettingsGroup>

      <SettingsInfoBanner title="Simulated Accessories">
        Virtual peripherals are part of the desktop simulation and do not pair with physical
        Bluetooth hardware.
      </SettingsInfoBanner>
    </div>
  );
}

export function NetworkScreen({ onNavigate }) {
  const wifiEnabled = useDesktopStore((s) => s.wifiEnabled);
  const activeWifiNetwork = useDesktopStore((s) => s.activeWifiNetwork);
  const vpnConnected = useDesktopStore((s) => s.vpnConnected);

  const [online, setOnline] = useState(
    typeof navigator !== "undefined" ? navigator.onLine : true
  );

  useEffect(() => {
    const onUp = () => setOnline(true);
    const onDown = () => setOnline(false);
    window.addEventListener("online", onUp);
    window.addEventListener("offline", onDown);
    return () => {
      window.removeEventListener("online", onUp);
      window.removeEventListener("offline", onDown);
    };
  }, []);

  const conn =
    typeof navigator !== "undefined"
      ? navigator.connection || navigator.mozConnection || navigator.webkitConnection
      : null;

  return (
    <div className="space-y-4">
      <SettingsHeroCard
        iconId="network"
        title="Network"
        subtitle="Browser connectivity telemetry alongside simulated desktop network interfaces."
      />

      <SettingsGroup title="Browser Connectivity (Live)">
        <SettingsRow
          title="Internet Status"
          right={
            <span
              className={`text-[12px] font-semibold ${
                online ? "text-[#30d158]" : "text-[#ff453a]"
              }`}
            >
              {online ? "Connected" : "Offline"}
            </span>
          }
        />
        {conn?.effectiveType && (
          <SettingsRow
            title="Effective Connection Type"
            right={
              <span className="text-[12px] uppercase text-[var(--text-secondary)]">
                {conn.effectiveType}
              </span>
            }
          />
        )}
        {typeof conn?.downlink === "number" && (
          <SettingsRow
            title="Estimated Downlink"
            right={
              <span className="text-[12px] tabular-nums text-[var(--text-secondary)]">
                ~{conn.downlink} Mbps
              </span>
            }
          />
        )}
        {typeof conn?.rtt === "number" && (
          <SettingsRow
            title="Round-Trip Latency (RTT)"
            right={
              <span className="text-[12px] tabular-nums text-[var(--text-secondary)]">
                {conn.rtt} ms
              </span>
            }
          />
        )}
      </SettingsGroup>

      <SettingsGroup title="Simulated Desktop Services">
        <SettingsRow
          iconId="wifi"
          title="Wi-Fi Interface"
          subtitle={wifiEnabled ? activeWifiNetwork : "Off"}
          onClick={() => onNavigate("wifi")}
          right={
            <span
              className={`text-[12px] font-medium ${
                wifiEnabled ? "text-[#30d158]" : "text-[var(--text-secondary)]"
              }`}
            >
              {wifiEnabled ? "Active" : "Inactive"}
            </span>
          }
        />
        <SettingsRow
          iconId="vpn"
          title="VPN Tunnel"
          subtitle="Portfolio Dev WireGuard (Simulated)"
          onClick={() => onNavigate("vpn")}
          right={
            <span className="text-[12px] text-[var(--text-secondary)]">
              {vpnConnected ? "Connected" : "Disconnected"}
            </span>
          }
        />
      </SettingsGroup>
    </div>
  );
}

export function VpnScreen() {
  const vpnConnected = useDesktopStore((s) => s.vpnConnected);
  const setVpnConnected = useDesktopStore((s) => s.setVpnConnected);
  const vpnProfile = useDesktopStore((s) => s.vpnProfile);
  const setVpnProfile = useDesktopStore((s) => s.setVpnProfile);

  return (
    <div className="space-y-4">
      <SettingsHeroCard
        iconId="vpn"
        title="VPN"
        subtitle="Simulated encrypted tunnel configuration for portfolio demonstration."
        badge="Simulated"
      />

      <SettingsGroup>
        <SettingsToggleRow
          iconId="vpn"
          title="Simulated Portfolio Tunnel"
          subtitle={vpnConnected ? `Connected · ${vpnProfile}` : "Disconnected"}
          checked={vpnConnected}
          onChange={() => setVpnConnected(!vpnConnected)}
        />
        <SettingsSelectRow
          title="Configuration Profile"
          value={vpnProfile}
          onChange={setVpnProfile}
          options={[
            { value: "WireGuard · Portfolio Dev Tunnel", label: "WireGuard · Portfolio Dev Tunnel" },
            { value: "Tailscale · Sandbox Mesh", label: "Tailscale · Sandbox Mesh" },
          ]}
        />
      </SettingsGroup>

      <SettingsInfoBanner title="Simulated VPN Notice">
        Toggling this switch updates the simulated desktop state only. No real VPN connection or
        traffic routing is established in your browser.
      </SettingsInfoBanner>
    </div>
  );
}

export function BatteryScreen() {
  const batteryLevel = useDesktopStore((s) => s.batteryLevel);
  const isCharging = useDesktopStore((s) => s.isCharging);
  const showBatteryPercent = useDesktopStore((s) => s.showBatteryPercent);
  const setShowBatteryPercent = useDesktopStore((s) => s.setShowBatteryPercent);
  const showBatteryMenu = useDesktopStore((s) => s.showBatteryMenu);
  const setShowBatteryMenu = useDesktopStore((s) => s.setShowBatteryMenu);

  const [browserBattery, setBrowserBattery] = useState(null);

  useEffect(() => {
    let mounted = true;
    if (typeof navigator !== "undefined" && typeof navigator.getBattery === "function") {
      navigator
        .getBattery()
        .then((bat) => {
          if (!mounted || !bat) return;
          setBrowserBattery({
            level: Math.round(bat.level * 100),
            charging: bat.charging,
          });
        })
        .catch(() => {});
    }
    return () => {
      mounted = false;
    };
  }, []);

  return (
    <div className="space-y-4">
      <SettingsHeroCard
        iconId="battery"
        title="Battery"
        subtitle="Configure the Menu Bar battery indicator and inspect available browser power state."
      />

      <SettingsGroup title="Simulated Portfolio Power">
        <SettingsRow
          iconId="battery"
          title="Simulated Battery Level"
          subtitle={isCharging ? "Power Adapter Connected" : "On Battery"}
          right={<span className="text-[14px] font-bold tabular-nums">{batteryLevel}%</span>}
        />
        <div className="px-3.5 py-3">
          <div className="h-3 rounded-full bg-black/10 dark:bg-white/10 overflow-hidden">
            <div
              className="h-full bg-[#30d158] rounded-full transition-all"
              style={{ width: `${batteryLevel}%` }}
            />
          </div>
        </div>
      </SettingsGroup>

      <SettingsGroup title="Menu Bar Options">
        <SettingsToggleRow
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
      </SettingsGroup>

      {browserBattery && (
        <SettingsGroup title="Browser Battery API (Read-Only)">
          <SettingsRow
            title="Device Reported Level"
            subtitle={browserBattery.charging ? "Charging" : "Discharging"}
            right={
              <span className="text-[12.5px] font-semibold tabular-nums">
                {browserBattery.level}%
              </span>
            }
          />
        </SettingsGroup>
      )}
    </div>
  );
}
