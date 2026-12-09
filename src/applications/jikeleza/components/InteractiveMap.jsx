import { useMemo, useRef, useState } from "react";
import { Compass, Minus, Plus } from "lucide-react";
import { DRIVER_HOTSPOTS, SA_LANDMARKS } from "../data/jikelezaDemoData";

/**
 * Zero-dependency interactive pan & zoom Gauteng/Johannesburg street & landmark map.
 * Supports pointer drag panning, zoom +/- buttons, landmark tap selection,
 * animated vehicle fleet markers, route polyline, driver hotspot zones, and radar pulse.
 */
export default function InteractiveMap({
  pickup,
  dropoff,
  showRoute = false,
  searching = false,
  ridePhase = "idle",
  isDriverMode = false,
  driverOnline = false,
  showYouMarker = false,
  minimalOverlay = false,
  onInteractionChange,
  onSelectLandmark,
}) {
  const [pan, setPan] = useState({ x: -85, y: -40 });
  const [zoom, setZoom] = useState(1.1);
  const dragRef = useRef({ active: false, startX: 0, startY: 0, origX: 0, origY: 0 });

  const routePath = useMemo(() => {
    if (!pickup || !dropoff) return "";
    const mx = (pickup.x + dropoff.x) / 2 + 18;
    const my = (pickup.y + dropoff.y) / 2 - 24;
    return `M ${pickup.x} ${pickup.y} Q ${mx} ${my} ${dropoff.x} ${dropoff.y}`;
  }, [pickup, dropoff]);

  // Compute simulated live car position along the curve
  const vehiclePos = useMemo(() => {
    if (!pickup || !dropoff) return { x: 255, y: 240 };
    if (ridePhase === "driver_assigned") {
      return { x: pickup.x - 24, y: pickup.y + 18 };
    }
    if (ridePhase === "arrived") {
      return { x: pickup.x, y: pickup.y };
    }
    if (ridePhase === "in_progress") {
      return {
        x: (pickup.x + dropoff.x) / 2 + 9,
        y: (pickup.y + dropoff.y) / 2 - 12,
      };
    }
    return { x: pickup.x + 28, y: pickup.y - 18 };
  }, [pickup, dropoff, ridePhase]);

  const handlePointerDown = (e) => {
    if (e.target.closest("[data-map-control]")) return;
    dragRef.current = {
      active: true,
      startX: e.clientX,
      startY: e.clientY,
      origX: pan.x,
      origY: pan.y,
    };
    onInteractionChange?.(true);
  };

  const handlePointerMove = (e) => {
    if (!dragRef.current.active) return;
    const dx = e.clientX - dragRef.current.startX;
    const dy = e.clientY - dragRef.current.startY;
    setPan({
      x: Math.max(-240, Math.min(40, dragRef.current.origX + dx)),
      y: Math.max(-260, Math.min(40, dragRef.current.origY + dy)),
    });
  };

  const handlePointerUp = () => {
    if (dragRef.current.active) {
      dragRef.current.active = false;
      onInteractionChange?.(false);
    }
  };

  const recenter = () => {
    setZoom(1.1);
    setPan({ x: -85, y: -40 });
  };

  return (
    <div
      onPointerDown={handlePointerDown}
      onPointerMove={handlePointerMove}
      onPointerUp={handlePointerUp}
      onPointerLeave={handlePointerUp}
      className="relative w-full h-full overflow-hidden bg-[#eaeef5] cursor-grab active:cursor-grabbing select-none touch-none"
    >
      {/* Interactive SVG Map Layer */}
      <svg
        viewBox="0 0 600 500"
        style={{
          transform: `translate(${pan.x}px, ${pan.y}px) scale(${zoom})`,
          transformOrigin: "center center",
        }}
        className="w-[600px] h-[500px] transition-transform duration-75 ease-out"
      >
        {/* Urban Blocks & Parks */}
        <rect x="0" y="0" width="600" height="500" fill="#eef2f7" />
        <path d="M 30 90 L 170 70 L 190 190 L 40 210 Z" fill="#dcf2e4" />
        <path d="M 360 310 L 520 330 L 500 450 L 340 430 Z" fill="#dcf2e4" />
        <circle cx="150" cy="340" r="46" fill="#d7ecfb" />

        {/* Secondary Street Grid */}
        <g stroke="#ffffff" strokeWidth="5" fill="none" strokeLinecap="round">
          <path d="M 0 120 L 600 115" />
          <path d="M 0 215 L 600 225" />
          <path d="M 0 305 L 600 295" />
          <path d="M 0 395 L 600 405" />
          <path d="M 140 0 L 155 500" />
          <path d="M 260 0 L 255 500" />
          <path d="M 380 0 L 395 500" />
          <path d="M 490 0 L 505 500" />
        </g>

        {/* Major Highways (M1 / N1 / R24) */}
        <g stroke="#fde68a" strokeWidth="9" fill="none" strokeLinecap="round">
          <path d="M 180 500 Q 250 320 265 215 T 455 50" />
          <path d="M 120 265 Q 300 250 560 265" />
        </g>
        <g stroke="#f59e0b" strokeOpacity="0.35" strokeWidth="1.5" fill="none">
          <path d="M 180 500 Q 250 320 265 215 T 455 50" />
          <path d="M 120 265 Q 300 250 560 265" />
        </g>

        {/* Road Labels */}
        <g className="text-[9px] font-semibold" fill="#64748b">
          <text x="275" y="165">M1 Highway</text>
          <text x="370" y="248">R24 Airport Link</text>
          <text x="195" y="345">Jan Smuts Ave</text>
        </g>

        {/* Driver Surge Hotspot Polygons */}
        {isDriverMode &&
          DRIVER_HOTSPOTS.map((hs) => (
            <g key={hs.id}>
              <circle
                cx={hs.x}
                cy={hs.y}
                r={hs.radius}
                fill={driverOnline ? "rgba(241, 0, 0, 0.16)" : "rgba(25, 75, 253, 0.1)"}
                stroke={driverOnline ? "#f10000" : "#194BFD"}
                strokeDasharray="4 3"
                strokeWidth="1.5"
              />
              <rect
                x={hs.x - 24}
                y={hs.y - hs.radius - 10}
                width="48"
                height="16"
                rx="8"
                fill="#1e293b"
              />
              <text
                x={hs.x}
                y={hs.y - hs.radius + 1}
                textAnchor="middle"
                fill="#ffffff"
                fontSize="8.5"
                fontWeight="700"
              >
                {hs.surge} Surge
              </text>
            </g>
          ))}

        {/* Radar Pulse when Searching for Driver */}
        {searching && pickup && (
          <g>
            <circle cx={pickup.x} cy={pickup.y} r="36" fill="rgba(25,75,253,0.16)">
              <animate attributeName="r" from="12" to="58" dur="1.6s" repeatCount="indefinite" />
              <animate attributeName="opacity" from="0.7" to="0" dur="1.6s" repeatCount="indefinite" />
            </circle>
          </g>
        )}

        {/* Route Polyline */}
        {showRoute && routePath && (
          <>
            <path
              d={routePath}
              stroke="#194BFD"
              strokeWidth="5"
              strokeLinecap="round"
              fill="none"
              opacity="0.22"
            />
            <path
              d={routePath}
              stroke="#194BFD"
              strokeWidth="3.2"
              strokeLinecap="round"
              strokeDasharray={ridePhase === "selecting" ? "6 5" : undefined}
              fill="none"
            />
          </>
        )}

        {/* Ambient Fleet Markers */}
        {!isDriverMode && (
          <g fill="#2A303B">
            <circle cx="290" cy="200" r="4.5" fill="#194BFD" stroke="#fff" strokeWidth="1.5" />
            <circle cx="220" cy="260" r="4.5" fill="#194BFD" stroke="#fff" strokeWidth="1.5" />
            <circle cx="315" cy="310" r="4.5" fill="#194BFD" stroke="#fff" strokeWidth="1.5" />
          </g>
        )}

        {/* Active Assigned Vehicle Marker */}
        {(ridePhase === "driver_assigned" ||
          ridePhase === "arrived" ||
          ridePhase === "in_progress") && (
          <g transform={`translate(${vehiclePos.x}, ${vehiclePos.y})`}>
            <circle r="11" fill="#194BFD" fillOpacity="0.2" />
            <circle r="6.5" fill="#194BFD" stroke="#ffffff" strokeWidth="2" />
          </g>
        )}

        {/* Landmarks */}
        {SA_LANDMARKS.map((lm) => {
          const isPickup = pickup?.id === lm.id;
          const isDropoff = dropoff?.id === lm.id;
          return (
            <g
              key={lm.id}
              data-map-control="true"
              onClick={() => onSelectLandmark?.(lm)}
              className="cursor-pointer"
            >
              <circle
                cx={lm.x}
                cy={lm.y}
                r={isPickup || isDropoff ? 8 : 5}
                fill={isPickup ? "#16a34a" : isDropoff ? "#f10000" : "#ffffff"}
                stroke={isPickup || isDropoff ? "#ffffff" : "#475569"}
                strokeWidth="2"
              />
              <rect
                x={lm.x + 9}
                y={lm.y - 9}
                width={lm.name.length * 4.8 + 10}
                height="16"
                rx="5"
                fill={isPickup ? "#16a34a" : isDropoff ? "#f10000" : "rgba(255,255,255,0.92)"}
              />
              <text
                x={lm.x + 14}
                y={lm.y + 2}
                fontSize="8.5"
                fontWeight="700"
                fill={isPickup || isDropoff ? "#ffffff" : "#1e293b"}
              >
                {lm.name}
              </text>
            </g>
          );
        })}

        {/* "You" Marker Pill matching RideMap.tsx */}
        {showYouMarker && pickup && (
          <g transform={`translate(${pickup.x}, ${pickup.y - 12})`} className="pointer-events-none">
            <rect
              x="-30"
              y="-24"
              width="60"
              height="24"
              rx="12"
              fill="#2F50C1"
              stroke="#FFFFFF"
              strokeWidth="1.5"
            />
            <text
              x="-8"
              y="-8.5"
              textAnchor="middle"
              fill="#FFFFFF"
              fontSize="10.5"
              fontWeight="700"
            >
              You
            </text>
            <circle cx="13" cy="-14.5" r="2.6" fill="#FFFFFF" />
            <path d="M8.5 -7.5 C8.5 -10.3, 17.5 -10.3, 17.5 -7.5 Z" fill="#FFFFFF" />
            <polygon points="-6,0 6,0 0,8" fill="#2F50C1" />
          </g>
        )}
      </svg>

      {/* Map Controls: Zoom +/- & Recenter */}
      <div
        data-map-control="true"
        className={`absolute right-3 ${minimalOverlay ? "top-[64px]" : "top-14"} flex flex-col gap-1.5 z-20`}
      >
        <button
          type="button"
          onClick={() => setZoom((z) => Math.min(1.8, Number((z + 0.15).toFixed(2))))}
          aria-label="Zoom in map"
          className="w-8 h-8 rounded-full bg-white/95 text-slate-800 shadow-md border border-slate-200 flex items-center justify-center hover:bg-slate-50"
        >
          <Plus className="w-3.5 h-3.5" />
        </button>
        <button
          type="button"
          onClick={() => setZoom((z) => Math.max(0.8, Number((z - 0.15).toFixed(2))))}
          aria-label="Zoom out map"
          className="w-8 h-8 rounded-full bg-white/95 text-slate-800 shadow-md border border-slate-200 flex items-center justify-center hover:bg-slate-50"
        >
          <Minus className="w-3.5 h-3.5" />
        </button>
        <button
          type="button"
          onClick={recenter}
          aria-label="Recenter map"
          className="w-8 h-8 rounded-full bg-white/95 text-[#2F50C1] shadow-md border border-slate-200 flex items-center justify-center hover:bg-slate-50"
        >
          <Compass className="w-3.5 h-3.5" />
        </button>
      </div>

      {/* Preview Attribution Chip */}
      {!minimalOverlay && (
        <div className="pointer-events-none absolute left-3 top-14 px-2 py-0.5 rounded-full bg-white/90 text-slate-700 text-[9.5px] font-semibold shadow-sm border border-slate-200/80">
          Gauteng Demo Map · Drag & Zoom
        </div>
      )}
    </div>
  );
}
