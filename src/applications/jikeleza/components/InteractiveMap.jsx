import { useEffect, useMemo, useRef, useState } from "react";
import { Compass, Minus, Plus } from "lucide-react";
import { DRIVER_HOTSPOTS, SA_LANDMARKS } from "../data/jikelezaDemoData";
import { lightMapStyle } from "../config/mapStyles";
import {
  fetchGoogleDirections,
  loadGoogleMapsSdk,
} from "../services/googleMapsService";

const DEFAULT_CENTER = { lat: -26.1076, lng: 28.0567 };

/**
 * Real Google Maps JavaScript SDK map for Jikeleza preview with automatic
 * interactive SVG fallback if offline or blocked.
 */
export default function InteractiveMap({
  pickup,
  dropoff,
  routeDirections = null,
  showRoute = false,
  searching = false,
  ridePhase = "idle",
  isDriverMode = false,
  driverOnline = false,
  showHotspots = true,
  showYouMarker = false,
  minimalOverlay = false,
  hideControls = false,
  recenterTrigger = 0,
  onInteractionChange,
  onDirectionsLoaded,
  onSelectLandmark,
}) {
  const mapHostRef = useRef(null);
  const mapInstanceRef = useRef(null);
  const mapsSdkRef = useRef(null);
  const youOverlayRef = useRef(null);
  const searchOverlayRef = useRef(null);
  const searchCircleRef = useRef(null);
  const routeOverlaysRef = useRef([]);
  const markersRef = useRef([]);
  const polylineRef = useRef(null);
  const onInteractionRef = useRef(onInteractionChange);
  const onDirectionsRef = useRef(onDirectionsLoaded);

  useEffect(() => {
    onInteractionRef.current = onInteractionChange;
  }, [onInteractionChange]);

  useEffect(() => {
    onDirectionsRef.current = onDirectionsLoaded;
  }, [onDirectionsLoaded]);

  const [sdkState, setSdkState] = useState("loading"); // 'loading' | 'ready' | 'fallback'
  const [pan, setPan] = useState({ x: -85, y: -40 });
  const [zoom, setZoom] = useState(1.1);
  const dragRef = useRef({ active: false, startX: 0, startY: 0, origX: 0, origY: 0 });

  const pickupLatLng = useMemo(() => {
    if (typeof pickup?.lat === "number" && typeof pickup?.lng === "number") {
      return { lat: pickup.lat, lng: pickup.lng };
    }
    return DEFAULT_CENTER;
  }, [pickup?.lat, pickup?.lng]);

  const dropoffLatLng = useMemo(() => {
    if (typeof dropoff?.lat === "number" && typeof dropoff?.lng === "number") {
      return { lat: dropoff.lat, lng: dropoff.lng };
    }
    return null;
  }, [dropoff?.lat, dropoff?.lng]);

  // Initialize real Google Maps JS SDK instance
  useEffect(() => {
    let cancelled = false;

    loadGoogleMapsSdk().then((maps) => {
      if (cancelled) return;
      if (!maps || !mapHostRef.current) {
        setSdkState("fallback");
        return;
      }

      mapsSdkRef.current = maps;
      if (!mapInstanceRef.current) {
        // Slightly shift center south so "You" marker sits centered above the collapsed bottom sheet
        const initialCenter = {
          lat: pickupLatLng.lat - 0.0042,
          lng: pickupLatLng.lng,
        };
        const map = new maps.Map(mapHostRef.current, {
          center: initialCenter,
          zoom: 14.5,
          styles: lightMapStyle,
          disableDefaultUI: true,
          clickableIcons: true,
          gestureHandling: "greedy",
        });

        map.addListener("dragstart", () => {
          onInteractionRef.current?.(true);
        });
        map.addListener("idle", () => {
          onInteractionRef.current?.(false);
        });

        mapInstanceRef.current = map;
        setSdkState("ready");
      }
    });

    return () => {
      cancelled = true;
    };
  }, [pickupLatLng.lat, pickupLatLng.lng]);

  // Manage "You" custom OverlayView pill on Google Map
  useEffect(() => {
    const map = mapInstanceRef.current;
    const maps = mapsSdkRef.current;
    if (sdkState !== "ready" || !map || !maps) return undefined;

    if (youOverlayRef.current) {
      youOverlayRef.current.setMap(null);
      youOverlayRef.current = null;
    }

    if (!showYouMarker) return undefined;

    class YouPillOverlay extends maps.OverlayView {
      constructor(position) {
        super();
        this.position = position;
        this.div = null;
      }
      onAdd() {
        const div = document.createElement("div");
        div.style.position = "absolute";
        div.style.transform = "translate(-50%, -100%)";
        div.style.pointerEvents = "none";
        div.style.display = "flex";
        div.style.flexDirection = "column";
        div.style.alignItems = "center";
        div.innerHTML = `
          <div style="display:flex;align-items:center;gap:4px;background:#2F50C1;color:#fff;padding:5px 11px;border-radius:9999px;border:1.5px solid #fff;box-shadow:0 3px 10px rgba(47,80,193,0.4);font-size:12px;font-weight:700;line-height:1;white-space:nowrap;">
            <span>You</span>
            <svg width="13" height="13" viewBox="0 0 24 24" fill="currentColor"><path d="M12 12c2.21 0 4-1.79 4-4s-1.79-4-4-4-4 1.79-4 4 1.79 4 4 4zm0 2c-2.67 0-8 1.34-8 4v2h16v-2c0-2.66-5.33-4-8-4z"/></svg>
          </div>
          <div style="width:0;height:0;border-left:6px solid transparent;border-right:6px solid transparent;border-top:8px solid #2F50C1;margin-top:-1px;"></div>
        `;
        this.div = div;
        const panes = this.getPanes();
        panes?.overlayMouseTarget?.appendChild(div);
      }
      draw() {
        if (!this.div) return;
        const proj = this.getProjection();
        if (!proj) return;
        const point = proj.fromLatLngToDivPixel(
          new maps.LatLng(this.position.lat, this.position.lng)
        );
        if (point) {
          this.div.style.left = `${point.x}px`;
          this.div.style.top = `${point.y}px`;
        }
      }
      onRemove() {
        if (this.div?.parentNode) {
          this.div.parentNode.removeChild(this.div);
        }
        this.div = null;
      }
    }

    const overlay = new YouPillOverlay(pickupLatLng);
    overlay.setMap(map);
    youOverlayRef.current = overlay;

    return () => {
      overlay.setMap(null);
      if (youOverlayRef.current === overlay) {
        youOverlayRef.current = null;
      }
    };
  }, [sdkState, showYouMarker, pickupLatLng]);

  // Manage pickup/dropoff markers & route polyline on Google Map
  useEffect(() => {
    const map = mapInstanceRef.current;
    const maps = mapsSdkRef.current;
    if (sdkState !== "ready" || !map || !maps) return undefined;

    markersRef.current.forEach((m) => m.setMap(null));
    markersRef.current = [];
    routeOverlaysRef.current.forEach((ov) => ov.setMap(null));
    routeOverlaysRef.current = [];
    if (searchOverlayRef.current) {
      searchOverlayRef.current.setMap(null);
      searchOverlayRef.current = null;
    }
    if (searchCircleRef.current) {
      searchCircleRef.current.setMap(null);
      searchCircleRef.current = null;
    }
    if (polylineRef.current) {
      polylineRef.current.setMap(null);
      polylineRef.current = null;
    }

    if (searching) {
      const radiusCircle = new maps.Circle({
        strokeColor: "#2F50C1",
        strokeOpacity: 0.45,
        strokeWeight: 1.5,
        fillColor: "#2F50C1",
        fillOpacity: 0.14,
        map,
        center: pickupLatLng,
        radius: 420,
      });
      searchCircleRef.current = radiusCircle;

      const centerDot = new maps.Marker({
        position: pickupLatLng,
        map,
        icon: {
          path: maps.SymbolPath.CIRCLE,
          scale: 7,
          fillColor: "#2F50C1",
          fillOpacity: 1,
          strokeColor: "#FFFFFF",
          strokeWeight: 3,
        },
      });
      markersRef.current = [centerDot];

      class FindingPillOverlay extends maps.OverlayView {
        constructor(pos) {
          super();
          this.pos = pos;
          this.div = null;
        }
        onAdd() {
          const div = document.createElement("div");
          div.style.position = "absolute";
          div.style.transform = "translate(-50%, -140%)";
          div.style.pointerEvents = "none";
          div.innerHTML = `
            <div style="display:flex;align-items:center;gap:6px;background:#fff;color:#111827;padding:5px 12px;border-radius:9999px;border:1px solid #E2E8F0;box-shadow:0 4px 12px rgba(0,0,0,0.14);font-size:11px;font-weight:700;white-space:nowrap;">
              <span style="width:7px;height:7px;border-radius:9999px;background:#10B981;display:inline-block;"></span>
              <span>Finding best driver...</span>
            </div>
          `;
          this.div = div;
          this.getPanes()?.overlayMouseTarget?.appendChild(div);
        }
        draw() {
          if (!this.div) return;
          const proj = this.getProjection();
          const pt = proj?.fromLatLngToDivPixel(new maps.LatLng(this.pos.lat, this.pos.lng));
          if (pt) {
            this.div.style.left = `${pt.x}px`;
            this.div.style.top = `${pt.y}px`;
          }
        }
        onRemove() {
          this.div?.parentNode?.removeChild(this.div);
          this.div = null;
        }
      }

      const findingPill = new FindingPillOverlay(pickupLatLng);
      findingPill.setMap(map);
      searchOverlayRef.current = findingPill;

      map.panTo({ lat: pickupLatLng.lat - 0.005, lng: pickupLatLng.lng });
      map.setZoom(14.5);
      return undefined;
    }

    if (!showRoute || !dropoffLatLng) {
      map.panTo({ lat: pickupLatLng.lat - 0.0042, lng: pickupLatLng.lng });
      map.setZoom(14.5);
      return undefined;
    }

    class PinLabelOverlay extends maps.OverlayView {
      constructor(pos, text, isPickup) {
        super();
        this.pos = pos;
        this.text = text;
        this.isPickup = isPickup;
        this.div = null;
      }
      onAdd() {
        const div = document.createElement("div");
        div.style.position = "absolute";
        div.style.transform = "translate(-50%, -100%)";
        div.style.pointerEvents = "none";
        div.style.display = "flex";
        div.style.flexDirection = "column";
        div.style.alignItems = "center";
        div.innerHTML = `
          <div style="background:#fff;color:#111827;padding:3px 9px;border-radius:9999px;border:1px solid #E2E8F0;box-shadow:0 2px 8px rgba(0,0,0,0.14);font-size:10.5px;font-weight:700;max-width:120px;overflow:hidden;text-overflow:ellipsis;white-space:nowrap;margin-bottom:4px;">${this.text}</div>
          <div style="width:24px;height:24px;border-radius:9999px;background:#2F50C1;border:2px solid #fff;box-shadow:0 3px 8px rgba(47,80,193,0.45);display:flex;align-items:center;justify-content:center;color:#fff;font-size:11px;">
            ${this.isPickup ? "●" : "▾"}
          </div>
        `;
        this.div = div;
        this.getPanes()?.overlayMouseTarget?.appendChild(div);
      }
      draw() {
        if (!this.div) return;
        const proj = this.getProjection();
        const pt = proj?.fromLatLngToDivPixel(new maps.LatLng(this.pos.lat, this.pos.lng));
        if (pt) {
          this.div.style.left = `${pt.x}px`;
          this.div.style.top = `${pt.y}px`;
        }
      }
      onRemove() {
        this.div?.parentNode?.removeChild(this.div);
        this.div = null;
      }
    }

    const pickupPill = new PinLabelOverlay(
      pickupLatLng,
      (pickup?.name || "Pickup").split(",")[0],
      true
    );
    const dropoffPill = new PinLabelOverlay(
      dropoffLatLng,
      (dropoff?.name || "Drop-off").split(",")[0],
      false
    );
    pickupPill.setMap(map);
    dropoffPill.setMap(map);
    routeOverlaysRef.current = [pickupPill, dropoffPill];

    let cancelled = false;
    const drawPath = (pathCoords) => {
      if (cancelled || !mapInstanceRef.current) return;
      const line = new maps.Polyline({
        path: pathCoords,
        geodesic: true,
        strokeColor: "#2F50C1",
        strokeOpacity: 0.92,
        strokeWeight: 4.5,
      });
      line.setMap(mapInstanceRef.current);
      polylineRef.current = line;

      const bounds = new maps.LatLngBounds();
      pathCoords.forEach((pt) => bounds.extend(pt));
      mapInstanceRef.current.fitBounds(bounds, { top: 92, bottom: 330, left: 36, right: 36 });
    };

    if (routeDirections?.path?.length) {
      drawPath(routeDirections.path);
    } else {
      fetchGoogleDirections(pickupLatLng, dropoffLatLng).then((dir) => {
        if (cancelled) return;
        if (dir?.path?.length) {
          onDirectionsRef.current?.(dir);
          drawPath(dir.path);
        } else {
          drawPath([pickupLatLng, dropoffLatLng]);
        }
      });
    }

    return () => {
      cancelled = true;
    };
  }, [
    sdkState,
    showRoute,
    searching,
    pickupLatLng,
    dropoffLatLng,
    pickup?.name,
    dropoff?.name,
    routeDirections,
  ]);

  // Trigger programmatic recenter when parent bumps recenterTrigger
  useEffect(() => {
    if (!recenterTrigger) return undefined;
    if (sdkState === "ready" && mapInstanceRef.current) {
      mapInstanceRef.current.panTo({
        lat: pickupLatLng.lat - (showRoute ? 0 : 0.0042),
        lng: pickupLatLng.lng,
      });
      mapInstanceRef.current.setZoom(14.5);
      return undefined;
    }
    const t = setTimeout(() => {
      setZoom(1.1);
      setPan({ x: -85, y: -40 });
    }, 0);
    return () => clearTimeout(t);
  }, [recenterTrigger, sdkState, pickupLatLng.lat, pickupLatLng.lng, showRoute]);

  // SVG Fallback Route
  const routePath = useMemo(() => {
    if (!pickup || !dropoff) return "";
    const px = pickup.x ?? 265;
    const py = pickup.y ?? 215;
    const dx = dropoff.x ?? 318;
    const dy = dropoff.y ?? 255;
    const mx = (px + dx) / 2 + 18;
    const my = (py + dy) / 2 - 24;
    return `M ${px} ${py} Q ${mx} ${my} ${dx} ${dy}`;
  }, [pickup, dropoff]);

  const vehiclePos = useMemo(() => {
    const px = pickup?.x ?? 265;
    const py = pickup?.y ?? 215;
    const dx = dropoff?.x ?? 318;
    const dy = dropoff?.y ?? 255;
    if (ridePhase === "driver_assigned") return { x: px - 24, y: py + 18 };
    if (ridePhase === "arrived") return { x: px, y: py };
    if (ridePhase === "in_progress") return { x: (px + dx) / 2 + 9, y: (py + dy) / 2 - 12 };
    return { x: px + 28, y: py - 18 };
  }, [pickup, dropoff, ridePhase]);

  const handlePointerDown = (e) => {
    if (sdkState === "ready" || e.target.closest("[data-map-control]")) return;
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

  const handleZoomIn = () => {
    if (sdkState === "ready" && mapInstanceRef.current) {
      const curr = mapInstanceRef.current.getZoom() || 14;
      mapInstanceRef.current.setZoom(Math.min(19, curr + 1));
      return;
    }
    setZoom((z) => Math.min(1.8, Number((z + 0.15).toFixed(2))));
  };

  const handleZoomOut = () => {
    if (sdkState === "ready" && mapInstanceRef.current) {
      const curr = mapInstanceRef.current.getZoom() || 14;
      mapInstanceRef.current.setZoom(Math.max(4, curr - 1));
      return;
    }
    setZoom((z) => Math.max(0.8, Number((z - 0.15).toFixed(2))));
  };

  const recenter = () => {
    if (sdkState === "ready" && mapInstanceRef.current) {
      mapInstanceRef.current.panTo({
        lat: pickupLatLng.lat - (showRoute ? 0 : 0.0042),
        lng: pickupLatLng.lng,
      });
      mapInstanceRef.current.setZoom(14.5);
      return;
    }
    setZoom(1.1);
    setPan({ x: -85, y: -40 });
  };

  return (
    <div
      onPointerDown={handlePointerDown}
      onPointerMove={handlePointerMove}
      onPointerUp={handlePointerUp}
      onPointerLeave={handlePointerUp}
      className="relative w-full h-full overflow-hidden bg-[#eaeef5] select-none touch-none"
    >
      {/* Dedicated Real Google Maps Mount Host */}
      <div
        ref={mapHostRef}
        className={`w-full h-full ${sdkState === "fallback" ? "hidden" : "block"}`}
      />

      {/* Fallback SVG Vector Map when Google Maps SDK is offline/blocked */}
      {sdkState === "fallback" && (
        <svg
          viewBox="0 0 600 500"
          style={{
            transform: `translate(${pan.x}px, ${pan.y}px) scale(${zoom})`,
            transformOrigin: "center center",
          }}
          className="w-[600px] h-[500px] transition-transform duration-75 ease-out cursor-grab active:cursor-grabbing"
        >
          <rect x="0" y="0" width="600" height="500" fill="#eef2f7" />
          <path d="M 30 90 L 170 70 L 190 190 L 40 210 Z" fill="#dcf2e4" />
          <path d="M 360 310 L 520 330 L 500 450 L 340 430 Z" fill="#dcf2e4" />
          <circle cx="150" cy="340" r="46" fill="#d7ecfb" />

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

          <g stroke="#fde68a" strokeWidth="9" fill="none" strokeLinecap="round">
            <path d="M 180 500 Q 250 320 265 215 T 455 50" />
            <path d="M 120 265 Q 300 250 560 265" />
          </g>

          <g className="text-[9px] font-semibold" fill="#64748b">
            <text x="275" y="165">M1 Highway</text>
            <text x="370" y="248">R24 Airport Link</text>
            <text x="195" y="345">Jan Smuts Ave</text>
          </g>

          {isDriverMode &&
            showHotspots &&
            DRIVER_HOTSPOTS.map((hs) => (
              <g key={hs.id}>
                <circle
                  cx={hs.x}
                  cy={hs.y}
                  r={hs.radius}
                  fill={driverOnline ? "rgba(241, 0, 0, 0.16)" : "rgba(47, 80, 193, 0.1)"}
                  stroke={driverOnline ? "#f10000" : "#2F50C1"}
                  strokeDasharray="4 3"
                  strokeWidth="1.5"
                />
              </g>
            ))}

          {searching && pickup && (
            <circle cx={pickup.x ?? 265} cy={pickup.y ?? 215} r="36" fill="rgba(47,80,193,0.16)">
              <animate attributeName="r" from="12" to="58" dur="1.6s" repeatCount="indefinite" />
              <animate attributeName="opacity" from="0.7" to="0" dur="1.6s" repeatCount="indefinite" />
            </circle>
          )}

          {showRoute && routePath && (
            <path
              d={routePath}
              stroke="#2F50C1"
              strokeWidth="3.2"
              strokeLinecap="round"
              strokeDasharray={ridePhase === "selecting" ? "6 5" : undefined}
              fill="none"
            />
          )}

          {(ridePhase === "driver_assigned" ||
            ridePhase === "arrived" ||
            ridePhase === "in_progress") && (
            <g transform={`translate(${vehiclePos.x}, ${vehiclePos.y})`}>
              <circle r="11" fill="#2F50C1" fillOpacity="0.2" />
              <circle r="6.5" fill="#2F50C1" stroke="#ffffff" strokeWidth="2" />
            </g>
          )}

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
                  fill={isPickup ? "#16a34a" : isDropoff ? "#2F50C1" : "#ffffff"}
                  stroke={isPickup || isDropoff ? "#ffffff" : "#475569"}
                  strokeWidth="2"
                />
                <rect
                  x={lm.x + 9}
                  y={lm.y - 9}
                  width={lm.name.length * 4.8 + 10}
                  height="16"
                  rx="5"
                  fill={isPickup ? "#16a34a" : isDropoff ? "#2F50C1" : "rgba(255,255,255,0.92)"}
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

          {showYouMarker && pickup && (
            <g
              transform={`translate(${pickup.x ?? 265}, ${(pickup.y ?? 215) - 12})`}
              className="pointer-events-none"
            >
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
      )}

      {/* Map Controls: Zoom +/- & Recenter */}
      {!hideControls && (
        <div
          data-map-control="true"
          className={`absolute right-3 ${minimalOverlay ? "top-[64px]" : "top-14"} flex flex-col gap-1.5 z-20`}
        >
          <button
            type="button"
            onClick={handleZoomIn}
            aria-label="Zoom in map"
            className="w-8 h-8 rounded-full bg-white/95 text-slate-800 shadow-md border border-slate-200 flex items-center justify-center hover:bg-slate-50"
          >
            <Plus className="w-3.5 h-3.5" />
          </button>
          <button
            type="button"
            onClick={handleZoomOut}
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
      )}
    </div>
  );
}
