import { useEffect, useRef, useState } from "react";
import {
  ArrowLeft,
  Briefcase,
  ChevronRight,
  Dumbbell,
  Home,
  Info,
  Loader2,
  MapPin,
  Plus,
  Star,
  User,
  Users,
  X,
} from "lucide-react";
import { POPULAR_DESTINATIONS, SA_LANDMARKS } from "../data/jikelezaDemoData";
import {
  createSessionToken,
  fetchGoogleDirections,
  fetchGooglePlaceDetails,
  fetchGooglePlaceSuggestions,
} from "../services/googleMapsService";
import InteractiveMap from "./InteractiveMap";

const SHARED_FARE = 24;
const SOLO_FARE = 50;

function formatDistance(meters) {
  if (!meters) return null;
  if (meters < 1000) return `${Math.round(meters)} m`;
  return `${(meters / 1000).toFixed(1)} km`;
}

function getFavouriteIcon(type, label = "") {
  const t = (type || "").toUpperCase();
  const l = label.toLowerCase();
  if (t === "HOME" || l.includes("home")) return Home;
  if (t === "OFFICE" || l.includes("office") || l.includes("work")) return Briefcase;
  if (t === "GYM" || l.includes("gym")) return Dumbbell;
  return Star;
}

/**
 * Redesigned Destination Search screen matching SearchDestination.tsx & screenshot,
 * powered by live Google Maps Places Autocomplete + Place Details + Directions API.
 */
export default function SearchDestination({ store }) {
  const [pickupText, setPickupText] = useState(
    store.pickup?.id === "sandton" ? "Current Location" : store.pickup?.name || "Current Location"
  );
  const [dropoffText, setDropoffText] = useState("");
  const [focusedInput, setFocusedInput] = useState("dropoff"); // 'pickup' | 'dropoff' | null
  const [suggestions, setSuggestions] = useState([]);
  const [loadingPlaces, setLoadingPlaces] = useState(false);
  const [addFavOpen, setAddFavOpen] = useState(false);
  const [favType, setFavType] = useState("HOME");
  const [favQuery, setFavQuery] = useState("");
  const [favResults, setFavResults] = useState([]);

  const dropoffInputRef = useRef(null);
  const sessionTokenRef = useRef(createSessionToken());

  const isSolo = store.tripType === "solo";
  const currentFare = isSolo ? SOLO_FARE : SHARED_FARE;

  useEffect(() => {
    const t = setTimeout(() => {
      dropoffInputRef.current?.focus();
    }, 180);
    return () => clearTimeout(t);
  }, []);

  // Debounced live Google Places Autocomplete for Pickup / Drop-off
  useEffect(() => {
    const activeText = focusedInput === "pickup" ? pickupText : dropoffText;
    const trimmed = activeText.trim();

    if (!focusedInput || trimmed.length < 2 || trimmed === "Current Location") {
      return undefined;
    }

    let cancelled = false;
    const timer = setTimeout(async () => {
      setLoadingPlaces(true);
      const origin = store.pickup?.lat && store.pickup?.lng ? store.pickup : null;
      const results = await fetchGooglePlaceSuggestions(
        trimmed,
        origin,
        sessionTokenRef.current
      );
      if (cancelled) return;
      setSuggestions(results);
      setLoadingPlaces(false);
    }, 320);

    return () => {
      cancelled = true;
      clearTimeout(timer);
    };
  }, [pickupText, dropoffText, focusedInput, store.pickup]);

  // Debounced Google Places search inside "Add Favourite" modal
  useEffect(() => {
    const trimmed = favQuery.trim();
    if (!addFavOpen || trimmed.length < 2) {
      return undefined;
    }
    let cancelled = false;
    const timer = setTimeout(async () => {
      const res = await fetchGooglePlaceSuggestions(trimmed, store.pickup, sessionTokenRef.current);
      if (!cancelled) setFavResults(res);
    }, 300);
    return () => {
      cancelled = true;
      clearTimeout(timer);
    };
  }, [addFavOpen, favQuery, store.pickup]);

  const selectDestinationLocation = async (location) => {
    store.setDropoff(location);
    setDropoffText(location.name || location.address || "");
    const dir = await fetchGoogleDirections(store.pickup, location);
    if (dir) {
      store.setRouteDirections(dir);
    }
    store.startRideSelection();
    store.navigate("home");
  };

  const handleSuggestionPress = async (item) => {
    const token = sessionTokenRef.current;
    sessionTokenRef.current = createSessionToken();
    setLoadingPlaces(true);

    const details = await fetchGooglePlaceDetails(item.place_id, token);
    setLoadingPlaces(false);

    const location = details || {
      id: item.place_id,
      name: item.structured_formatting?.main_text || item.description,
      suburb: item.structured_formatting?.secondary_text || item.description,
      lat: -26.1467,
      lng: 28.0416,
      tag: "Google Place",
    };

    if (focusedInput === "pickup") {
      store.setPickup(location);
      setPickupText(location.name);
      setSuggestions([]);
      setFocusedInput("dropoff");
      dropoffInputRef.current?.focus();
      return;
    }

    await selectDestinationLocation(location);
  };

  const filteredPopular = POPULAR_DESTINATIONS.filter((item) =>
    item.name.toLowerCase().includes(dropoffText.trim().toLowerCase())
  );

  const filteredFavourites = (store.savedFavourites || []).filter(
    (item) =>
      (item.label && item.label.toLowerCase().includes(dropoffText.trim().toLowerCase())) ||
      (item.address && item.address.toLowerCase().includes(dropoffText.trim().toLowerCase()))
  );

  // Fallback local landmark matches if Google Places returned nothing for a query
  const localMatches =
    dropoffText.trim().length >= 2 && suggestions.length === 0 && !loadingPlaces
      ? [...SA_LANDMARKS, ...POPULAR_DESTINATIONS].filter(
          (l) =>
            l.name.toLowerCase().includes(dropoffText.trim().toLowerCase()) ||
            (l.suburb && l.suburb.toLowerCase().includes(dropoffText.trim().toLowerCase()))
        )
      : [];

  return (
    <div className="relative flex-1 min-h-0 flex flex-col bg-[#F8F9FB] overflow-hidden">
      {/* Top Map Peek + Circular Royal Blue Back Button */}
      <div className="relative h-[92px] shrink-0 overflow-hidden">
        <InteractiveMap
          pickup={store.pickup}
          dropoff={store.dropoff}
          showRoute={false}
          showYouMarker={false}
          minimalOverlay
        />
        <button
          type="button"
          onClick={() => store.goBack()}
          aria-label="Back to map"
          className="absolute top-3 left-4 z-30 w-[38px] h-[38px] rounded-full bg-[#2F50C1] text-white shadow-[0_4px_12px_rgba(47,80,193,0.35)] flex items-center justify-center hover:brightness-105 active:scale-95 transition-all"
        >
          <ArrowLeft className="w-[18px] h-[18px]" />
        </button>
      </div>

      {/* Rounded Bottom-Sheet Surface */}
      <div className="relative z-20 -mt-4 flex-1 min-h-0 bg-[#F8F9FB] rounded-t-[24px] shadow-[0_-6px_24px_rgba(15,23,42,0.12)] flex flex-col overflow-hidden">
        {/* Handle */}
        <div className="w-full pt-2.5 pb-2 flex justify-center shrink-0">
          <span className="w-9 h-[3.5px] rounded-full bg-[#E2E8F0]" />
        </div>

        <div className="flex-1 min-h-0 overflow-y-auto px-4 pb-6 space-y-3.5">
          {/* Pickup / Drop-off Dual Input Card */}
          <div className="bg-white rounded-[18px] border border-[#E2E8F0]/90 shadow-[0_4px_16px_rgba(15,23,42,0.06)] p-3.5 flex">
            {/* Vertical Green -> Blue Route Rail */}
            <div className="w-5 flex flex-col items-center pt-2.5 shrink-0">
              <span className="w-[10px] h-[10px] rounded-full bg-[#10B981]" />
              <span className="w-[1.5px] flex-1 bg-[#E2E8F0] my-1.5 min-h-[26px]" />
              <span className="w-[10px] h-[10px] rounded-full bg-[#2F50C1]" />
            </div>

            <div className="flex-1 min-w-0 pl-2.5">
              {/* Pickup Row */}
              <div className="flex items-center gap-2 pb-2.5 border-b border-[#E2E8F0]">
                <div className="flex-1 min-w-0">
                  <div className="text-[10px] font-bold uppercase tracking-wider text-[#64748B]">
                    PICKUP
                  </div>
                  <input
                    type="text"
                    value={pickupText}
                    placeholder="Enter pickup location"
                    onFocus={() => {
                      setFocusedInput("pickup");
                      setSuggestions([]);
                      if (pickupText === "Current Location") setPickupText("");
                    }}
                    onChange={(e) => {
                      const val = e.target.value;
                      setPickupText(val);
                      if (val.trim().length < 2) {
                        setSuggestions([]);
                        setLoadingPlaces(false);
                      }
                    }}
                    className="w-full bg-transparent text-[13.5px] font-semibold text-[#111827] placeholder:text-[#94A3B8] outline-none mt-0.5"
                  />
                </div>
                {pickupText && (
                  <button
                    type="button"
                    aria-label="Clear pickup"
                    onClick={() => {
                      setPickupText("");
                      setSuggestions([]);
                      setFocusedInput("pickup");
                    }}
                    className="w-4 h-4 rounded-full bg-[#64748B] text-white flex items-center justify-center shrink-0 hover:bg-slate-700"
                  >
                    <X className="w-2.5 h-2.5 stroke-[2.5]" />
                  </button>
                )}
              </div>

              {/* Drop-off Row */}
              <div className="flex items-center gap-2 pt-2.5">
                <div className="flex-1 min-w-0">
                  <div className="text-[10px] font-bold uppercase tracking-wider text-[#64748B]">
                    DROP-OFF
                  </div>
                  <input
                    ref={dropoffInputRef}
                    type="text"
                    value={dropoffText}
                    placeholder="Where are you going?"
                    onFocus={() => {
                      setFocusedInput("dropoff");
                      if (dropoffText.trim().length < 2) setSuggestions([]);
                    }}
                    onChange={(e) => {
                      const val = e.target.value;
                      setDropoffText(val);
                      if (val.trim().length < 2) {
                        setSuggestions([]);
                        setLoadingPlaces(false);
                      }
                    }}
                    className="w-full bg-transparent text-[13.5px] font-semibold text-[#111827] placeholder:text-[#94A3B8] outline-none mt-0.5"
                  />
                </div>
                {dropoffText && (
                  <button
                    type="button"
                    aria-label="Clear drop-off"
                    onClick={() => {
                      setDropoffText("");
                      setSuggestions([]);
                      setFocusedInput("dropoff");
                      dropoffInputRef.current?.focus();
                    }}
                    className="w-4 h-4 rounded-full bg-[#64748B] text-white flex items-center justify-center shrink-0 hover:bg-slate-700"
                  >
                    <X className="w-2.5 h-2.5 stroke-[2.5]" />
                  </button>
                )}
              </div>
            </div>
          </div>

          {/* Shared / Solo Trip Toggle + Info Banner */}
          {focusedInput !== "pickup" && (
            <div className="space-y-2">
              <div className="bg-white rounded-[14px] border border-[#E2E8F0] px-3.5 py-2.5 flex items-center justify-between">
                <div className="flex items-center gap-2">
                  {isSolo ? (
                    <User className="w-[18px] h-[18px] text-[#2F50C1]" />
                  ) : (
                    <Users className="w-[18px] h-[18px] text-[#111827]" />
                  )}
                  <span className="text-[13.5px] font-semibold text-[#111827]">
                    {isSolo ? "Solo Trip" : "Shared Trip"}
                  </span>
                </div>

                <div className="flex items-center gap-2.5">
                  <span className="text-[12.5px] font-bold text-[#2F50C1]">
                    {isSolo ? `R ${SOLO_FARE}` : `R ${SHARED_FARE}/person`}
                  </span>
                  <button
                    type="button"
                    role="switch"
                    aria-checked={isSolo}
                    aria-label="Toggle Solo or Shared Trip"
                    onClick={() => {
                      store.setTripType(isSolo ? "shared" : "solo");
                      if (!isSolo) store.setPassengerCount(1);
                    }}
                    className={`w-[38px] h-[22px] rounded-full p-0.5 transition-colors flex items-center ${
                      isSolo ? "bg-[#2F50C1]/35 justify-end" : "bg-[#E2E8F0] justify-start"
                    }`}
                  >
                    <span
                      className={`w-[18px] h-[18px] rounded-full shadow-sm transition-colors ${
                        isSolo ? "bg-[#2F50C1]" : "bg-[#F8FAFC]"
                      }`}
                    />
                  </button>
                </div>
              </div>

              <div className="rounded-[10px] bg-[#2F50C1]/10 px-3 py-2 flex items-center gap-2 text-[11.5px] font-medium text-[#2F50C1]">
                <Info className="w-3.5 h-3.5 shrink-0" />
                <span>
                  {isSolo
                    ? "Dedicated ride — no other passengers"
                    : `Up to 4 passengers per trip · R ${SHARED_FARE} per person`}
                </span>
              </div>
            </div>
          )}

          {/* Live Google Places Autocomplete Suggestions */}
          {loadingPlaces && (
            <div className="bg-white rounded-[14px] border border-[#E2E8F0] p-3.5 flex items-center gap-2.5 text-[12px] text-[#64748B]">
              <Loader2 className="w-4 h-4 text-[#2F50C1] animate-spin" />
              <span>Searching Google Places...</span>
            </div>
          )}

          {suggestions.length > 0 && (
            <div className="bg-white rounded-[14px] border border-[#E2E8F0] overflow-hidden divide-y divide-[#E2E8F0]">
              {suggestions.map((item) => {
                const distLabel = formatDistance(item.distance_meters);
                return (
                  <button
                    key={item.place_id}
                    type="button"
                    onClick={() => handleSuggestionPress(item)}
                    className="w-full px-3.5 py-3 flex items-center gap-3 text-left hover:bg-slate-50 transition-colors"
                  >
                    <span className="w-[34px] h-[34px] rounded-[10px] bg-[#2F50C1]/10 text-[#2F50C1] flex items-center justify-center shrink-0">
                      <MapPin className="w-[17px] h-[17px]" />
                    </span>
                    <div className="flex-1 min-w-0">
                      <div className="text-[13.5px] font-semibold text-[#111827] truncate">
                        {item.structured_formatting?.main_text}
                      </div>
                      <div className="text-[11px] text-[#64748B] truncate mt-0.5">
                        {item.structured_formatting?.secondary_text}
                      </div>
                    </div>
                    {distLabel && (
                      <span className="px-2 py-0.5 rounded-[8px] bg-[#2F50C1]/10 text-[#2F50C1] text-[10.5px] font-semibold shrink-0">
                        {distLabel}
                      </span>
                    )}
                  </button>
                );
              })}
            </div>
          )}

          {/* Local landmark fallback if query matches built-in places without Places results */}
          {localMatches.length > 0 && (
            <div className="bg-white rounded-[14px] border border-[#E2E8F0] overflow-hidden divide-y divide-[#E2E8F0]">
              {localMatches.map((lm) => (
                <button
                  key={lm.id}
                  type="button"
                  onClick={() => {
                    if (focusedInput === "pickup") {
                      store.setPickup(lm);
                      setPickupText(lm.name);
                      setFocusedInput("dropoff");
                    } else {
                      selectDestinationLocation(lm);
                    }
                  }}
                  className="w-full px-3.5 py-3 flex items-center gap-3 text-left hover:bg-slate-50 transition-colors"
                >
                  <span className="w-[34px] h-[34px] rounded-[10px] bg-[#2F50C1]/10 text-[#2F50C1] flex items-center justify-center shrink-0">
                    <MapPin className="w-[17px] h-[17px]" />
                  </span>
                  <div className="flex-1 min-w-0">
                    <div className="text-[13.5px] font-semibold text-[#111827] truncate">
                      {lm.name}
                    </div>
                    <div className="text-[11px] text-[#64748B] truncate mt-0.5">
                      {lm.suburb}
                    </div>
                  </div>
                  <span className="px-2.5 py-1 rounded-[8px] bg-[#2F50C1]/10 text-[#2F50C1] text-[12px] font-bold shrink-0">
                    R {currentFare}
                  </span>
                </button>
              ))}
            </div>
          )}

          {/* Default Favourite Locations & Popular Locations */}
          {suggestions.length === 0 && !loadingPlaces && focusedInput !== "pickup" && (
            <>
              {/* Favourite Locations */}
              <div className="space-y-2 pt-0.5">
                <div className="flex items-center justify-between">
                  <h4 className="text-[14.5px] font-bold text-[#111827]">
                    Favourite Locations
                  </h4>
                  {filteredFavourites.length > 0 && (
                    <button
                      type="button"
                      onClick={() => setAddFavOpen(true)}
                      className="text-[12px] font-bold text-[#2F50C1]"
                    >
                      + Add New
                    </button>
                  )}
                </div>

                {filteredFavourites.length > 0 ? (
                  <div className="bg-white rounded-[14px] border border-[#E2E8F0] overflow-hidden divide-y divide-[#E2E8F0]">
                    {filteredFavourites.map((fav) => {
                      const FavIcon = getFavouriteIcon(fav.type, fav.label);
                      return (
                        <button
                          key={fav.id}
                          type="button"
                          onClick={() => selectDestinationLocation(fav)}
                          className="w-full px-3.5 py-3 flex items-center gap-3 text-left hover:bg-slate-50 transition-colors"
                        >
                          <span className="w-[34px] h-[34px] rounded-[10px] bg-[#2F50C1]/10 text-[#2F50C1] flex items-center justify-center shrink-0">
                            <FavIcon className="w-[17px] h-[17px]" />
                          </span>
                          <div className="flex-1 min-w-0">
                            <div className="text-[13.5px] font-semibold text-[#111827] truncate">
                              {fav.label}
                            </div>
                            <div className="text-[11px] text-[#64748B] truncate mt-0.5">
                              {fav.address}
                            </div>
                          </div>
                          <span className="px-2.5 py-1 rounded-[8px] bg-[#2F50C1]/10 text-[#2F50C1] text-[12px] font-bold shrink-0">
                            R {currentFare}
                          </span>
                        </button>
                      );
                    })}
                  </div>
                ) : !dropoffText ? (
                  <div className="bg-white rounded-[14px] border border-[#E2E8F0] overflow-hidden">
                    <button
                      type="button"
                      onClick={() => setAddFavOpen(true)}
                      className="w-full px-3.5 py-3 flex items-center gap-3 text-left hover:bg-slate-50 transition-colors"
                    >
                      <span className="w-[34px] h-[34px] rounded-[10px] bg-[#2F50C1]/10 text-[#2F50C1] flex items-center justify-center shrink-0">
                        <Plus className="w-[17px] h-[17px]" />
                      </span>
                      <div className="flex-1 min-w-0">
                        <div className="text-[13.5px] font-semibold text-[#111827]">
                          Add a favourite place
                        </div>
                        <div className="text-[11px] text-[#64748B] mt-0.5">
                          Save Home, Work or favourite spots
                        </div>
                      </div>
                      <ChevronRight className="w-4 h-4 text-[#64748B] shrink-0" />
                    </button>
                  </div>
                ) : null}
              </div>

              {/* Popular Locations */}
              <div className="space-y-2 pt-0.5">
                <h4 className="text-[14.5px] font-bold text-[#111827]">
                  Popular Locations
                </h4>
                <div className="bg-white rounded-[14px] border border-[#E2E8F0] overflow-hidden divide-y divide-[#E2E8F0]">
                  {filteredPopular.map((item) => (
                    <button
                      key={item.id}
                      type="button"
                      onClick={() => selectDestinationLocation(item)}
                      className="w-full px-3.5 py-3 flex items-center gap-3 text-left hover:bg-slate-50 transition-colors"
                    >
                      <span className="w-[34px] h-[34px] rounded-[10px] bg-[#2F50C1]/10 text-[#2F50C1] flex items-center justify-center shrink-0">
                        <MapPin className="w-[17px] h-[17px]" />
                      </span>
                      <div className="flex-1 min-w-0">
                        <div className="text-[13.5px] font-semibold text-[#111827] truncate">
                          {item.name}
                        </div>
                        <div className="text-[11px] text-[#64748B] truncate mt-0.5">
                          {isSolo
                            ? "Solo ride · Dedicated vehicle"
                            : "Shared ride · Carpooling"}
                        </div>
                      </div>
                      <span className="px-2.5 py-1 rounded-[8px] bg-[#2F50C1]/10 text-[#2F50C1] text-[12px] font-bold shrink-0">
                        R {currentFare}
                      </span>
                    </button>
                  ))}
                  {filteredPopular.length === 0 && (
                    <div className="p-4 text-center text-[12.5px] text-[#64748B]">
                      No destinations match &quot;{dropoffText}&quot;
                    </div>
                  )}
                </div>
              </div>
            </>
          )}
        </div>
      </div>

      {/* Add Favourite Place Modal (Google Places + Presets) */}
      {addFavOpen && (
        <div
          onClick={() => setAddFavOpen(false)}
          className="absolute inset-0 z-50 bg-black/45 flex items-end justify-center p-3"
        >
          <div
            onClick={(e) => e.stopPropagation()}
            className="w-full rounded-2xl bg-white p-4 shadow-2xl space-y-3"
          >
            <div className="flex items-center justify-between">
              <h4 className="font-bold text-[14.5px] text-[#111827]">
                Save Favourite Place
              </h4>
              <button type="button" onClick={() => setAddFavOpen(false)}>
                <X className="w-4 h-4 text-slate-400" />
              </button>
            </div>

            <div className="flex gap-1.5">
              {[
                { id: "HOME", label: "Home" },
                { id: "OFFICE", label: "Office" },
                { id: "GYM", label: "Gym" },
              ].map((t) => (
                <button
                  key={t.id}
                  type="button"
                  onClick={() => setFavType(t.id)}
                  className={`flex-1 py-1.5 rounded-lg text-[11.5px] font-bold border ${
                    favType === t.id
                      ? "bg-[#2F50C1] text-white border-[#2F50C1]"
                      : "bg-slate-50 text-[#111827] border-slate-200"
                  }`}
                >
                  {t.label}
                </button>
              ))}
            </div>

            <input
              type="text"
              value={favQuery}
              onChange={(e) => {
                const val = e.target.value;
                setFavQuery(val);
                if (val.trim().length < 2) setFavResults([]);
              }}
              placeholder="Search Google Places..."
              className="w-full px-3 py-2 rounded-xl bg-[#F8F9FB] border border-[#E2E8F0] text-[12.5px] outline-none focus:border-[#2F50C1]"
            />

            <div className="space-y-1.5 max-h-[190px] overflow-y-auto">
              {favResults.map((p) => (
                <button
                  key={p.place_id}
                  type="button"
                  onClick={async () => {
                    const det = await fetchGooglePlaceDetails(p.place_id, sessionTokenRef.current);
                    if (det) {
                      store.saveFavouriteLocation(favType, {
                        ...det,
                        label: favType.charAt(0) + favType.slice(1).toLowerCase(),
                        address: det.suburb || det.name,
                      });
                      store.showNotice(`${favType} saved: ${det.name}`);
                      setAddFavOpen(false);
                      setFavQuery("");
                    }
                  }}
                  className="w-full p-2.5 rounded-xl bg-slate-50 hover:bg-[#2F50C1]/8 border border-slate-200/80 text-left flex items-center justify-between gap-2"
                >
                  <div className="min-w-0">
                    <div className="font-semibold text-[12px] text-[#111827] truncate">
                      {p.structured_formatting?.main_text}
                    </div>
                    <div className="text-[10.5px] text-[#64748B] truncate">
                      {p.structured_formatting?.secondary_text}
                    </div>
                  </div>
                  <span className="text-[10.5px] font-bold text-[#2F50C1] shrink-0">Save</span>
                </button>
              ))}

              {favResults.length === 0 &&
                SA_LANDMARKS.map((lm) => (
                  <button
                    key={lm.id}
                    type="button"
                    onClick={() => {
                      store.saveFavouriteLocation(favType, {
                        ...lm,
                        label: favType.charAt(0) + favType.slice(1).toLowerCase(),
                        address: `${lm.name}, ${lm.suburb}`,
                      });
                      store.showNotice(`${favType} saved: ${lm.name}`);
                      setAddFavOpen(false);
                      setFavQuery("");
                    }}
                    className="w-full p-2.5 rounded-xl bg-slate-50 hover:bg-[#2F50C1]/8 border border-slate-200/80 text-left flex items-center justify-between gap-2"
                  >
                    <div className="min-w-0">
                      <div className="font-semibold text-[12px] text-[#111827] truncate">
                        {lm.name}
                      </div>
                      <div className="text-[10.5px] text-[#64748B] truncate">{lm.suburb}</div>
                    </div>
                    <span className="text-[10.5px] font-bold text-[#2F50C1] shrink-0">Save</span>
                  </button>
                ))}
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
