import { AlertTriangle, ChevronRight, Info, X } from "lucide-react";
import { useDesktopStore } from "../../../store/desktopStore.js";
import { formatTimeInTimezone } from "../services/weatherMapper.js";

function severityBadgeClass(severity) {
  if (severity === "Extreme") return "bg-rose-500/30 text-rose-200 border-rose-400/50";
  if (severity === "Severe") return "bg-orange-500/30 text-orange-200 border-orange-400/50";
  if (severity === "Moderate") return "bg-amber-500/25 text-amber-200 border-amber-400/40";
  return "bg-sky-500/25 text-sky-200 border-sky-400/40";
}

export function WeatherAlertBanner({ alertsInfo, onOpenAlert }) {
  if (!alertsInfo) return null;

  const alerts = alertsInfo.alerts || [];
  if (alerts.length === 0) {
    if (!alertsInfo.supported) {
      return (
        <div className="rounded-[14px] bg-white/[0.06] border border-white/10 px-3.5 py-2 text-[11.5px] text-white/65 flex items-center gap-2">
          <Info className="w-3.5 h-3.5 text-white/50 shrink-0" />
          <span>{alertsInfo.reason || "Official government alerts are not available for this region."}</span>
        </div>
      );
    }
    return null;
  }

  const primary = alerts[0];
  const isCritical = primary.severity === "Extreme" || primary.severity === "Severe";

  return (
    <button
      type="button"
      onClick={() => onOpenAlert?.(primary)}
      className={`w-full rounded-[16px] px-4 py-3 text-left flex items-center justify-between gap-3 transition-colors border backdrop-blur-xl ${
        isCritical
          ? "bg-rose-500/25 hover:bg-rose-500/32 border-rose-300/45 text-white"
          : "bg-amber-500/22 hover:bg-amber-500/28 border-amber-300/40 text-white"
      }`}
    >
      <div className="flex items-start gap-2.5 min-w-0">
        <AlertTriangle
          className={`w-4.5 h-4.5 mt-0.5 shrink-0 ${
            isCritical ? "text-rose-300" : "text-amber-300"
          }`}
        />
        <div className="min-w-0">
          <div className="flex items-center gap-2">
            <span className="text-[11px] font-bold uppercase tracking-wider">
              {primary.event || "Weather Alert"}
            </span>
            <span
              className={`text-[10px] font-semibold px-1.5 py-0.5 rounded-full border ${severityBadgeClass(
                primary.severity
              )}`}
            >
              {primary.severity}
            </span>
            {alerts.length > 1 && (
              <span className="text-[10.5px] text-white/75">+{alerts.length - 1} more</span>
            )}
          </div>
          <div className="text-[12.5px] font-medium truncate mt-0.5">{primary.title}</div>
        </div>
      </div>

      <ChevronRight className="w-4 h-4 text-white/70 shrink-0" />
    </button>
  );
}

export function WeatherAlertModal({ alert, timezone, onClose }) {
  const use24Hour = useDesktopStore((s) => s.use24Hour);
  if (!alert) return null;

  return (
    <div
      onClick={onClose}
      className="absolute inset-0 z-50 bg-black/55 backdrop-blur-xs flex items-center justify-center p-4"
    >
      <div
        role="dialog"
        aria-modal="true"
        aria-label={alert.title}
        onClick={(e) => e.stopPropagation()}
        className="w-full max-w-[440px] max-h-[82vh] rounded-[20px] bg-[#101c3a]/96 border border-white/22 shadow-2xl p-5 text-white flex flex-col gap-3.5 overflow-hidden"
      >
        <div className="flex items-start justify-between gap-3 shrink-0">
          <div className="space-y-1">
            <div className="flex items-center gap-2">
              <AlertTriangle className="w-4 h-4 text-amber-300" />
              <span
                className={`text-[10.5px] font-semibold px-2 py-0.5 rounded-full border ${severityBadgeClass(
                  alert.severity
                )}`}
              >
                {alert.severity}
              </span>
            </div>
            <h3 className="text-[15.5px] font-semibold leading-snug">{alert.title}</h3>
            {alert.authority && (
              <div className="text-[11.5px] text-white/65">Issued by {alert.authority}</div>
            )}
          </div>

          <button
            type="button"
            onClick={onClose}
            aria-label="Close weather alert"
            className="p-1.5 rounded-full bg-white/10 hover:bg-white/20 shrink-0"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        <div className="flex-1 min-h-0 overflow-y-auto os-scroll space-y-3 text-[12.5px] leading-relaxed text-white/88 pr-1">
          {(alert.effective || alert.expires) && (
            <div className="rounded-[12px] bg-white/[0.07] border border-white/10 p-3 text-[11.5px] space-y-1">
              {alert.effective && (
                <div>
                  <span className="text-white/60">Effective:</span>{" "}
                  {formatTimeInTimezone(alert.effective, timezone, use24Hour)}
                </div>
              )}
              {alert.expires && (
                <div>
                  <span className="text-white/60">Expires:</span>{" "}
                  {formatTimeInTimezone(alert.expires, timezone, use24Hour)}
                </div>
              )}
              {alert.area && (
                <div>
                  <span className="text-white/60">Area:</span> {alert.area}
                </div>
              )}
            </div>
          )}

          {alert.description && <p className="whitespace-pre-line">{alert.description}</p>}

          {alert.instruction && (
            <div className="rounded-[12px] bg-amber-500/15 border border-amber-300/25 p-3">
              <div className="text-[11px] font-semibold uppercase tracking-wider text-amber-200 mb-1">
                Precautionary Actions
              </div>
              <p className="whitespace-pre-line">{alert.instruction}</p>
            </div>
          )}

          <p className="text-[11px] text-white/50">
            Informational notice only. Always consult local emergency authorities for life-safety guidance.
          </p>
        </div>
      </div>
    </div>
  );
}
