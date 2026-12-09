import { useEffect, useState } from "react";
import {
  AlertTriangle,
  ArrowLeft,
  ArrowRight,
  Car,
  CheckCircle2,
  Clock,
  CreditCard,
  Headphones,
  History,
  MapPin,
  Menu,
  MessageCircle,
  Navigation,
  Phone,
  Plus,
  Search,
  Send,
  Shield,
  ShieldAlert,
  Star,
  User,
  Wallet,
  X,
} from "lucide-react";
import { useJikelezaPreviewStore } from "./store/jikelezaPreviewStore";
import {
  INCOMING_DRIVER_OFFERS,
  SA_LANDMARKS,
  VEHICLE_CATALOGUE,
} from "./data/jikelezaDemoData";
import InteractiveMap from "./components/InteractiveMap";
import OnboardingScreen from "./components/OnboardingScreen";
import RoleSelectionScreen from "./components/RoleSelectionScreen";
import LoginScreen from "./components/LoginScreen";
import OtpScreen from "./components/OtpScreen";
import VerificationSuccessScreen from "./components/VerificationSuccessScreen";
import EnableLocationScreen from "./components/EnableLocationScreen";
import { useEmulatorStore } from "../../stores/emulatorStore";

const AUTH_STEP_TITLES = {
  "role-selection": "Choose Role",
  login: "Login",
  otp: "Verify OTP",
  "verification-success": "Account Verified",
  "enable-location": "Enable Location",
};

const SCREEN_TITLES = {
  splash: "Splash",
  onboarding: "Onboarding",
  auth: "Demo Access",
  home: "Home Map",
  search: "Choose Route",
  history: "Ride History",
  "ride-detail": "Trip Details",
  wallet: "Wallet",
  safety: "Safety Center",
  profile: "Profile",
  support: "Support Chat",
};

export default function JikelezaPreview({ deviceProfile, resetNonce, registerControls }) {
  const store = useJikelezaPreviewStore();
  const setNavigationMeta = useEmulatorStore((s) => s.setNavigationMeta);

  useEffect(() => {
    registerControls?.({
      goBack: () => store.goBack(),
      goHome: () => store.goHome(),
      reload: () => store.showNotice("Jikeleza preview refreshed"),
    });
  }, [registerControls, store]);

  useEffect(() => {
    if (resetNonce > 0) {
      useJikelezaPreviewStore.getState().resetAll();
    }
  }, [resetNonce]);

  useEffect(() => {
    const canGoBackInAuth =
      store.screen === "auth" &&
      (store.authStep === "login" || store.authStep === "otp");
    const routeLabel =
      store.screen === "auth"
        ? AUTH_STEP_TITLES[store.authStep] || "Auth"
        : store.role === "driver" && store.screen === "home"
          ? "Driver Console"
          : SCREEN_TITLES[store.screen] || "Preview";

    setNavigationMeta("jikeleza", {
      canGoBack: store.historyStack.length > 0 || canGoBackInAuth,
      currentRouteLabel: routeLabel,
    });
  }, [
    store.screen,
    store.authStep,
    store.historyStack.length,
    store.role,
    setNavigationMeta,
  ]);

  // Auto-advance splash screen cleanly
  useEffect(() => {
    if (store.screen !== "splash") return undefined;
    const t = setTimeout(() => {
      useJikelezaPreviewStore.getState().navigate("onboarding");
    }, 950);
    return () => clearTimeout(t);
  }, [store.screen]);

  // Auto-advance searching -> driver_assigned after 1.6s
  useEffect(() => {
    if (store.ridePhase !== "searching") return undefined;
    const t = setTimeout(() => {
      if (useJikelezaPreviewStore.getState().ridePhase === "searching") {
        useJikelezaPreviewStore.getState().advanceDemoRidePhase();
      }
    }, 1600);
    return () => clearTimeout(t);
  }, [store.ridePhase]);

  return (
    <div className="relative flex-1 min-h-0 flex flex-col bg-white text-slate-900 overflow-hidden text-[13px]">
      {/* Demo Notice Toast */}
      {store.toastNotice && (
        <div className="pointer-events-none absolute top-2 inset-x-3 z-50 flex justify-center">
          <div className="px-3 py-1.5 rounded-full bg-slate-900/92 text-white text-[11px] font-medium shadow-lg backdrop-blur-md">
            {store.toastNotice}
          </div>
        </div>
      )}

      {store.screen === "splash" && <SplashView />}
      {store.screen === "onboarding" && (
        <OnboardingScreen deviceProfile={deviceProfile} />
      )}
      {store.screen === "auth" && <AuthView deviceProfile={deviceProfile} />}
      {store.screen === "home" &&
        (store.role === "driver" ? <DriverHomeView /> : <PassengerHomeView />)}
      {store.screen === "search" && <SearchDestinationView />}
      {store.screen === "history" && <RideHistoryView />}
      {store.screen === "ride-detail" && <RideDetailView />}
      {store.screen === "wallet" && <WalletView />}
      {store.screen === "safety" && <SafetyView />}
      {store.screen === "profile" && <ProfileView />}
      {store.screen === "support" && <SupportView />}
    </div>
  );
}

function SplashView() {
  const navigate = useJikelezaPreviewStore((s) => s.navigate);
  return (
    <div
      onClick={() => navigate("onboarding")}
      className="flex-1 flex flex-col items-center justify-center bg-white px-6 cursor-pointer"
    >
      <img
        src="/images/apps/jikeleza/logo-transparent.webp"
        alt="Jikeleza"
        className="w-40 h-40 object-contain animate-pulse"
      />
      <p className="mt-3 text-[11px] font-semibold tracking-widest uppercase text-[#194BFD]">
        Ride Safe · Move Free
      </p>
    </div>
  );
}

function AuthView({ deviceProfile }) {
  const authStep = useJikelezaPreviewStore((s) => s.authStep);

  if (authStep === "login") {
    return <LoginScreen deviceProfile={deviceProfile} />;
  }
  if (authStep === "otp") {
    return <OtpScreen />;
  }
  if (authStep === "verification-success") {
    return <VerificationSuccessScreen />;
  }
  if (authStep === "enable-location") {
    return <EnableLocationScreen />;
  }
  return <RoleSelectionScreen />;
}

function PassengerHomeView() {
  const store = useJikelezaPreviewStore();
  const fareSummary = store.getFareSummary();
  const [menuOpen, setMenuOpen] = useState(false);

  return (
    <div className="relative flex-1 min-h-0 flex flex-col overflow-hidden">
      {/* Top Overlay Bar */}
      <div className="absolute top-2.5 inset-x-3 z-30 flex items-center justify-between gap-2 pointer-events-none">
        <button
          type="button"
          onClick={() => setMenuOpen(true)}
          aria-label="Open Jikeleza menu"
          className="pointer-events-auto w-9 h-9 rounded-full bg-white shadow-md border border-slate-200 flex items-center justify-center text-slate-800"
        >
          <Menu className="w-4 h-4" />
        </button>

        <button
          type="button"
          onClick={() => store.switchRole("driver")}
          className="pointer-events-auto px-3 py-1.5 rounded-full bg-slate-900/90 text-white text-[11px] font-semibold shadow-md flex items-center gap-1.5"
        >
          <Car className="w-3 h-3 text-[#FFC300]" />
          <span>Switch to Driver</span>
        </button>

        <button
          type="button"
          onClick={() => store.navigate("safety")}
          aria-label="Safety SOS"
          className="pointer-events-auto w-9 h-9 rounded-full bg-[#f10000] text-white shadow-md flex items-center justify-center"
        >
          <ShieldAlert className="w-4 h-4" />
        </button>
      </div>

      {/* Interactive Map */}
      <div className="flex-1 min-h-[210px]">
        <InteractiveMap
          pickup={store.pickup}
          dropoff={store.dropoff}
          showRoute={store.ridePhase !== "idle"}
          searching={store.ridePhase === "searching"}
          ridePhase={store.ridePhase}
          onSelectLandmark={(lm) => {
            if (store.ridePhase === "idle" || store.ridePhase === "selecting") {
              if (lm.id !== store.pickup?.id) {
                store.setDropoff(lm);
                store.startRideSelection();
                store.showNotice(`Dropoff set to ${lm.name}`);
              }
            }
          }}
        />
      </div>

      {/* Dynamic Bottom Sheet */}
      <div className="relative z-20 bg-white rounded-t-[24px] -mt-4 shadow-[0_-8px_28px_rgba(15,23,42,0.14)] border-t border-slate-100 p-4 max-h-[58%] overflow-y-auto">
        <div className="w-10 h-1 rounded-full bg-slate-300 mx-auto mb-3" />

        {store.ridePhase === "idle" && (
          <div className="space-y-3">
            <div className="flex items-center justify-between">
              <div>
                <div className="text-[11px] font-semibold text-slate-400">
                  Pickup: {store.pickup.name}
                </div>
                <h3 className="text-[16px] font-extrabold text-slate-900">
                  Where are you going?
                </h3>
              </div>
              <button
                type="button"
                onClick={() => store.navigate("wallet")}
                className="px-2.5 py-1 rounded-full bg-emerald-50 text-emerald-700 text-[11px] font-bold"
              >
                R{store.walletBalance}
              </button>
            </div>

            <button
              type="button"
              onClick={() => store.navigate("search")}
              className="w-full flex items-center gap-2.5 px-3.5 py-3 rounded-2xl bg-slate-100 hover:bg-slate-200/70 text-left transition-colors"
            >
              <Search className="w-4 h-4 text-[#194BFD]" />
              <span className="text-[13px] font-semibold text-slate-700 flex-1 truncate">
                {store.dropoff?.name || "Search destination..."}
              </span>
              <span className="text-[10.5px] font-bold text-[#194BFD] bg-white px-2 py-0.5 rounded-full">
                Change
              </span>
            </button>

            {/* Quick Saved Destinations */}
            <div className="flex gap-2 overflow-x-auto pb-1">
              {SA_LANDMARKS.slice(1, 5).map((lm) => (
                <button
                  key={lm.id}
                  type="button"
                  onClick={() => {
                    store.setDropoff(lm);
                    store.startRideSelection();
                  }}
                  className="shrink-0 px-3 py-2 rounded-xl border border-slate-200 bg-slate-50 hover:border-[#194BFD] text-left"
                >
                  <div className="text-[11.5px] font-bold text-slate-800">{lm.name}</div>
                  <div className="text-[10px] text-slate-500">{lm.tag}</div>
                </button>
              ))}
            </div>

            <button
              type="button"
              onClick={store.startRideSelection}
              className="w-full py-3 rounded-2xl bg-[#194BFD] text-white font-bold text-[13.5px] shadow-md"
            >
              See Fares to {store.dropoff.name}
            </button>
          </div>
        )}

        {store.ridePhase === "selecting" && (
          <div className="space-y-3">
            <div className="flex items-center justify-between">
              <div className="min-w-0">
                <div className="text-[11px] text-slate-500 truncate">
                  {store.pickup.name} → {store.dropoff.name}
                </div>
                <div className="text-[13px] font-bold text-slate-900">
                  {fareSummary.distanceKm} km · ~{fareSummary.durationMin} min
                </div>
              </div>
              <button
                type="button"
                onClick={store.cancelRideSelection}
                className="text-[11px] font-semibold text-slate-500 hover:text-slate-800 px-2 py-1"
              >
                Cancel
              </button>
            </div>

            {/* Solo / Shared Toggle */}
            <div className="grid grid-cols-2 gap-1.5 p-1 rounded-xl bg-slate-100">
              {["solo", "shared"].map((t) => (
                <button
                  key={t}
                  type="button"
                  onClick={() => store.setTripType(t)}
                  className={`py-1.5 rounded-lg text-[11.5px] font-bold capitalize transition-colors ${
                    store.tripType === t
                      ? "bg-white text-slate-900 shadow-sm"
                      : "text-slate-500"
                  }`}
                >
                  {t === "solo" ? "Solo Ride" : "Shared Saver"}
                </button>
              ))}
            </div>

            {/* Vehicle Catalogue */}
            <div className="space-y-1.5">
              {VEHICLE_CATALOGUE.map((veh) => {
                const selected = store.selectedVehicleId === veh.id;
                const price =
                  store.tripType === "shared"
                    ? Math.ceil(fareSummary.fares[veh.fareKey] * 0.65 * store.passengerCount)
                    : fareSummary.fares[veh.fareKey];
                return (
                  <button
                    key={veh.id}
                    type="button"
                    onClick={() => store.setSelectedVehicleId(veh.id)}
                    className={`w-full p-2.5 rounded-2xl border flex items-center gap-2.5 text-left transition-colors ${
                      selected
                        ? "border-[#194BFD] bg-[#194BFD]/5"
                        : "border-slate-200 bg-white hover:bg-slate-50"
                    }`}
                  >
                    <img
                      src={veh.image}
                      alt={veh.name}
                      className="w-11 h-9 object-contain shrink-0"
                    />
                    <div className="flex-1 min-w-0">
                      <div className="font-bold text-[12.5px] text-slate-900 truncate">
                        {veh.name}
                      </div>
                      <div className="text-[10.5px] text-slate-500 truncate">
                        {veh.subtitle} · {veh.etaMin} min away
                      </div>
                    </div>
                    <div className="text-right shrink-0">
                      <div className="font-extrabold text-[13.5px] text-slate-900">
                        R{price}
                      </div>
                    </div>
                  </button>
                );
              })}
            </div>

            {/* Fare Offer Negotiation + Payment Row */}
            <div className="flex items-center justify-between gap-2 bg-slate-50 rounded-xl px-3 py-2 border border-slate-200/80">
              <div className="text-[11px]">
                <span className="text-slate-500">Offer Fare: </span>
                <span className="font-extrabold text-slate-900">
                  R{fareSummary.activeFare}
                </span>
              </div>
              <div className="flex items-center gap-1.5">
                <button
                  type="button"
                  onClick={() =>
                    store.setOfferedFare(Math.max(25, fareSummary.activeFare - 5))
                  }
                  className="px-2 py-0.5 rounded-md bg-white border border-slate-200 text-[11px] font-bold"
                >
                  -R5
                </button>
                <button
                  type="button"
                  onClick={() => store.setOfferedFare(fareSummary.activeFare + 5)}
                  className="px-2 py-0.5 rounded-md bg-white border border-slate-200 text-[11px] font-bold"
                >
                  +R5
                </button>
              </div>
            </div>

            <div className="flex items-center justify-between text-[11.5px] px-1">
              <span className="text-slate-500 flex items-center gap-1">
                <CreditCard className="w-3.5 h-3.5" />
                {store.paymentMethod}
              </span>
              <button
                type="button"
                onClick={() => {
                  const methods = ["Jikeleza Wallet", "Cash", "Demo Card •••• 4242"];
                  const next =
                    methods[(methods.indexOf(store.paymentMethod) + 1) % methods.length];
                  store.setPaymentMethod(next);
                }}
                className="text-[#194BFD] font-bold"
              >
                Switch Payment
              </button>
            </div>

            <button
              type="button"
              onClick={store.requestDemoRide}
              className="w-full py-3 rounded-2xl bg-[#194BFD] text-white font-bold text-[13.5px] shadow-md"
            >
              Request {fareSummary.vehicle.name} · R{fareSummary.activeFare} (Demo)
            </button>
          </div>
        )}

        {store.ridePhase === "searching" && (
          <div className="py-4 text-center space-y-3">
            <div className="w-12 h-12 rounded-full bg-[#194BFD]/12 text-[#194BFD] flex items-center justify-center mx-auto animate-pulse">
              <Navigation className="w-5 h-5" />
            </div>
            <div>
              <h3 className="font-extrabold text-[15px]">Finding nearby drivers...</h3>
              <p className="text-[11.5px] text-slate-500 mt-0.5">
                Broadcasting demo offer R{fareSummary.activeFare} near {store.pickup.name}
              </p>
            </div>
            <div className="flex gap-2 pt-1">
              <button
                type="button"
                onClick={store.cancelDemoRide}
                className="flex-1 py-2.5 rounded-xl bg-slate-100 text-slate-700 font-semibold text-[12px]"
              >
                Cancel
              </button>
              <button
                type="button"
                onClick={store.advanceDemoRidePhase}
                className="flex-1 py-2.5 rounded-xl bg-[#194BFD] text-white font-semibold text-[12px]"
              >
                Match Driver Now
              </button>
            </div>
          </div>
        )}

        {(store.ridePhase === "driver_assigned" ||
          store.ridePhase === "arrived" ||
          store.ridePhase === "in_progress") && (
          <div className="space-y-3">
            <div className="flex items-center justify-between">
              <span className="px-2.5 py-1 rounded-full bg-emerald-100 text-emerald-800 text-[10.5px] font-bold">
                {store.ridePhase === "driver_assigned"
                  ? "Driver En Route · 3 min"
                  : store.ridePhase === "arrived"
                  ? "Driver Arrived at Pickup"
                  : "Trip in Progress"}
              </span>
              <span className="text-[11.5px] font-bold text-slate-700">
                Ride PIN: <span className="text-[#194BFD]">{store.assignedDriver.otp}</span>
              </span>
            </div>

            <div className="p-3 rounded-2xl bg-slate-50 border border-slate-200 flex items-center gap-3">
              <div className="w-11 h-11 rounded-full bg-[#194BFD] text-white font-bold flex items-center justify-center shrink-0">
                {store.assignedDriver.name
                  .split(" ")
                  .map((n) => n[0])
                  .join("")}
              </div>
              <div className="flex-1 min-w-0">
                <div className="font-bold text-[13.5px] text-slate-900 truncate">
                  {store.assignedDriver.name} · {store.assignedDriver.rating}★
                </div>
                <div className="text-[11px] text-slate-500 truncate">
                  {store.assignedDriver.vehicle} · {store.assignedDriver.plate}
                </div>
              </div>
              <button
                type="button"
                onClick={() => store.navigate("safety")}
                className="p-2 rounded-xl bg-red-50 text-red-600"
                title="Safety Shield"
              >
                <Shield className="w-4 h-4" />
              </button>
            </div>

            <div className="flex gap-2">
              <button
                type="button"
                onClick={store.cancelDemoRide}
                className="px-3.5 py-2.5 rounded-xl bg-slate-100 text-slate-700 font-semibold text-[12px]"
              >
                Cancel
              </button>
              <button
                type="button"
                onClick={store.advanceDemoRidePhase}
                className="flex-1 py-2.5 rounded-xl bg-[#194BFD] text-white font-bold text-[12.5px]"
              >
                {store.ridePhase === "driver_assigned"
                  ? "Simulate Driver Arrival"
                  : store.ridePhase === "arrived"
                  ? "Start Trip (Verify PIN)"
                  : "Complete Demo Trip"}
              </button>
            </div>
          </div>
        )}

        {store.ridePhase === "completed" && (
          <div className="text-center space-y-3 py-1">
            <CheckCircle2 className="w-10 h-10 text-emerald-600 mx-auto" />
            <div>
              <h3 className="text-[16px] font-extrabold">You arrived safely!</h3>
              <p className="text-[12px] text-slate-500">
                Demo Fare: R{fareSummary.activeFare} via {store.paymentMethod}
              </p>
            </div>
            <div className="flex items-center justify-center gap-2 py-1">
              {[1, 2, 3, 4, 5].map((n) => (
                <button
                  key={n}
                  type="button"
                  onClick={() => store.finishCompletedRide(n)}
                  className="p-1.5 rounded-full hover:bg-amber-50 text-amber-400"
                  aria-label={`Rate ${n} stars`}
                >
                  <Star className="w-6 h-6 fill-amber-400" />
                </button>
              ))}
            </div>
            <button
              type="button"
              onClick={() => store.finishCompletedRide(5)}
              className="w-full py-2.5 rounded-xl bg-slate-900 text-white font-bold text-[12.5px]"
            >
              Done
            </button>
          </div>
        )}
      </div>

      {/* Slide-over Navigation Drawer */}
      {menuOpen && (
        <div className="absolute inset-0 z-40 bg-black/40 flex">
          <div className="w-[240px] bg-white h-full p-4 flex flex-col justify-between shadow-2xl">
            <div className="space-y-4">
              <div className="flex items-center justify-between">
                <img
                  src="/images/apps/jikeleza/logo-header.webp"
                  alt="Jikeleza"
                  className="h-6 object-contain"
                />
                <button type="button" onClick={() => setMenuOpen(false)}>
                  <X className="w-4 h-4 text-slate-500" />
                </button>
              </div>
              <div className="p-3 rounded-2xl bg-slate-100">
                <div className="font-bold text-[13.5px]">Sourav (Demo Rider)</div>
                <div className="text-[11px] text-slate-500">4.95 ★ · Johannesburg</div>
              </div>
              <nav className="space-y-1">
                {[
                  { id: "history", label: "Ride History", icon: History },
                  { id: "wallet", label: "Wallet & Payments", icon: Wallet },
                  { id: "safety", label: "Safety Center", icon: Shield },
                  { id: "profile", label: "Profile & Settings", icon: User },
                  { id: "support", label: "24/7 Support Chat", icon: Headphones },
                ].map((item) => (
                  <button
                    key={item.id}
                    type="button"
                    onClick={() => {
                      setMenuOpen(false);
                      store.navigate(item.id);
                    }}
                    className="w-full flex items-center gap-2.5 px-3 py-2.5 rounded-xl hover:bg-slate-100 text-left font-semibold text-[12.5px]"
                  >
                    <item.icon className="w-4 h-4 text-[#194BFD]" />
                    <span>{item.label}</span>
                  </button>
                ))}
              </nav>
            </div>
            <button
              type="button"
              onClick={() => {
                setMenuOpen(false);
                store.switchRole("driver");
              }}
              className="w-full py-2.5 rounded-xl bg-slate-900 text-white font-bold text-[12px]"
            >
              Switch to Driver App
            </button>
          </div>
          <div className="flex-1" onClick={() => setMenuOpen(false)} />
        </div>
      )}
    </div>
  );
}

function DriverHomeView() {
  const store = useJikelezaPreviewStore();
  const offer = INCOMING_DRIVER_OFFERS[store.driverOfferIndex];

  return (
    <div className="relative flex-1 min-h-0 flex flex-col overflow-hidden bg-slate-900">
      {/* Driver Top Bar */}
      <div className="absolute top-2.5 inset-x-3 z-30 flex items-center justify-between gap-2">
        <button
          type="button"
          onClick={() => store.switchRole("passenger")}
          className="px-3 py-1.5 rounded-full bg-white text-slate-900 text-[11px] font-bold shadow-md"
        >
          ← Passenger Mode
        </button>

        <div className="px-3 py-1.5 rounded-full bg-slate-900/90 text-white text-[11.5px] font-bold shadow-md">
          Today: R{store.driverEarningsToday} ({store.driverTripsToday} trips)
        </div>
      </div>

      {/* Map with Demand Hotspots */}
      <div className="flex-1 min-h-[220px]">
        <InteractiveMap
          pickup={
            store.driverRidePhase !== "idle"
              ? { ...SA_LANDMARKS[0], ...offer.pickupPoint, name: offer.pickup }
              : null
          }
          dropoff={
            store.driverRidePhase !== "idle"
              ? { ...SA_LANDMARKS[4], ...offer.dropoffPoint, name: offer.dropoff }
              : null
          }
          showRoute={store.driverRidePhase !== "idle"}
          isDriverMode
          driverOnline={store.driverOnline}
        />
      </div>

      {/* Driver Console Bottom Sheet */}
      <div className="relative z-20 bg-slate-950 text-white rounded-t-[24px] -mt-4 p-4 space-y-3 border-t border-white/10">
        {store.driverRidePhase === "idle" ? (
          <>
            <div className="flex items-center justify-between">
              <div>
                <div className="text-[11px] text-slate-400">
                  Toyota Tazz · GP 42 JK ZN
                </div>
                <div className="text-[15px] font-extrabold">
                  {store.driverOnline ? "Online · Scanning Hotspots" : "You are Offline"}
                </div>
              </div>
              <button
                type="button"
                onClick={store.toggleDriverOnline}
                className={`px-4 py-2 rounded-full text-[12px] font-bold transition-colors ${
                  store.driverOnline
                    ? "bg-emerald-500 text-slate-950"
                    : "bg-[#194BFD] text-white"
                }`}
              >
                {store.driverOnline ? "Go Offline" : "Go Online"}
              </button>
            </div>

            {store.driverOnline ? (
              <div className="p-3.5 rounded-2xl bg-white/[0.07] border border-white/15 space-y-2.5">
                <div className="flex items-center justify-between">
                  <span className="px-2 py-0.5 rounded-full bg-[#FFC300] text-slate-950 text-[10px] font-extrabold">
                    DEMO RIDE OFFER · {offer.tripType}
                  </span>
                  <span className="text-[16px] font-extrabold text-emerald-400">
                    R{offer.fare}
                  </span>
                </div>
                <div className="text-[12px] space-y-1">
                  <div className="font-bold">
                    {offer.passengerName} ({offer.passengerRating}★)
                  </div>
                  <div className="text-slate-300 text-[11px]">
                    Pickup: {offer.pickup}
                  </div>
                  <div className="text-slate-300 text-[11px]">
                    Dropoff: {offer.dropoff} · {offer.distanceKm} km
                  </div>
                </div>
                <div className="flex gap-2">
                  <button
                    type="button"
                    onClick={store.declineDriverOffer}
                    className="flex-1 py-2.5 rounded-xl bg-white/10 text-white font-semibold text-[12px]"
                  >
                    Decline
                  </button>
                  <button
                    type="button"
                    onClick={store.acceptDriverOffer}
                    className="flex-1 py-2.5 rounded-xl bg-emerald-500 text-slate-950 font-extrabold text-[12px]"
                  >
                    Accept Trip
                  </button>
                </div>
              </div>
            ) : (
              <p className="text-[11.5px] text-slate-400">
                Tap Go Online to view Johannesburg surge zones and receive simulated trip offers.
              </p>
            )}
          </>
        ) : (
          <div className="space-y-3">
            <div className="flex items-center justify-between">
              <span className="text-[11px] font-bold uppercase tracking-wider text-[#FFC300]">
                {store.driverRidePhase === "to_pickup"
                  ? "Navigate to Pickup"
                  : store.driverRidePhase === "otp_verify"
                  ? "Verify Rider PIN (4821)"
                  : store.driverRidePhase === "on_trip"
                  ? "Trip in Progress"
                  : "Trip Completed"}
              </span>
              <span className="font-extrabold text-emerald-400">R{offer.fare}</span>
            </div>
            <div className="text-[12px] text-slate-300">
              {offer.pickup} → {offer.dropoff}
            </div>
            <button
              type="button"
              onClick={store.advanceDriverPhase}
              className="w-full py-3 rounded-xl bg-[#194BFD] text-white font-bold text-[13px]"
            >
              {store.driverRidePhase === "to_pickup"
                ? "Mark Arrived at Pickup"
                : store.driverRidePhase === "otp_verify"
                ? "Confirm PIN & Start Trip"
                : store.driverRidePhase === "on_trip"
                ? "Complete Dropoff"
                : "Collect R" + offer.fare + " & Back to Radar"}
            </button>
          </div>
        )}
      </div>
    </div>
  );
}

function SearchDestinationView() {
  const store = useJikelezaPreviewStore();
  const [query, setQuery] = useState("");
  const [target, setTarget] = useState("dropoff");

  const filtered = SA_LANDMARKS.filter(
    (l) =>
      l.name.toLowerCase().includes(query.toLowerCase()) ||
      l.suburb.toLowerCase().includes(query.toLowerCase())
  );

  return (
    <div className="flex-1 flex flex-col bg-white overflow-hidden">
      <div className="p-4 border-b border-slate-100 space-y-2.5">
        <div className="flex items-center gap-2">
          <button
            type="button"
            onClick={() => store.goBack()}
            className="p-1.5 rounded-full hover:bg-slate-100"
          >
            <ArrowLeft className="w-4 h-4" />
          </button>
          <h3 className="font-extrabold text-[15px]">Plan Your Route</h3>
        </div>

        <div className="space-y-1.5">
          <button
            type="button"
            onClick={() => setTarget("pickup")}
            className={`w-full px-3 py-2 rounded-xl border text-left text-[12px] flex items-center gap-2 ${
              target === "pickup" ? "border-[#194BFD] bg-[#194BFD]/5" : "border-slate-200"
            }`}
          >
            <span className="w-2.5 h-2.5 rounded-full bg-emerald-500 shrink-0" />
            <span className="truncate font-semibold">{store.pickup.name}</span>
          </button>
          <button
            type="button"
            onClick={() => setTarget("dropoff")}
            className={`w-full px-3 py-2 rounded-xl border text-left text-[12px] flex items-center gap-2 ${
              target === "dropoff" ? "border-[#194BFD] bg-[#194BFD]/5" : "border-slate-200"
            }`}
          >
            <span className="w-2.5 h-2.5 rounded-full bg-[#f10000] shrink-0" />
            <span className="truncate font-semibold">{store.dropoff.name}</span>
          </button>
        </div>

        <div className="flex items-center gap-2 bg-slate-100 rounded-xl px-3 py-2">
          <Search className="w-3.5 h-3.5 text-slate-400" />
          <input
            type="text"
            placeholder={`Search ${target} landmark...`}
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            className="bg-transparent flex-1 text-[12.5px] outline-none"
          />
        </div>
      </div>

      <div className="flex-1 overflow-y-auto p-3 space-y-1.5">
        {filtered.map((lm) => (
          <button
            key={lm.id}
            type="button"
            onClick={() => {
              if (target === "pickup") store.setPickup(lm);
              else store.setDropoff(lm);
              store.startRideSelection();
              store.navigate("home");
            }}
            className="w-full p-3 rounded-2xl hover:bg-slate-50 border border-slate-100 flex items-center gap-3 text-left"
          >
            <div className="w-9 h-9 rounded-xl bg-slate-100 flex items-center justify-center shrink-0">
              <MapPin className="w-4 h-4 text-[#194BFD]" />
            </div>
            <div className="flex-1 min-w-0">
              <div className="font-bold text-[13px] truncate">{lm.name}</div>
              <div className="text-[11px] text-slate-500 truncate">{lm.suburb}</div>
            </div>
            <span className="text-[10px] font-semibold px-2 py-0.5 rounded-full bg-slate-100 text-slate-600">
              {lm.tag}
            </span>
          </button>
        ))}
      </div>
    </div>
  );
}

function RideHistoryView() {
  const { rideHistory, navigate, goBack } = useJikelezaPreviewStore();
  return (
    <div className="flex-1 flex flex-col bg-slate-50 overflow-hidden">
      <HeaderBar title="Ride History" onBack={goBack} />
      <div className="flex-1 overflow-y-auto p-3.5 space-y-2.5">
        {rideHistory.map((trip) => (
          <button
            key={trip.id}
            type="button"
            onClick={() => navigate("ride-detail", { selectedTripId: trip.id })}
            className="w-full p-3.5 rounded-2xl bg-white border border-slate-200/80 text-left space-y-1.5 hover:border-[#194BFD] transition-colors"
          >
            <div className="flex items-center justify-between text-[11px] text-slate-500">
              <span className="flex items-center gap-1">
                <Clock className="w-3 h-3" /> {trip.date}
              </span>
              <span className="font-extrabold text-slate-900 text-[13px]">R{trip.fare}</span>
            </div>
            <div className="font-bold text-[13px] text-slate-900 truncate">
              {trip.pickup} → {trip.dropoff}
            </div>
            <div className="text-[11px] text-slate-500 flex items-center justify-between">
              <span>{trip.vehicle} · {trip.driver}</span>
              <span className="text-emerald-600 font-semibold">{trip.status}</span>
            </div>
          </button>
        ))}
      </div>
    </div>
  );
}

function RideDetailView() {
  const { rideHistory, selectedTripId, goBack } = useJikelezaPreviewStore();
  const trip = rideHistory.find((t) => t.id === selectedTripId) || rideHistory[0];
  return (
    <div className="flex-1 flex flex-col bg-slate-50 overflow-hidden">
      <HeaderBar title="Trip Receipt (Demo)" onBack={goBack} />
      <div className="p-4 space-y-3 overflow-y-auto">
        <div className="p-4 rounded-2xl bg-white border border-slate-200 space-y-2.5">
          <div className="flex items-center justify-between">
            <span className="text-[11px] text-slate-500">{trip.date}</span>
            <span className="px-2 py-0.5 rounded-full bg-emerald-100 text-emerald-700 text-[10.5px] font-bold">
              {trip.status}
            </span>
          </div>
          <div className="text-[22px] font-extrabold text-slate-900">R{trip.fare}.00</div>
          <div className="pt-2 border-t border-slate-100 text-[12px] space-y-1">
            <div><span className="text-slate-400">Pickup:</span> {trip.pickup}</div>
            <div><span className="text-slate-400">Dropoff:</span> {trip.dropoff}</div>
            <div><span className="text-slate-400">Distance:</span> {trip.distanceKm} km ({trip.durationMin} min)</div>
            <div><span className="text-slate-400">Vehicle:</span> {trip.vehicle}</div>
            <div><span className="text-slate-400">Driver:</span> {trip.driver}</div>
            <div><span className="text-slate-400">Payment:</span> {trip.paymentMethod}</div>
          </div>
        </div>
      </div>
    </div>
  );
}

function WalletView() {
  const { walletBalance, transactions, topUpDemoWallet, goBack } = useJikelezaPreviewStore();
  return (
    <div className="flex-1 flex flex-col bg-slate-50 overflow-hidden">
      <HeaderBar title="Jikeleza Wallet" onBack={goBack} />
      <div className="flex-1 overflow-y-auto p-4 space-y-4">
        <div className="p-4 rounded-2xl bg-gradient-to-br from-[#194BFD] to-[#0f2ea8] text-white space-y-3 shadow-lg">
          <div className="flex items-center justify-between">
            <span className="text-[11px] uppercase tracking-wider opacity-80">
              Demo Recharge Balance
            </span>
            <span className="px-2 py-0.5 rounded-full bg-white/15 text-[10px] font-bold">
              ZAR · Preview
            </span>
          </div>
          <div className="text-[28px] font-extrabold">R{walletBalance.toFixed(2)}</div>
          <div className="flex gap-2">
            <button
              type="button"
              onClick={() => topUpDemoWallet(50)}
              className="flex-1 py-2 rounded-xl bg-white/18 hover:bg-white/25 font-bold text-[12px] flex items-center justify-center gap-1"
            >
              <Plus className="w-3.5 h-3.5" /> Add R50
            </button>
            <button
              type="button"
              onClick={() => topUpDemoWallet(100)}
              className="flex-1 py-2 rounded-xl bg-white text-[#194BFD] font-bold text-[12px] flex items-center justify-center gap-1"
            >
              <Plus className="w-3.5 h-3.5" /> Add R100
            </button>
          </div>
        </div>

        <div className="space-y-2">
          <div className="text-[11.5px] font-bold uppercase tracking-wider text-slate-400">
            Recent Transactions
          </div>
          {transactions.map((tx) => (
            <div
              key={tx.id}
              className="p-3 rounded-xl bg-white border border-slate-200/80 flex items-center justify-between"
            >
              <div>
                <div className="font-semibold text-[12.5px] text-slate-900">{tx.title}</div>
                <div className="text-[10.5px] text-slate-500">{tx.date}</div>
              </div>
              <span
                className={`font-extrabold text-[13px] ${
                  tx.amount > 0 ? "text-emerald-600" : "text-slate-900"
                }`}
              >
                {tx.amount > 0 ? `+R${tx.amount}` : `-R${Math.abs(tx.amount)}`}
              </span>
            </div>
          ))}
        </div>
      </div>
    </div>
  );
}

function SafetyView() {
  const { trustedContacts, goBack, showNotice } = useJikelezaPreviewStore();
  return (
    <div className="flex-1 flex flex-col bg-slate-50 overflow-hidden">
      <HeaderBar title="Safety Center" onBack={goBack} />
      <div className="flex-1 overflow-y-auto p-4 space-y-3.5">
        <div className="p-4 rounded-2xl bg-red-600 text-white space-y-2">
          <div className="flex items-center gap-2 font-extrabold text-[15px]">
            <AlertTriangle className="w-5 h-5" />
            <span>Emergency SOS (Simulated)</span>
          </div>
          <p className="text-[11.5px] opacity-90">
            In the native app, SOS alerts trusted contacts and shares live GPS telemetry. Disabled for real calls in preview mode.
          </p>
          <button
            type="button"
            onClick={() => showNotice("Demo SOS test triggered — no real emergency call placed")}
            className="w-full py-2.5 rounded-xl bg-white text-red-600 font-extrabold text-[12.5px]"
          >
            Test Demo SOS Alert
          </button>
        </div>

        <div className="p-3.5 rounded-2xl bg-white border border-slate-200 space-y-2.5">
          <div className="font-bold text-[13px]">Trusted Contacts</div>
          {trustedContacts.map((c) => (
            <div key={c.id} className="flex items-center justify-between text-[12px] py-1 border-t border-slate-100">
              <div>
                <div className="font-semibold">{c.name}</div>
                <div className="text-[10.5px] text-slate-500">{c.relation} · {c.phone}</div>
              </div>
              <Phone className="w-3.5 h-3.5 text-[#194BFD]" />
            </div>
          ))}
        </div>
      </div>
    </div>
  );
}

function ProfileView() {
  const { role, switchRole, navigate, goBack, resetAll } = useJikelezaPreviewStore();
  return (
    <div className="flex-1 flex flex-col bg-slate-50 overflow-hidden">
      <HeaderBar title="Account & Profile" onBack={goBack} />
      <div className="flex-1 overflow-y-auto p-4 space-y-3">
        <div className="p-4 rounded-2xl bg-white border border-slate-200 flex items-center gap-3">
          <div className="w-12 h-12 rounded-full bg-[#194BFD] text-white font-extrabold flex items-center justify-center text-[16px]">
            SD
          </div>
          <div>
            <div className="font-extrabold text-[14.5px]">Sourav Dubey (Demo)</div>
            <div className="text-[11.5px] text-slate-500">
              Active Role: <span className="capitalize font-semibold">{role}</span>
            </div>
          </div>
        </div>

        <button
          type="button"
          onClick={() => switchRole(role === "passenger" ? "driver" : "passenger")}
          className="w-full p-3.5 rounded-2xl bg-white border border-slate-200 flex items-center justify-between font-bold text-[13px]"
        >
          <span>Switch to {role === "passenger" ? "Driver Mode" : "Passenger Mode"}</span>
          <ArrowRight className="w-4 h-4 text-[#194BFD]" />
        </button>

        <button
          type="button"
          onClick={() => navigate("support")}
          className="w-full p-3.5 rounded-2xl bg-white border border-slate-200 flex items-center justify-between font-bold text-[13px]"
        >
          <span>Support Chat</span>
          <MessageCircle className="w-4 h-4 text-[#194BFD]" />
        </button>

        <button
          type="button"
          onClick={resetAll}
          className="w-full py-2.5 rounded-xl bg-red-50 text-red-600 font-bold text-[12.5px]"
        >
          Sign Out & Restart Demo
        </button>
      </div>
    </div>
  );
}

function SupportView() {
  const { supportMessages, sendSupportMessage, goBack } = useJikelezaPreviewStore();
  const [text, setText] = useState("");
  return (
    <div className="flex-1 flex flex-col bg-slate-50 overflow-hidden">
      <HeaderBar title="Jikeleza Support" onBack={goBack} />
      <div className="flex-1 overflow-y-auto p-3.5 space-y-2.5">
        {supportMessages.map((m) => (
          <div
            key={m.id}
            className={`max-w-[82%] p-3 rounded-2xl text-[12px] leading-snug ${
              m.sender === "user"
                ? "ml-auto bg-[#194BFD] text-white rounded-br-sm"
                : "bg-white border border-slate-200 text-slate-800 rounded-bl-sm"
            }`}
          >
            {m.text}
          </div>
        ))}
      </div>
      <form
        onSubmit={(e) => {
          e.preventDefault();
          sendSupportMessage(text);
          setText("");
        }}
        className="p-2.5 bg-white border-t border-slate-200 flex items-center gap-2"
      >
        <input
          type="text"
          value={text}
          onChange={(e) => setText(e.target.value)}
          placeholder="Ask support (Demo)..."
          className="flex-1 bg-slate-100 rounded-xl px-3 py-2 text-[12px] outline-none"
        />
        <button
          type="submit"
          aria-label="Send message"
          className="p-2 rounded-xl bg-[#194BFD] text-white"
        >
          <Send className="w-4 h-4" />
        </button>
      </form>
    </div>
  );
}

function HeaderBar({ title, onBack }) {
  return (
    <div className="h-12 px-3 bg-white border-b border-slate-200 flex items-center gap-2 shrink-0">
      <button
        type="button"
        onClick={onBack}
        aria-label="Go back"
        className="p-1.5 rounded-full hover:bg-slate-100"
      >
        <ArrowLeft className="w-4 h-4" />
      </button>
      <h3 className="font-extrabold text-[14.5px] text-slate-900">{title}</h3>
    </div>
  );
}
