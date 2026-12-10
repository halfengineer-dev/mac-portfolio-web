import { useEffect, useRef, useState } from "react";
import L from "leaflet";
import "leaflet/dist/leaflet.css";
import { Compass, Layers, MapPin, Minus, Plus, WifiOff } from "lucide-react";
import { prefersReducedMotion } from "../../../animations/motionPrefs.js";
import { formatTemperature } from "../services/unitConversions.js";

const MIN_ZOOM = 3;
const MAX_ZOOM = 15;
const DEFAULT_ZOOM = 7;

function escapeHtml(str) {
  return String(str || "")
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;");
}

export default function WeatherMap({ location, weather, tempUnit, isOnline }) {
  const mapHostRef = useRef(null);
  const mapInstanceRef = useRef(null);
  const tileLayersRef = useRef([]);
  const markerRef = useRef(null);
  const prevCoordsRef = useRef(null);

  const [zoom, setZoom] = useState(DEFAULT_ZOOM);
  const [mapStyle, setMapStyle] = useState("dark"); // 'dark' | 'standard'
  const [tileErrors, setTileErrors] = useState(0);
  const [loadedTiles, setLoadedTiles] = useState(0);

  const locLat = typeof location?.latitude === "number" ? location.latitude : 30.9;
  const locLon = typeof location?.longitude === "number" ? location.longitude : 75.85;

  const tempLabel = weather?.current
    ? formatTemperature(weather.current.temperature, tempUnit).replace("°", "")
    : "—";
  const pinLabel = location?.isCurrentLocation
    ? "My Location"
    : location?.name || "Selected Location";

  // Initialize Leaflet Map SDK instance once
  useEffect(() => {
    const host = mapHostRef.current;
    if (!host || mapInstanceRef.current) return undefined;

    const map = L.map(host, {
      center: [locLat, locLon],
      zoom: DEFAULT_ZOOM,
      minZoom: MIN_ZOOM,
      maxZoom: MAX_ZOOM,
      zoomControl: false,
      attributionControl: false,
      worldCopyJump: true,
    });

    map.on("zoomend", () => {
      setZoom(map.getZoom());
    });

    mapInstanceRef.current = map;
    prevCoordsRef.current = { lat: locLat, lon: locLon };

    // Ensure tiles fill correctly when window resizes or maximizes
    let ro = null;
    if (typeof ResizeObserver !== "undefined") {
      ro = new ResizeObserver(() => {
        map.invalidateSize({ animate: false });
      });
      ro.observe(host);
    }

    const timer = setTimeout(() => {
      map.invalidateSize({ animate: false });
    }, 80);

    return () => {
      clearTimeout(timer);
      ro?.disconnect();
      tileLayersRef.current = [];
      markerRef.current = null;
      map.remove();
      mapInstanceRef.current = null;
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  // Swap tile layers when mapStyle or online status changes
  useEffect(() => {
    const map = mapInstanceRef.current;
    if (!map) return;

    tileLayersRef.current.forEach((layer) => {
      if (map.hasLayer(layer)) map.removeLayer(layer);
    });
    tileLayersRef.current = [];

    if (!isOnline) return;

    const resetTimer = setTimeout(() => {
      setTileErrors(0);
      setLoadedTiles(0);
    }, 0);

    const attachCounters = (layer) => {
      layer.on("tileload", () => setLoadedTiles((c) => c + 1));
      layer.on("tileerror", () => setTileErrors((c) => c + 1));
      return layer;
    };

    if (mapStyle === "dark") {
      const darkBase = attachCounters(
        L.tileLayer(
          "https://server.arcgisonline.com/ArcGIS/rest/services/Canvas/World_Dark_Gray_Base/MapServer/tile/{z}/{y}/{x}",
          {
            maxZoom: 16,
            crossOrigin: "anonymous",
          }
        )
      );
      const darkLabels = L.tileLayer(
        "https://server.arcgisonline.com/ArcGIS/rest/services/Canvas/World_Dark_Gray_Reference/MapServer/tile/{z}/{y}/{x}",
        {
          maxZoom: 16,
          crossOrigin: "anonymous",
        }
      );
      darkBase.addTo(map);
      darkLabels.addTo(map);
      tileLayersRef.current = [darkBase, darkLabels];
    } else {
      const osmStandard = attachCounters(
        L.tileLayer("https://tile.openstreetmap.org/{z}/{x}/{y}.png", {
          maxZoom: 19,
          crossOrigin: "anonymous",
        })
      );
      osmStandard.addTo(map);
      tileLayersRef.current = [osmStandard];
    }

    return () => clearTimeout(resetTimer);
  }, [mapStyle, isOnline]);

  // Recenter smoothly when selected location changes
  useEffect(() => {
    const map = mapInstanceRef.current;
    if (!map) return;
    const prev = prevCoordsRef.current;
    if (!prev || Math.abs(prev.lat - locLat) > 0.0005 || Math.abs(prev.lon - locLon) > 0.0005) {
      prevCoordsRef.current = { lat: locLat, lon: locLon };
      if (prefersReducedMotion()) {
        map.setView([locLat, locLon], map.getZoom(), { animate: false });
      } else {
        map.flyTo([locLat, locLon], Math.max(DEFAULT_ZOOM, map.getZoom()), {
          duration: 0.6,
        });
      }
    }
  }, [locLat, locLon]);

  // Keep custom temperature pin marker synchronized
  useEffect(() => {
    const map = mapInstanceRef.current;
    if (!map) return;

    const icon = L.divIcon({
      className: "weather-map-pin",
      iconSize: [0, 0],
      iconAnchor: [0, 0],
      html: `
        <div style="transform:translate(-50%,-50%);display:flex;flex-direction:column;align-items:center;pointer-events:none;">
          <div style="width:36px;height:36px;border-radius:9999px;background:rgba(26,36,61,0.95);border:2px solid rgba(255,255,255,0.88);box-shadow:0 6px 18px rgba(0,0,0,0.45);display:flex;align-items:center;justify-content:center;font-size:13px;font-weight:600;color:#fff;font-variant-numeric:tabular-nums;">
            ${escapeHtml(tempLabel)}
          </div>
          <div style="margin-top:4px;padding:2px 8px;border-radius:9999px;background:rgba(0,0,0,0.68);backdrop-filter:blur(8px);font-size:10.5px;font-weight:500;color:#fff;white-space:nowrap;box-shadow:0 2px 8px rgba(0,0,0,0.35);">
            ${escapeHtml(pinLabel)}
          </div>
        </div>
      `,
    });

    if (!markerRef.current) {
      markerRef.current = L.marker([locLat, locLon], {
        icon,
        interactive: false,
      }).addTo(map);
    } else {
      markerRef.current.setLatLng([locLat, locLon]);
      markerRef.current.setIcon(icon);
    }
  }, [locLat, locLon, tempLabel, pinLabel]);

  const handleZoomIn = () => {
    const map = mapInstanceRef.current;
    if (map) map.setZoom(Math.min(MAX_ZOOM, map.getZoom() + 1));
  };

  const handleZoomOut = () => {
    const map = mapInstanceRef.current;
    if (map) map.setZoom(Math.max(MIN_ZOOM, map.getZoom() - 1));
  };

  const handleRecenter = () => {
    const map = mapInstanceRef.current;
    if (!map) return;
    if (prefersReducedMotion()) {
      map.setView([locLat, locLon], DEFAULT_ZOOM, { animate: false });
    } else {
      map.flyTo([locLat, locLon], DEFAULT_ZOOM, { duration: 0.5 });
    }
  };

  const mapUnavailable = !isOnline || (tileErrors > 4 && loadedTiles === 0);

  return (
    <section
      aria-label="Interactive Weather Map"
      className="rounded-[18px] bg-[#0e1a36]/55 backdrop-blur-xl border border-white/14 shadow-[inset_0_1px_0_rgba(255,255,255,0.12),0_12px_32px_rgba(0,0,0,0.2)] text-white p-3.5 flex flex-col h-full min-h-[270px]"
    >
      <div className="flex items-center justify-between gap-2 pb-2">
        <div className="flex items-center gap-1.5 text-[11px] font-semibold uppercase tracking-wider text-white/60">
          <MapPin className="w-3.5 h-3.5" />
          <span>Location Map</span>
        </div>
        <div className="text-[10.5px] text-white/50 tabular-nums">
          {typeof location?.latitude === "number"
            ? `${locLat.toFixed(2)}°, ${locLon.toFixed(2)}°`
            : ""}
        </div>
      </div>

      <div className="relative flex-1 min-h-[220px] rounded-[13px] overflow-hidden border border-white/12 bg-[#162038] select-none">
        {/* Leaflet Map SDK Mount */}
        <div
          ref={mapHostRef}
          className={`absolute inset-0 z-0 isolate ${
            mapUnavailable ? "opacity-0 pointer-events-none" : "opacity-100"
          }`}
          style={{ background: "#162038" }}
        />

        {mapUnavailable && (
          <div className="absolute inset-0 z-10 flex flex-col items-center justify-center p-4 text-center bg-[#121d36] text-white/75 space-y-1.5">
            <WifiOff className="w-5 h-5 text-white/50" />
            <div className="text-[12px] font-medium">Map tiles unavailable</div>
            <div className="text-[11px] text-white/50">
              {location?.name}: {locLat.toFixed(3)}°, {locLon.toFixed(3)}°
            </div>
          </div>
        )}

        {/* Map Controls */}
        <div className="absolute top-2.5 right-2.5 z-20 flex flex-col gap-1.5">
          <button
            type="button"
            onClick={handleZoomIn}
            disabled={zoom >= MAX_ZOOM}
            aria-label="Zoom in map"
            title="Zoom in"
            className="w-7 h-7 rounded-[8px] bg-[#0e172c]/85 hover:bg-[#192647] disabled:opacity-50 border border-white/20 flex items-center justify-center text-white shadow cursor-pointer"
          >
            <Plus className="w-3.5 h-3.5" />
          </button>
          <button
            type="button"
            onClick={handleZoomOut}
            disabled={zoom <= MIN_ZOOM}
            aria-label="Zoom out map"
            title="Zoom out"
            className="w-7 h-7 rounded-[8px] bg-[#0e172c]/85 hover:bg-[#192647] disabled:opacity-50 border border-white/20 flex items-center justify-center text-white shadow cursor-pointer"
          >
            <Minus className="w-3.5 h-3.5" />
          </button>
          <button
            type="button"
            onClick={handleRecenter}
            aria-label="Recenter map on selected city"
            title="Recenter"
            className="w-7 h-7 rounded-[8px] bg-[#0e172c]/85 hover:bg-[#192647] border border-white/20 flex items-center justify-center text-white shadow cursor-pointer"
          >
            <Compass className="w-3.5 h-3.5" />
          </button>
          <button
            type="button"
            onClick={() => setMapStyle((s) => (s === "dark" ? "standard" : "dark"))}
            aria-label="Toggle map style"
            title={`Switch to ${mapStyle === "dark" ? "standard" : "dark"} map`}
            className="w-7 h-7 rounded-[8px] bg-[#0e172c]/85 hover:bg-[#192647] border border-white/20 flex items-center justify-center text-white shadow cursor-pointer"
          >
            <Layers className="w-3.5 h-3.5" />
          </button>
        </div>

        {/* Attribution */}
        <div className="absolute bottom-1.5 right-2 z-10 text-[9px] text-white/65 bg-black/50 px-1.5 py-0.5 rounded pointer-events-none">
          {mapStyle === "dark" ? "Leaflet · Esri Dark Gray" : "Leaflet · © OpenStreetMap"}
        </div>
      </div>
    </section>
  );
}
