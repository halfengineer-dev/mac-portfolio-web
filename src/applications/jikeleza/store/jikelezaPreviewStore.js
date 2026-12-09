import { create } from "zustand";
import {
  calculateJikelezaFare,
  DEMO_DRIVERS,
  INCOMING_DRIVER_OFFERS,
  INITIAL_RIDE_HISTORY,
  INITIAL_WALLET_TX,
  SA_LANDMARKS,
  VEHICLE_CATALOGUE,
} from "../data/jikelezaDemoData.js";
import { assertPreviewSafeAction } from "../../../services/emulator/previewConfig.js";
import { hapticsAdapter } from "../../../services/emulator/nativeAdapters.js";

function computeRouteMetrics(pickup, dropoff) {
  if (!pickup || !dropoff) return { distanceKm: 6.2, durationMin: 14 };
  const dx = (dropoff.x - pickup.x) * 0.065;
  const dy = (dropoff.y - pickup.y) * 0.065;
  const dist = Math.max(2.1, Number(Math.hypot(dx, dy).toFixed(1)));
  const dur = Math.max(6, Math.round(dist * 1.9 + 3));
  return { distanceKm: dist, durationMin: dur };
}

const DEFAULT_PICKUP = SA_LANDMARKS[0]; // Sandton City Mall
const DEFAULT_DROPOFF = SA_LANDMARKS[1]; // Rosebank Gautrain

export const useJikelezaPreviewStore = create((set, get) => ({
  screen: "splash", // 'splash' | 'onboarding' | 'auth' | 'home' | 'search' | 'history' | 'ride-detail' | 'wallet' | 'safety' | 'profile' | 'support'
  historyStack: [],
  role: "passenger", // 'passenger' | 'driver'
  isAuthenticated: false,
  onboardingIndex: 0,
  authStep: "role-selection", // 'role-selection' | 'login' | 'otp' | 'verification-success' | 'enable-location'
  authPhone: "820000001",
  authCountryCode: "+27",
  authReferralCode: "",
  locationPermissionGranted: false,

  // Passenger Booking State
  pickup: DEFAULT_PICKUP,
  dropoff: DEFAULT_DROPOFF,
  tripType: "solo", // 'solo' | 'shared'
  passengerCount: 1,
  selectedVehicleId: 2, // Toyota Tazz default per VehicleSelector business rule
  paymentMethod: "Jikeleza Wallet",
  offeredFare: null,
  ridePhase: "idle", // 'idle' | 'selecting' | 'searching' | 'driver_assigned' | 'arrived' | 'in_progress' | 'completed'
  rideProgress: 0,
  assignedDriver: DEMO_DRIVERS[0],
  lastRating: 5,

  // Account, Wallet, History, Safety
  walletBalance: 340,
  transactions: INITIAL_WALLET_TX,
  rideHistory: INITIAL_RIDE_HISTORY,
  selectedTripId: null,
  trustedContacts: [
    { id: "tc-1", name: "Aarav (Emergency Contact)", relation: "Family", phone: "+27 83 ••• •812" },
    { id: "tc-2", name: "Priya N.", relation: "Friend", phone: "+27 72 ••• •349" },
  ],
  supportMessages: [
    {
      id: "m-1",
      sender: "agent",
      text: "Sawubona! Welcome to Jikeleza Demo Support. Ask about fares, safety SOS, or driver verification.",
      time: "Just now",
    },
  ],
  toastNotice: null,

  // Driver Mode State
  driverOnline: false,
  driverOfferIndex: 0,
  driverRidePhase: "idle", // 'idle' | 'to_pickup' | 'otp_verify' | 'on_trip' | 'summary'
  driverEarningsToday: 1240,
  driverTripsToday: 7,

  showNotice: (msg) => {
    set({ toastNotice: msg });
    setTimeout(() => {
      if (get().toastNotice === msg) set({ toastNotice: null });
    }, 2600);
  },

  navigate: (nextScreen, extra = {}) => {
    const curr = get().screen;
    set((s) => ({
      screen: nextScreen,
      historyStack: curr === nextScreen ? s.historyStack : [...s.historyStack, curr].slice(-12),
      ...extra,
    }));
  },

  goBack: () => {
    const curr = get().screen;
    const authStep = get().authStep;
    if (curr === "auth") {
      if (authStep === "otp") {
        set({ authStep: "login" });
        return true;
      }
      if (authStep === "login") {
        set({ authStep: "role-selection" });
        return true;
      }
    }
    const stack = get().historyStack;
    if (stack.length === 0) return false;
    const prev = stack[stack.length - 1];
    set({ screen: prev, historyStack: stack.slice(0, -1) });
    return true;
  },

  goHome: () => {
    const isAuth = get().isAuthenticated;
    set({
      screen: isAuth ? "home" : "auth",
      historyStack: [],
    });
  },

  setOnboardingIndex: (idx) => set({ onboardingIndex: idx }),

  completeOnboarding: () =>
    set({ screen: "auth", authStep: "role-selection", historyStack: [] }),

  selectAuthRole: (role) =>
    set({
      role,
      authPhone: role === "driver" ? "820000002" : "820000001",
    }),

  proceedFromRoleSelection: (role) =>
    set({
      role,
      authPhone: role === "driver" ? "820000002" : "820000001",
      authStep: "login",
    }),

  setAuthPhone: (authPhone) => set({ authPhone }),
  setAuthCountryCode: (authCountryCode) => set({ authCountryCode }),
  setAuthReferralCode: (authReferralCode) => set({ authReferralCode }),

  sendAuthOtp: () => set({ authStep: "otp" }),

  completeOtpVerification: () => set({ authStep: "verification-success" }),

  finishVerificationSuccess: () => set({ authStep: "enable-location" }),

  finishLocationPrompt: (granted) => {
    const role = get().role || "passenger";
    set({ locationPermissionGranted: granted });
    get().enterDemoAs(role);
    set({
      toastNotice: granted
        ? role === "driver"
          ? "Location enabled — Driver Demo Mode active"
          : "Location enabled — Sandton, Johannesburg"
        : role === "driver"
          ? "Using default Johannesburg location — Driver Demo Mode"
          : "Using default Johannesburg location — Passenger Demo Mode",
    });
  },

  enterDemoAs: (role = "passenger") => {
    assertPreviewSafeAction("jikeleza", `enter_demo_${role}`);
    hapticsAdapter.trigger("light");
    set({
      role,
      isAuthenticated: true,
      screen: "home",
      historyStack: [],
      authStep: "role-selection",
      toastNotice:
        role === "driver"
          ? "Driver Demo Mode active — simulated dispatch only"
          : "Passenger Demo Mode active — Sandton, Johannesburg",
    });
  },

  switchRole: (nextRole) => {
    hapticsAdapter.trigger("light");
    set({
      role: nextRole,
      screen: "home",
      historyStack: [],
      ridePhase: "idle",
      driverRidePhase: "idle",
      toastNotice: `Switched to ${nextRole === "driver" ? "Driver Partner" : "Passenger"} preview`,
    });
  },

  setAuthStep: (authStep) => set({ authStep }),

  setPickup: (pickup) => set({ pickup, offeredFare: null }),
  setDropoff: (dropoff) => set({ dropoff, offeredFare: null }),

  setTripType: (tripType) => set({ tripType, offeredFare: null }),
  setPassengerCount: (passengerCount) => set({ passengerCount, offeredFare: null }),
  setSelectedVehicleId: (selectedVehicleId) => set({ selectedVehicleId, offeredFare: null }),
  setPaymentMethod: (paymentMethod) => set({ paymentMethod }),
  setOfferedFare: (offeredFare) => set({ offeredFare }),

  getFareSummary: () => {
    const { pickup, dropoff, selectedVehicleId, tripType, passengerCount, offeredFare } = get();
    const { distanceKm, durationMin } = computeRouteMetrics(pickup, dropoff);
    const fares = calculateJikelezaFare(distanceKm, durationMin);
    const vehicle =
      VEHICLE_CATALOGUE.find((v) => v.id === selectedVehicleId) || VEHICLE_CATALOGUE[1];
    const baseFare = fares[vehicle.fareKey] || 50;
    const recommendedFare =
      tripType === "shared"
        ? Math.ceil(baseFare * 0.65 * passengerCount)
        : baseFare;
    return {
      distanceKm,
      durationMin,
      fares,
      vehicle,
      recommendedFare,
      activeFare: offeredFare ?? recommendedFare,
    };
  },

  startRideSelection: () => set({ ridePhase: "selecting" }),
  cancelRideSelection: () => set({ ridePhase: "idle", offeredFare: null }),

  requestDemoRide: () => {
    assertPreviewSafeAction("jikeleza", "request_demo_ride");
    hapticsAdapter.trigger("medium");
    set({
      ridePhase: "searching",
      rideProgress: 0,
      assignedDriver: DEMO_DRIVERS[Math.floor(Math.random() * DEMO_DRIVERS.length)],
    });
  },

  advanceDemoRidePhase: () => {
    const phase = get().ridePhase;
    hapticsAdapter.trigger("light");
    if (phase === "searching") {
      set({ ridePhase: "driver_assigned", rideProgress: 0.25 });
    } else if (phase === "driver_assigned") {
      set({ ridePhase: "arrived", rideProgress: 0.45 });
    } else if (phase === "arrived") {
      set({ ridePhase: "in_progress", rideProgress: 0.72 });
    } else if (phase === "in_progress") {
      const summary = get().getFareSummary();
      const { pickup, dropoff, assignedDriver, paymentMethod } = get();
      const newTrip = {
        id: `trip-${Date.now()}`,
        date: "Just now (Demo)",
        pickup: pickup.name,
        dropoff: dropoff.name,
        distanceKm: summary.distanceKm,
        durationMin: summary.durationMin,
        vehicle: summary.vehicle.name,
        driver: assignedDriver.name,
        fare: summary.activeFare,
        status: "Completed",
        paymentMethod,
      };
      set((s) => ({
        ridePhase: "completed",
        rideProgress: 1,
        rideHistory: [newTrip, ...s.rideHistory],
        walletBalance:
          paymentMethod === "Jikeleza Wallet"
            ? Math.max(0, s.walletBalance - summary.activeFare)
            : s.walletBalance,
        transactions:
          paymentMethod === "Jikeleza Wallet"
            ? [
                {
                  id: `tx-${Date.now()}`,
                  title: `Demo Ride to ${dropoff.name}`,
                  date: "Just now",
                  amount: -summary.activeFare,
                  type: "debit",
                },
                ...s.transactions,
              ]
            : s.transactions,
      }));
    }
  },

  cancelDemoRide: () => {
    hapticsAdapter.trigger("light");
    set({
      ridePhase: "idle",
      rideProgress: 0,
      toastNotice: "Demo ride cancelled — no charges applied",
    });
  },

  finishCompletedRide: (rating = 5) => {
    set({
      lastRating: rating,
      ridePhase: "idle",
      rideProgress: 0,
      offeredFare: null,
      toastNotice: `Thanks for rating ${rating}★ (Demo)`,
    });
  },

  topUpDemoWallet: (amount) => {
    assertPreviewSafeAction("jikeleza", "simulated_wallet_topup");
    hapticsAdapter.trigger("light");
    set((s) => ({
      walletBalance: s.walletBalance + amount,
      transactions: [
        {
          id: `tx-${Date.now()}`,
          title: `Simulated Wallet Top-up (+R${amount})`,
          date: "Just now",
          amount,
          type: "credit",
        },
        ...s.transactions,
      ],
      toastNotice: `Added R${amount}.00 demo credit`,
    }));
  },

  sendSupportMessage: (text) => {
    const trimmed = text.trim();
    if (!trimmed) return;
    const userMsg = {
      id: `m-${Date.now()}`,
      sender: "user",
      text: trimmed,
      time: "Now",
    };
    const replyText =
      trimmed.toLowerCase().includes("sos") || trimmed.toLowerCase().includes("safe")
        ? "Safety SOS is active in preview mode: live trip sharing and trusted contacts can be inspected from the Safety tab."
        : "Got it! In this portfolio preview, rides, wallet top-ups, and OTPs run in an isolated simulation.";
    set((s) => ({
      supportMessages: [
        ...s.supportMessages,
        userMsg,
        { id: `m-${Date.now() + 1}`, sender: "agent", text: replyText, time: "Now" },
      ],
    }));
  },

  // Driver Actions
  toggleDriverOnline: () => {
    hapticsAdapter.trigger("medium");
    set((s) => ({
      driverOnline: !s.driverOnline,
      driverRidePhase: "idle",
      toastNotice: !s.driverOnline ? "You are now Online (Demo Dispatch)" : "You are Offline",
    }));
  },

  acceptDriverOffer: () => {
    assertPreviewSafeAction("jikeleza", "accept_demo_driver_offer");
    hapticsAdapter.trigger("medium");
    set({ driverRidePhase: "to_pickup" });
  },

  declineDriverOffer: () => {
    set((s) => ({
      driverOfferIndex: (s.driverOfferIndex + 1) % INCOMING_DRIVER_OFFERS.length,
      toastNotice: "Offer skipped — next demo request loaded",
    }));
  },

  advanceDriverPhase: () => {
    const phase = get().driverRidePhase;
    const offer = INCOMING_DRIVER_OFFERS[get().driverOfferIndex];
    if (phase === "to_pickup") set({ driverRidePhase: "otp_verify" });
    else if (phase === "otp_verify") set({ driverRidePhase: "on_trip" });
    else if (phase === "on_trip") {
      set((s) => ({
        driverRidePhase: "summary",
        driverEarningsToday: s.driverEarningsToday + offer.fare,
        driverTripsToday: s.driverTripsToday + 1,
      }));
    } else if (phase === "summary") {
      set((s) => ({
        driverRidePhase: "idle",
        driverOfferIndex: (s.driverOfferIndex + 1) % INCOMING_DRIVER_OFFERS.length,
      }));
    }
  },

  resetAll: () =>
    set({
      screen: "splash",
      historyStack: [],
      role: "passenger",
      isAuthenticated: false,
      onboardingIndex: 0,
      authStep: "role-selection",
      authPhone: "820000001",
      authCountryCode: "+27",
      authReferralCode: "",
      locationPermissionGranted: false,
      pickup: DEFAULT_PICKUP,
      dropoff: DEFAULT_DROPOFF,
      tripType: "solo",
      passengerCount: 1,
      selectedVehicleId: 2,
      paymentMethod: "Jikeleza Wallet",
      offeredFare: null,
      ridePhase: "idle",
      rideProgress: 0,
      walletBalance: 340,
      transactions: INITIAL_WALLET_TX,
      rideHistory: INITIAL_RIDE_HISTORY,
      driverOnline: false,
      driverRidePhase: "idle",
      driverEarningsToday: 1240,
      driverTripsToday: 7,
      toastNotice: null,
    }),
}));
