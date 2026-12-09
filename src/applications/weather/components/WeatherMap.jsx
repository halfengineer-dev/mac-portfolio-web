import { useEffect, useMemo, useRef, useState } from "react";
import { Compass, Layers, MapPin, Minus, Plus, WifiOff } from "lucide-react";
import { formatTemperature } from "../services/unitConversions.js";

const TILE_SIZE = 256;
const MIN_ZOOM = 3;
const MAX_ZOOM = 13;

function clampLat(lat) {
  return Math.max(-85, Math.min(85, lat));
}

function wrapLon(lon) {
  return ((((lon + 180) % 360) + 360) % 360) - 180;
}

function latLonToWorld(lat, lon, zoom) {
  const scale = TILE_SIZE * 2 ** zoom;
  const x = ((lon + 180) / 360) * scale;
  const latRad = (clampLat(lat) * Math.PI) / 180;
  const y =
    ((1 - Math.log(Math.tan(latRad) + 1 / Math.cos(latRad)) / Math.PI) / 2) * scale;
  return { x, y };
}

function worldToLatLon(wx, wy, zoom) {
  const scale = TILE_SIZE * 2 ** zoom;
  const lon = wrapLon((wx / scale) * 360 - 180);
  const n = Math.PI - (2 * Math.PI * wy) / scale;
  const lat = clampLat((180 / Math.PI) * Math.atan(0.5 * (Math.exp(n) - Math.exp(-n))));
  return { lat, lon };
}

export default function WeatherMap({ location, weather, tempUnit, isOnline }) {
  const containerRef = useRef(null);
  const [size, setSize] = useState({ width: 320, height: 260 });
  const [zoom, setZoom] = useState(6);
  const [center, setCenter] = useState({
    lat: location?.latitude ?? 30.9,
    lon: location?.longitude ?? 75.85,
  });
  const [mapStyle, setMapStyle] = useState("dark"); // 'dark' | 'voyager'
  const [tileErrors, setTileErrors] = useState(0);
  const [loadedTiles, setLoadedTiles] = useState(0);
  const dragRef = useRef(null);

  const locLat = location?.latitude;
  const locLon = location?.longitude;

  useEffect(() => {
    if (!containerRef.current || typeof ResizeObserver === "undefined") return undefined;
    const ro = new ResizeObserver((entries) => {
      const rect = entries[0]?.contentRect;
      if (rect && rect.width > 0 && rect.height > 0) {
        setSize({ width: rect.width, height: rect.height });
      }
    });
    ro.observe(containerRef.current);
    return () => ro.disconnect();
  }, []);

  const tiles = useMemo(() => {
    const centerWorld = latLonToWorld(center.lat, center.lon, zoom);
    const halfW = size.width / 2;
    const halfH = size.height / 2;
    const minTileX = Math.floor((centerWorld.x - halfW) / TILE_SIZE);
    const maxTileX = Math.floor((centerWorld.x + halfW) / TILE_SIZE);
    const minTileY = Math.floor((centerWorld.y - halfH) / TILE_SIZE);
    const maxTileY = Math.floor((centerWorld.y + halfH) / TILE_SIZE);
    const maxIndex = 2 ** zoom;

    const list = [];
    for (let ty = minTileY; ty <= maxTileY; ty += 1) {
      if (ty < 0 || ty >= maxIndex) continue;
      for (let tx = minTileX; tx <= maxTileX; tx += 1) {
        const wrappedX = ((tx % maxIndex) + maxIndex) % maxIndex;
        const left = tx * TILE_SIZE - centerWorld.x + halfW;
        const top = ty * TILE_SIZE - centerWorld.y + halfH;
        const sub = ["a", "b", "c", "d"][(wrappedX + ty) % 4];
        const url =
          mapStyle === "dark"
            ? `https://${sub}.basemaps.cartocdn.com/dark_all/${zoom}/${wrappedX}/${ty}.png`
            : `https://${sub}.basemaps.cartocdn.com/rastertiles/voyager/${zoom}/${wrappedX}/${ty}.png`;
        list.push({
          key: `${mapStyle}-${zoom}-${wrappedX}-${ty}-${tx}`,
          left,
          top,
          url,
        });
      }
    }
    return { list, centerWorld, halfW, halfH };
  }, [center.lat, center.lon, zoom, size.width, size.height, mapStyle]);

  const markerPos = useMemo(() => {
    if (typeof locLat !== "number" || typeof locLon !== "number") return null;
    const pt = latLonToWorld(locLat, locLon, zoom);
    return {
      x: pt.x - tiles.centerWorld.x + tiles.halfW,
      y: pt.y - tiles.centerWorld.y + tiles.halfH,
    };
  }, [locLat, locLon, zoom, tiles.centerWorld, tiles.halfW, tiles.halfH]);

  const handlePointerDown = (e) => {
    if (e.target.closest("button")) return;
    e.preventDefault();
    const startWorld = latLonToWorld(center.lat, center.lon, zoom);
    dragRef.current = {
      startX: e.clientX,
      startY: e.clientY,
      startWorld,
    };

    const onMove = (ev) => {
      if (!dragRef.current) return;
      const dx = ev.clientX - dragRef.current.startX;
      const dy = ev.clientY - dragRef.current.startY;
      const next = worldToLatLon(
        dragRef.current.startWorld.x - dx,
        dragRef.current.startWorld.y - dy,
        zoom
      );
      setCenter(next);
    };

    const onUp = () => {
      dragRef.current = null;
      window.removeEventListener("pointermove", onMove);
      window.removeEventListener("pointerup", onUp);
    };

    window.addEventListener("pointermove", onMove);
    window.addEventListener("pointerup", onUp);
  };

  const handleRecenter = () => {
    if (typeof locLat === "number" && typeof locLon === "number") {
      setCenter({ lat: locLat, lon: locLon });
      setZoom(6);
    }
  };

  const tempLabel = weather?.current
    ? formatTemperature(weather.current.temperature, tempUnit).replace("°", "")
    : "—";

  const mapUnavailable = !isOnline || (tileErrors > 3 && loadedTiles === 0);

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
          {typeof locLat === "number" ? `${locLat.toFixed(2)}°, ${locLon.toFixed(2)}°` : ""}
        </div>
      </div>

      <div
        ref={containerRef}
        onPointerDown={handlePointerDown}
        className="relative flex-1 min-h-[220px] rounded-[13px] overflow-hidden border border-white/12 bg-[#162038] cursor-grab active:cursor-grabbing touch-none select-none"
      >
        {!mapUnavailable ? (
          tiles.list.map((tile) => (
            <img
              key={tile.key}
              src={tile.url}
              alt=""
              draggable={false}
              onLoad={() => setLoadedTiles((c) => c + 1)}
              onError={() => setTileErrors((c) => c + 1)}
              style={{
                left: tile.left,
                top: tile.top,
                width: TILE_SIZE,
                height: TILE_SIZE,
              }}
              className="absolute max-w-none pointer-events-none select-none"
            />
          ))
        ) : (
          <div className="absolute inset-0 flex flex-col items-center justify-center p-4 text-center bg-[#121d36] text-white/75 space-y-1.5">
            <WifiOff className="w-5 h-5 text-white/50" />
            <div className="text-[12px] font-medium">Map tiles unavailable</div>
            <div className="text-[11px] text-white/50">
              {location?.name}: {locLat?.toFixed(3)}°, {locLon?.toFixed(3)}°
            </div>
          </div>
        )}

        {/* Selected City Temperature Pin */}
        {markerPos && (
          <div
            style={{ left: markerPos.x, top: markerPos.y }}
            className="absolute -translate-x-1/2 -translate-y-1/2 pointer-events-none flex flex-col items-center z-10"
          >
            <div className="w-9 h-9 rounded-full bg-[#1a243d]/95 border-2 border-white/85 shadow-[0_6px_18px_rgba(0,0,0,0.45)] flex items-center justify-center text-[13px] font-semibold text-white tabular-nums">
              {tempLabel}
            </div>
            <div className="mt-1 px-2 py-0.5 rounded-full bg-black/65 backdrop-blur-md text-[10.5px] font-medium text-white whitespace-nowrap shadow">
              {location?.isCurrentLocation ? "My Location" : location?.name}
            </div>
          </div>
        )}

        {/* Map Controls */}
        <div className="absolute top-2.5 right-2.5 z-20 flex flex-col gap-1.5">
          <button
            type="button"
            onClick={() => setZoom((z) => Math.min(MAX_ZOOM, z + 1))}
            aria-label="Zoom in map"
            title="Zoom in"
            className="w-7 h-7 rounded-[8px] bg-[#0e172c]/85 hover:bg-[#192647] border border-white/20 flex items-center justify-center text-white shadow"
          >
            <Plus className="w-3.5 h-3.5" />
          </button>
          <button
            type="button"
            onClick={() => setZoom((z) => Math.max(MIN_ZOOM, z - 1))}
            aria-label="Zoom out map"
            title="Zoom out"
            className="w-7 h-7 rounded-[8px] bg-[#0e172c]/85 hover:bg-[#192647] border border-white/20 flex items-center justify-center text-white shadow"
          >
            <Minus className="w-3.5 h-3.5" />
          </button>
          <button
            type="button"
            onClick={handleRecenter}
            aria-label="Recenter map on selected city"
            title="Recenter"
            className="w-7 h-7 rounded-[8px] bg-[#0e172c]/85 hover:bg-[#192647] border border-white/20 flex items-center justify-center text-white shadow"
          >
            <Compass className="w-3.5 h-3.5" />
          </button>
          <button
            type="button"
            onClick={() => setMapStyle((s) => (s === "dark" ? "voyager" : "dark"))}
            aria-label="Toggle map style"
            title={`Switch to ${mapStyle === "dark" ? "standard" : "dark"} map`}
            className="w-7 h-7 rounded-[8px] bg-[#0e172c]/85 hover:bg-[#192647] border border-white/20 flex items-center justify-center text-white shadow"
          >
            <Layers className="w-3.5 h-3.5" />
          </button>
        </div>

        {/* Attribution */}
        <div className="absolute bottom-1.5 right-2 z-10 text-[9px] text-white/55 bg-black/45 px-1.5 py-0.5 rounded pointer-events-none">
          © OpenStreetMap · CARTO
        </div>
      </div>
    </section>
  );
}
