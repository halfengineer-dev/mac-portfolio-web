import { useState } from "react";
import { useJikelezaPreviewStore } from "../store/jikelezaPreviewStore";
import { reverseGeocodeLatLng } from "../services/googleMapsService";

const PRIMARY_BLUE = "#2F50C1";

/**
 * Mirrors Jikeleza's LocationPermissionModal.tsx:
 * Requests real browser geolocation permission when "Enable Location" is tapped,
 * reverse-geocodes via Google Maps Geocoder, and centers the map on the user's real location.
 */
export default function EnableLocationScreen() {
  const finishLocationPrompt = useJikelezaPreviewStore(
    (s) => s.finishLocationPrompt
  );
  const [locating, setLocating] = useState(false);

  const handleEnableLocation = () => {
    if (
      locating ||
      typeof navigator === "undefined" ||
      !navigator.geolocation
    ) {
      finishLocationPrompt(false);
      return;
    }

    setLocating(true);
    navigator.geolocation.getCurrentPosition(
      async (pos) => {
        const lat = pos.coords.latitude;
        const lng = pos.coords.longitude;
        const geocoded = await reverseGeocodeLatLng(lat, lng);
        const resolved = geocoded || {
          id: "user-gps",
          name: "Current Location",
          suburb: `${lat.toFixed(4)}, ${lng.toFixed(4)}`,
          lat,
          lng,
          tag: "GPS",
        };
        setLocating(false);
        finishLocationPrompt(true, { ...resolved, id: "user-gps" });
      },
      () => {
        setLocating(false);
        finishLocationPrompt(false);
      },
      { enableHighAccuracy: true, timeout: 10000, maximumAge: 30000 }
    );
  };

  return (
    <div
      style={{
        fontFamily: "'Urbanist', -apple-system, BlinkMacSystemFont, sans-serif",
      }}
      className="flex-1 min-h-0 flex flex-col items-center justify-center bg-white px-[26px] text-center"
    >
      {/* MaterialCommunityIcons "map-marker-radius" SVG */}
      <svg
        viewBox="0 0 24 24"
        className="w-[82px] h-[82px] mb-[14px]"
        fill="none"
        aria-hidden="true"
      >
        <path
          fillRule="evenodd"
          clipRule="evenodd"
          d="M12 2C8.686 2 6 4.686 6 8c0 4.5 6 10.6 6 10.6S18 12.5 18 8c0-3.314-2.686-6-6-6zm0 8.2a2.2 2.2 0 1 1 0-4.4 2.2 2.2 0 0 1 0 4.4z"
          fill={PRIMARY_BLUE}
        />
        <path
          d="M16.2 14.3c2.25.55 3.8 1.56 3.8 2.7 0 1.66-3.58 3-8 3s-8-1.34-8-3c0-1.14 1.55-2.15 3.8-2.7"
          stroke={PRIMARY_BLUE}
          strokeWidth="2.1"
          strokeLinecap="round"
        />
      </svg>

      <h1 className="text-[22px] font-bold text-[#111827] mb-[12px]">
        Enable Your Location
      </h1>

      <p className="text-[13.5px] text-[#64748B] leading-[21px] mb-[32px] max-w-[295px]">
        To provide you with the best ride-hailing experience, Jikeleza needs to
        access your device&apos;s location. Your location is only used when the
        app is open.
      </p>

      <div className="w-full space-y-[12px]">
        <button
          type="button"
          disabled={locating}
          onClick={handleEnableLocation}
          style={{
            backgroundColor: PRIMARY_BLUE,
            boxShadow: "0 4px 12px rgba(47, 80, 193, 0.3)",
          }}
          className="w-full h-[50px] rounded-full text-white text-[15.5px] font-semibold hover:brightness-110 active:scale-[0.985] transition-all cursor-pointer disabled:opacity-75"
        >
          {locating ? "Detecting Location..." : "Enable Location"}
        </button>

        <button
          type="button"
          disabled={locating}
          onClick={() => finishLocationPrompt(false)}
          style={{
            borderColor: PRIMARY_BLUE,
            color: PRIMARY_BLUE,
            boxShadow: "0 3px 10px rgba(0, 0, 0, 0.08)",
          }}
          className="w-full h-[50px] rounded-full bg-white border text-[15.5px] font-semibold hover:bg-[#F8FAFF] active:scale-[0.985] transition-all cursor-pointer disabled:opacity-50"
        >
          Not Now
        </button>
      </div>
    </div>
  );
}
