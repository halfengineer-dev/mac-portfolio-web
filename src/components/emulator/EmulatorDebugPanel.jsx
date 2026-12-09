import { Info, ShieldCheck, Smartphone, X } from "lucide-react";
import { deviceInfoAdapter } from "../../services/emulator/nativeAdapters";

export default function EmulatorDebugPanel({
  config,
  appState,
  onClose,
}) {
  if (!appState?.debugPanelOpen || !config) return null;

  const profileInfo = deviceInfoAdapter.getProfile(appState.deviceProfile);

  return (
    <aside
      aria-label="Preview Inspector"
      className="w-full sm:w-[250px] shrink-0 border-t sm:border-t-0 sm:border-l border-[var(--os-separator)] bg-black/[0.03] dark:bg-white/[0.035] p-3.5 overflow-y-auto os-scroll text-[11.5px] space-y-3"
    >
      <div className="flex items-center justify-between">
        <div className="flex items-center gap-1.5 font-semibold text-[12px]">
          <Info className="w-3.5 h-3.5 text-[#007aff]" />
          <span>Preview Inspector</span>
        </div>
        <button
          type="button"
          onClick={onClose}
          aria-label="Close Preview Inspector"
          className="p-1 rounded-md hover:bg-black/10 dark:hover:bg-white/10"
        >
          <X className="w-3.5 h-3.5" />
        </button>
      </div>

      <div className="rounded-xl border border-[var(--os-separator)] bg-white/50 dark:bg-black/25 p-2.5 space-y-1.5">
        <Row label="Application" value={config.displayName} />
        <Row label="Source" value={config.sourceProjectName} />
        <Row label="Runtime" value={config.runtimeType} />
        <Row label="Environment" value={`${config.environment} (demo)`} />
        <Row label="State" value={appState.bootPhase} />
        <Row label="Screen" value={appState.currentRouteLabel || "Home"} />
      </div>

      <div className="rounded-xl border border-[var(--os-separator)] bg-white/50 dark:bg-black/25 p-2.5 space-y-1.5">
        <div className="flex items-center gap-1.5 font-semibold text-[11px] opacity-80 mb-1">
          <Smartphone className="w-3 h-3" />
          <span>Device Profile</span>
        </div>
        <Row label="Model" value={profileInfo.model} />
        <Row label="OS" value={profileInfo.osVersion} />
        <Row label="Viewport" value={`${profileInfo.viewport.width}×${profileInfo.viewport.height}`} />
      </div>

      <div className="rounded-xl border border-emerald-500/25 bg-emerald-500/10 p-2.5 space-y-1">
        <div className="flex items-center gap-1.5 font-semibold text-[11px] text-emerald-700 dark:text-emerald-300">
          <ShieldCheck className="w-3.5 h-3.5" />
          <span>Safety Isolation Locks</span>
        </div>
        <Row label="Prod Writes" value="Blocked" />
        <Row label="Real Payments" value="Blocked" />
        <Row label="Real OTP" value="Blocked" />
        <Row label="Public Reports" value="Blocked" />
      </div>

      <div className="space-y-1">
        <div className="text-[10px] font-semibold uppercase tracking-wider opacity-55">
          Browser-Adapted Native Modules
        </div>
        <ul className="space-y-1 text-[10.5px] opacity-75 list-disc pl-4">
          {config.disabledNativeCapabilities.map((cap) => (
            <li key={cap}>{cap}</li>
          ))}
        </ul>
      </div>
    </aside>
  );
}

function Row({ label, value }) {
  return (
    <div className="flex items-center justify-between gap-2">
      <span className="opacity-60 shrink-0">{label}</span>
      <span className="font-medium truncate text-right">{value}</span>
    </div>
  );
}
