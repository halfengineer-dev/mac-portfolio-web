import { LocateFixed, X } from "lucide-react";
import { useWeatherStore } from "../store/weatherStore.js";

function UnitSegment({ label, value, options, onChange }) {
  return (
    <div className="flex items-center justify-between gap-3 py-2 border-b border-white/10 last:border-b-0">
      <span className="text-[12.5px] font-medium text-white/90">{label}</span>
      <div className="inline-flex rounded-[9px] bg-white/[0.08] p-0.5 border border-white/12">
        {options.map((opt) => {
          const active = value === opt.value;
          return (
            <button
              key={opt.value}
              type="button"
              onClick={() => onChange(opt.value)}
              className={`px-2.5 py-1 rounded-[7px] text-[11.5px] font-semibold transition-colors ${
                active
                  ? "bg-[#0a84ff] text-white shadow-sm"
                  : "text-white/70 hover:text-white"
              }`}
            >
              {opt.label}
            </button>
          );
        })}
      </div>
    </div>
  );
}

export default function WeatherSettingsModal({ isOpen, onClose }) {
  const units = useWeatherStore((s) => s.units);
  const setUnit = useWeatherStore((s) => s.setUnit);
  const geolocationStatus = useWeatherStore((s) => s.geolocationStatus);
  const detectCurrentLocation = useWeatherStore((s) => s.detectCurrentLocation);

  if (!isOpen) return null;

  return (
    <div
      onClick={onClose}
      className="absolute inset-0 z-50 bg-black/50 backdrop-blur-xs flex items-center justify-center p-4"
    >
      <div
        role="dialog"
        aria-modal="true"
        aria-label="Weather Units & Preferences"
        onClick={(e) => e.stopPropagation()}
        className="w-full max-w-[380px] rounded-[20px] bg-[#101c3a]/96 border border-white/22 shadow-2xl p-5 text-white space-y-4"
      >
        <div className="flex items-center justify-between">
          <div>
            <h3 className="text-[15.5px] font-semibold">Weather Preferences</h3>
            <p className="text-[11.5px] text-white/60">
              Units convert locally without re-fetching data.
            </p>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close Weather preferences"
            className="p-1.5 rounded-full bg-white/10 hover:bg-white/20"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        <div className="rounded-[14px] bg-white/[0.06] border border-white/12 px-3.5 py-1">
          <UnitSegment
            label="Temperature"
            value={units.temperature}
            onChange={(v) => setUnit("temperature", v)}
            options={[
              { value: "C", label: "°C" },
              { value: "F", label: "°F" },
            ]}
          />
          <UnitSegment
            label="Wind"
            value={units.wind}
            onChange={(v) => setUnit("wind", v)}
            options={[
              { value: "kmh", label: "km/h" },
              { value: "mph", label: "mph" },
              { value: "ms", label: "m/s" },
            ]}
          />
          <UnitSegment
            label="Pressure"
            value={units.pressure}
            onChange={(v) => setUnit("pressure", v)}
            options={[
              { value: "hpa", label: "hPa" },
              { value: "inhg", label: "inHg" },
            ]}
          />
          <UnitSegment
            label="Visibility"
            value={units.visibility}
            onChange={(v) => setUnit("visibility", v)}
            options={[
              { value: "km", label: "km" },
              { value: "mi", label: "miles" },
            ]}
          />
          <UnitSegment
            label="Precipitation"
            value={units.precipitation}
            onChange={(v) => setUnit("precipitation", v)}
            options={[
              { value: "mm", label: "mm" },
              { value: "in", label: "inches" },
            ]}
          />
        </div>

        <div className="rounded-[14px] bg-white/[0.06] border border-white/12 p-3 flex items-center justify-between gap-3">
          <div className="min-w-0">
            <div className="text-[12.5px] font-medium">Current Location</div>
            <div className="text-[11px] text-white/60 truncate">
              Status: {geolocationStatus}
            </div>
          </div>
          <button
            type="button"
            onClick={() => {
              detectCurrentLocation({ force: true });
              onClose();
            }}
            className="px-3 py-1.5 rounded-[9px] bg-[#0a84ff] hover:bg-[#409cff] text-white text-[11.5px] font-semibold inline-flex items-center gap-1.5 shrink-0"
          >
            <LocateFixed className="w-3.5 h-3.5" />
            <span>Detect</span>
          </button>
        </div>
      </div>
    </div>
  );
}
