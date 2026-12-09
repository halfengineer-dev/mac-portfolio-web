import { useState } from "react";
import { Check, ChevronRight, Lock, Share2, Wifi } from "lucide-react";
import { useDesktopStore } from "../../../store/desktopStore";
import { OWNER_PROFILE, SIMULATED_WIFI_NETWORKS } from "../../../constants/systemData";
import { AirDropGlyph, BluetoothGlyph, WifiGlyph } from "../../ui/SystemIcons";
import SystemToggle from "../../ui/SystemToggle";

export default function ConnectivityControls() {
  const [expandedPane, setExpandedPane] = useState(null); // null | 'wifi' | 'bluetooth' | 'airdrop'
  const [shareFeedback, setShareFeedback] = useState("");

  const wifiEnabled = useDesktopStore((s) => s.wifiEnabled);
  const toggleWifi = useDesktopStore((s) => s.toggleWifi);
  const activeWifiNetwork = useDesktopStore((s) => s.activeWifiNetwork);
  const selectWifiNetwork = useDesktopStore((s) => s.selectWifiNetwork);

  const bluetoothEnabled = useDesktopStore((s) => s.bluetoothEnabled);
  const toggleBluetooth = useDesktopStore((s) => s.toggleBluetooth);
  const bluetoothDevices = useDesktopStore((s) => s.bluetoothDevices);
  const toggleBluetoothDevice = useDesktopStore((s) => s.toggleBluetoothDevice);

  const airdropMode = useDesktopStore((s) => s.airdropMode);
  const setAirdropMode = useDesktopStore((s) => s.setAirdropMode);
  const showToast = useDesktopStore((s) => s.showToast);

  const connectedDevicesCount = bluetoothDevices.filter((d) => d.connected).length;

  const handleSharePortfolio = async () => {
    const shareData = {
      title: `${OWNER_PROFILE.name} — Portfolio`,
      text: `${OWNER_PROFILE.name} (${OWNER_PROFILE.role})`,
      url: window.location.href,
    };
    try {
      if (navigator.share) {
        await navigator.share(shareData);
        setShareFeedback("Shared via system sheet");
      } else if (navigator.clipboard?.writeText) {
        await navigator.clipboard.writeText(window.location.href);
        setShareFeedback("Portfolio URL copied");
        showToast("AirDrop Share", "Portfolio URL copied to clipboard");
      }
    } catch {
      if (navigator.clipboard?.writeText) {
        navigator.clipboard.writeText(window.location.href).catch(() => {});
        setShareFeedback("Portfolio URL copied");
      }
    }
    setTimeout(() => setShareFeedback(""), 2400);
  };

  return (
    <div data-cc-tile className="os-widget-card rounded-[18px] p-3 space-y-1.5">
      {/* Wi-Fi Row */}
      <div className="flex items-center justify-between gap-2">
        <button
          type="button"
          onClick={toggleWifi}
          aria-pressed={wifiEnabled}
          className="flex items-center gap-2.5 flex-1 text-left rounded-[10px] p-1 hover:bg-black/5 dark:hover:bg-white/8"
        >
          <span
            className={`w-7 h-7 rounded-full flex items-center justify-center shrink-0 transition-colors ${
              wifiEnabled
                ? "bg-[#007aff] text-white"
                : "bg-black/10 dark:bg-white/15 opacity-70"
            }`}
          >
            <WifiGlyph enabled={wifiEnabled} className="w-3.5 h-3.5" />
          </span>
          <div className="min-w-0">
            <div className="text-[12.5px] font-semibold leading-tight">Wi-Fi</div>
            <div className="text-[11px] opacity-65 truncate">
              {wifiEnabled ? activeWifiNetwork : "Off"}
            </div>
          </div>
        </button>

        <button
          type="button"
          aria-label="Expand Wi-Fi networks"
          aria-expanded={expandedPane === "wifi"}
          onClick={() => setExpandedPane(expandedPane === "wifi" ? null : "wifi")}
          className="w-6 h-6 rounded-full flex items-center justify-center hover:bg-black/8 dark:hover:bg-white/12"
        >
          <ChevronRight
            className={`w-3.5 h-3.5 transition-transform ${
              expandedPane === "wifi" ? "rotate-90" : ""
            }`}
          />
        </button>
      </div>

      {expandedPane === "wifi" && (
        <div className="ml-2 pl-2 border-l border-[var(--os-separator)] space-y-1 py-1">
          <div className="flex items-center justify-between px-1.5 pb-1 text-[10.5px] opacity-65">
            <span>Simulated Wi-Fi Networks</span>
            <SystemToggle
              checked={wifiEnabled}
              onChange={toggleWifi}
              label="Simulated Wi-Fi"
              size="sm"
            />
          </div>
          {SIMULATED_WIFI_NETWORKS.map((net) => {
            const active = wifiEnabled && activeWifiNetwork === net.name;
            return (
              <button
                key={net.id}
                type="button"
                onClick={() => selectWifiNetwork(net.name)}
                className="w-full flex items-center justify-between px-2 py-1 rounded-[7px] hover:bg-black/7 dark:hover:bg-white/10 text-[11.5px]"
              >
                <span className="flex items-center gap-1.5 truncate">
                  <Wifi className="w-3 h-3 opacity-75" />
                  <span className="truncate">{net.name}</span>
                </span>
                <span className="flex items-center gap-1 shrink-0">
                  {net.secured && <Lock className="w-2.5 h-2.5 opacity-55" />}
                  {active && <Check className="w-3 h-3 text-[#007aff]" />}
                </span>
              </button>
            );
          })}
        </div>
      )}

      {/* Bluetooth Row */}
      <div className="flex items-center justify-between gap-2">
        <button
          type="button"
          onClick={toggleBluetooth}
          aria-pressed={bluetoothEnabled}
          className="flex items-center gap-2.5 flex-1 text-left rounded-[10px] p-1 hover:bg-black/5 dark:hover:bg-white/8"
        >
          <span
            className={`w-7 h-7 rounded-full flex items-center justify-center shrink-0 transition-colors ${
              bluetoothEnabled
                ? "bg-[#007aff] text-white"
                : "bg-black/10 dark:bg-white/15 opacity-70"
            }`}
          >
            <BluetoothGlyph enabled={bluetoothEnabled} className="w-3.5 h-3.5" />
          </span>
          <div className="min-w-0">
            <div className="text-[12.5px] font-semibold leading-tight">Bluetooth</div>
            <div className="text-[11px] opacity-65 truncate">
              {bluetoothEnabled
                ? connectedDevicesCount > 0
                  ? `${connectedDevicesCount} Connected`
                  : "On"
                : "Off"}
            </div>
          </div>
        </button>

        <button
          type="button"
          aria-label="Expand Bluetooth devices"
          aria-expanded={expandedPane === "bluetooth"}
          onClick={() =>
            setExpandedPane(expandedPane === "bluetooth" ? null : "bluetooth")
          }
          className="w-6 h-6 rounded-full flex items-center justify-center hover:bg-black/8 dark:hover:bg-white/12"
        >
          <ChevronRight
            className={`w-3.5 h-3.5 transition-transform ${
              expandedPane === "bluetooth" ? "rotate-90" : ""
            }`}
          />
        </button>
      </div>

      {expandedPane === "bluetooth" && (
        <div className="ml-2 pl-2 border-l border-[var(--os-separator)] space-y-1 py-1">
          <div className="flex items-center justify-between px-1.5 pb-1 text-[10.5px] opacity-65">
            <span>Simulated Devices</span>
            <SystemToggle
              checked={bluetoothEnabled}
              onChange={toggleBluetooth}
              label="Simulated Bluetooth"
              size="sm"
            />
          </div>
          {bluetoothDevices.map((dev) => (
            <button
              key={dev.id}
              type="button"
              onClick={() => toggleBluetoothDevice(dev.id)}
              className="w-full flex items-center justify-between px-2 py-1 rounded-[7px] hover:bg-black/7 dark:hover:bg-white/10 text-[11.5px]"
            >
              <span className="truncate">{dev.name}</span>
              <span
                className={`text-[10px] font-medium px-1.5 py-0.5 rounded-full ${
                  bluetoothEnabled && dev.connected
                    ? "bg-[#007aff] text-white"
                    : "bg-black/8 dark:bg-white/12 opacity-70"
                }`}
              >
                {bluetoothEnabled && dev.connected ? "Connected" : "Connect"}
              </span>
            </button>
          ))}
        </div>
      )}

      {/* AirDrop Row */}
      <div className="flex items-center justify-between gap-2">
        <button
          type="button"
          onClick={() =>
            setExpandedPane(expandedPane === "airdrop" ? null : "airdrop")
          }
          aria-expanded={expandedPane === "airdrop"}
          className="flex items-center gap-2.5 flex-1 text-left rounded-[10px] p-1 hover:bg-black/5 dark:hover:bg-white/8"
        >
          <span
            className={`w-7 h-7 rounded-full flex items-center justify-center shrink-0 transition-colors ${
              airdropMode !== "off"
                ? "bg-[#007aff] text-white"
                : "bg-black/10 dark:bg-white/15 opacity-70"
            }`}
          >
            <AirDropGlyph className="w-4 h-4" />
          </span>
          <div className="min-w-0">
            <div className="text-[12.5px] font-semibold leading-tight">AirDrop</div>
            <div className="text-[11px] opacity-65 truncate">
              {airdropMode === "everyone"
                ? "Everyone"
                : airdropMode === "contacts"
                ? "Contacts Only"
                : "Receiving Off"}
            </div>
          </div>
        </button>

        <button
          type="button"
          onClick={handleSharePortfolio}
          title="Share Portfolio Link"
          aria-label="Share Portfolio Link"
          className="px-2 py-1 rounded-full bg-black/8 dark:bg-white/12 hover:bg-black/15 dark:hover:bg-white/20 text-[10.5px] font-medium flex items-center gap-1"
        >
          <Share2 className="w-3 h-3" />
          <span>Share</span>
        </button>
      </div>

      {expandedPane === "airdrop" && (
        <div className="ml-2 pl-2 border-l border-[var(--os-separator)] space-y-1 py-1">
          {[
            { id: "off", label: "Receiving Off" },
            { id: "contacts", label: "Contacts Only" },
            { id: "everyone", label: "Everyone" },
          ].map((opt) => (
            <button
              key={opt.id}
              type="button"
              onClick={() => setAirdropMode(opt.id)}
              className="w-full flex items-center justify-between px-2 py-1 rounded-[7px] hover:bg-black/7 dark:hover:bg-white/10 text-[11.5px]"
            >
              <span>{opt.label}</span>
              {airdropMode === opt.id && <Check className="w-3 h-3 text-[#007aff]" />}
            </button>
          ))}
        </div>
      )}

      {shareFeedback && (
        <div className="text-[11px] text-[#007aff] font-medium px-1.5 pt-0.5">
          {shareFeedback}
        </div>
      )}
    </div>
  );
}
