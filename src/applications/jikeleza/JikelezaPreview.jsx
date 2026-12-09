import { useEffect, useState } from "react";
import {
  AlertTriangle,
  ArrowLeft,
  Bell,
  CheckCircle2,
  History,
  Phone,
  Plus,
  Send,
  Shield,
  Star,
  User,
} from "lucide-react";
import { useJikelezaPreviewStore } from "./store/jikelezaPreviewStore";
import {
  INCOMING_DRIVER_OFFERS,
  SA_LANDMARKS,
} from "./data/jikelezaDemoData";
import InteractiveMap from "./components/InteractiveMap";
import HomeBottomSheet from "./components/HomeBottomSheet";
import FareSelectionSheet from "./components/FareSelectionSheet";
import PaymentBottomSheet from "./components/PaymentBottomSheet";
import SearchingRiderOverlay from "./components/SearchingRiderOverlay";
import RideCancellationFlow from "./components/RideCancellationFlow";
import SearchDestination from "./components/SearchDestination";
import ProfileMenuScreen from "./components/ProfileMenuScreen";
import RideHistoryScreen from "./components/RideHistoryScreen";
import NotificationsScreen from "./components/NotificationsScreen";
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
  history: "My Rides",
  notifications: "Notifications",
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
      {store.screen === "notifications" && <NotificationsView />}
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
  const [isMapInteracting, setIsMapInteracting] = useState(false);
  const [paymentSheetOpen, setPaymentSheetOpen] = useState(false);
  const [cancelStep, setCancelStep] = useState(null); // null | 'confirm' | 'reason' | 'cancelled'
  const hasUnreadNotifs =
    (store.notifications || []).length === 0 ||
    store.notifications.some((n) => n.isUnread);

  const activeRideContent = (
    <>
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
                onClick={() => setCancelStep("confirm")}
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
    </>
  );

  return (
    <div className="relative flex-1 min-h-0 flex flex-col overflow-hidden">
      {/* Top Bar matching TopBar.tsx (shown in idle & searching; hidden during SummaryTopBar selecting) */}
      {store.ridePhase !== "selecting" && (
        <div
          className={`absolute top-2.5 inset-x-4 z-30 flex items-center justify-between pointer-events-none transition-all duration-200 ${
            isMapInteracting && store.ridePhase === "idle"
              ? "opacity-0 -translate-y-4"
              : "opacity-100 translate-y-0"
          }`}
        >
          <button
            type="button"
            onClick={() => store.navigate("profile")}
            aria-label="Open Profile"
            className="pointer-events-auto w-[40px] h-[40px] rounded-full bg-[#2F50C1] text-white shadow-[0_4px_12px_rgba(47,80,193,0.35)] flex items-center justify-center hover:brightness-105 active:scale-95 transition-all"
          >
            <User className="w-[19px] h-[19px]" />
          </button>

          <div className="flex items-center gap-2.5">
            <button
              type="button"
              onClick={() => store.navigate("history")}
              aria-label="Ride History"
              className="pointer-events-auto w-[40px] h-[40px] rounded-full bg-white border border-[#E2E8F0] shadow-[0_4px_12px_rgba(0,0,0,0.08)] flex items-center justify-center text-[#2F50C1] hover:bg-slate-50 active:scale-95 transition-all"
            >
              <History className="w-[19px] h-[19px]" />
            </button>

            <button
              type="button"
              onClick={() => store.navigate("notifications")}
              aria-label="Notifications"
              className="relative pointer-events-auto w-[40px] h-[40px] rounded-full bg-white border border-[#E2E8F0] shadow-[0_4px_12px_rgba(0,0,0,0.08)] flex items-center justify-center text-[#2F50C1] hover:bg-slate-50 active:scale-95 transition-all"
            >
              {hasUnreadNotifs && (
                <span className="absolute top-[8px] right-[8px] w-[7.5px] h-[7.5px] rounded-full bg-[#EF4444] ring-1 ring-white" />
              )}
              <Bell className="w-[19px] h-[19px]" />
            </button>
          </div>
        </div>
      )}

      {/* Full-Height Interactive Map */}
      <div className="flex-1 min-h-0 relative">
        <InteractiveMap
          pickup={store.pickup}
          dropoff={store.dropoff}
          routeDirections={store.routeDirections}
          showRoute={store.ridePhase !== "idle" && store.ridePhase !== "searching"}
          searching={store.ridePhase === "searching"}
          ridePhase={store.ridePhase}
          showYouMarker={store.ridePhase === "idle"}
          minimalOverlay={store.ridePhase === "idle" || store.ridePhase === "selecting" || store.ridePhase === "searching"}
          onInteractionChange={setIsMapInteracting}
          onDirectionsLoaded={store.setRouteDirections}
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

      {/* Idle Expandable Home Bottom Sheet */}
      {store.ridePhase === "idle" && (
        <HomeBottomSheet
          isIdle
          isHidden={isMapInteracting}
          savedFavourites={store.savedFavourites}
          onSaveFavourite={store.saveFavouriteLocation}
          onSearchPress={() => store.navigate("search")}
          onSelectSavedLocation={(lm) => {
            store.setDropoff(lm);
            store.startRideSelection();
          }}
          onOpenSafety={() => store.navigate("safety")}
          onShowNotice={store.showNotice}
        />
      )}

      {/* Fare Negotiation & Vehicle Selection Sheet */}
      {store.ridePhase === "selecting" && (
        <FareSelectionSheet
          store={store}
          fareSummary={fareSummary}
          onOpenPayment={() => setPaymentSheetOpen(true)}
        />
      )}

      {/* Searching Rider Overlay */}
      {store.ridePhase === "searching" && (
        <SearchingRiderOverlay
          store={store}
          fareSummary={fareSummary}
          onOpenCancel={() => setCancelStep("confirm")}
        />
      )}

      {/* Driver Assigned / Arrived / In Progress / Completed Bottom Sheet */}
      {store.ridePhase !== "idle" &&
        store.ridePhase !== "selecting" &&
        store.ridePhase !== "searching" && (
          <HomeBottomSheet isIdle={false} activeRideContent={activeRideContent} />
        )}

      {/* Payment Method Selection Bottom Sheet */}
      <PaymentBottomSheet
        isVisible={paymentSheetOpen}
        currentFare={fareSummary.activeFare}
        walletBalance={store.walletBalance}
        paymentMethod={store.paymentMethod}
        onSelectPaymentMethod={store.setPaymentMethod}
        onClose={() => setPaymentSheetOpen(false)}
        onOpenWallet={() => store.navigate("wallet")}
        onConfirm={() => {
          setPaymentSheetOpen(false);
          store.requestDemoRide();
        }}
      />

      {/* 3-Step Ride Cancellation Flow */}
      <RideCancellationFlow
        step={cancelStep}
        pickup={store.pickup}
        drop={store.dropoff}
        onClose={() => setCancelStep(null)}
        onConfirmStep={() => setCancelStep("reason")}
        onSubmitReason={(reason) => {
          store.cancelDemoRide(reason);
          setCancelStep("cancelled");
        }}
        onFinishGoHome={() => {
          setCancelStep(null);
          store.goHome();
        }}
      />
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
  return <SearchDestination store={store} />;
}

function RideHistoryView() {
  const store = useJikelezaPreviewStore();
  return <RideHistoryScreen store={store} />;
}

function NotificationsView() {
  const store = useJikelezaPreviewStore();
  return <NotificationsScreen store={store} />;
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
  const store = useJikelezaPreviewStore();
  return <ProfileMenuScreen store={store} />;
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
