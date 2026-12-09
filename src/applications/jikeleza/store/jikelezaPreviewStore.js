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
  if (
    typeof pickup.lat === "number" &&
    typeof pickup.lng === "number" &&
    typeof dropoff.lat === "number" &&
    typeof dropoff.lng === "number"
  ) {
    const toRad = (deg) => (deg * Math.PI) / 180;
    const R = 6371;
    const dLat = toRad(dropoff.lat - pickup.lat);
    const dLng = toRad(dropoff.lng - pickup.lng);
    const a =
      Math.sin(dLat / 2) ** 2 +
      Math.cos(toRad(pickup.lat)) *
        Math.cos(toRad(dropoff.lat)) *
        Math.sin(dLng / 2) ** 2;
    const straightKm = R * 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1 - a));
    const dist = Math.max(0.8, Number((straightKm * 1.25).toFixed(1)));
    const dur = Math.max(4, Math.round(dist * 1.6 + 3));
    return { distanceKm: dist, durationMin: dur };
  }
  const dx = ((dropoff.x ?? 280) - (pickup.x ?? 265)) * 0.065;
  const dy = ((dropoff.y ?? 260) - (pickup.y ?? 215)) * 0.065;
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
  userCurrentLocation: null,
  lastCancelledRide: null,

  // Passenger Booking State
  pickup: DEFAULT_PICKUP,
  dropoff: DEFAULT_DROPOFF,
  routeDirections: null,
  savedFavourites: [],
  tripType: "shared", // 'solo' | 'shared'
  passengerCount: 1,
  selectedVehicleId: 2, // Toyota Tazz / Jikeleza Go default per VehicleSelector business rule
  paymentMethod: "Cash",
  offeredFare: null,
  ridePhase: "idle", // 'idle' | 'selecting' | 'searching' | 'driver_assigned' | 'arrived' | 'in_progress' | 'completed'
  rideProgress: 0,
  assignedDriver: DEMO_DRIVERS[0],
  lastRating: 5,

  // Account, Wallet, History, Safety
  userProfile: {
    firstName: "Sourav",
    lastName: "Dubey",
    email: "sourav@jikeleza.taxi",
    mobile: "+27 820000001",
    avatarUri: "",
  },
  themeMode: "light", // 'light' | 'dark' | 'system'
  savedCards: [
    {
      id: "card-1",
      cardBrand: "Visa",
      lastFour: "4242",
      expiryMonth: 9,
      expiryYear: 2028,
      bankName: "FNB South Africa",
      isDefault: true,
    },
    {
      id: "card-2",
      cardBrand: "Mastercard",
      lastFour: "8819",
      expiryMonth: 4,
      expiryYear: 2027,
      bankName: "Standard Bank",
      isDefault: false,
    },
  ],
  walletBalance: 340,
  transactions: INITIAL_WALLET_TX,
  rideHistory: INITIAL_RIDE_HISTORY,
  notifications: [],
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

  finishLocationPrompt: (granted, resolvedLocation = null) => {
    const role = get().role || "passenger";
    set((s) => ({
      locationPermissionGranted: granted,
      userCurrentLocation: resolvedLocation || s.userCurrentLocation,
      pickup: resolvedLocation || s.pickup,
      routeDirections: null,
    }));
    get().enterDemoAs(role);
    const label = resolvedLocation?.name || "Sandton, Johannesburg";
    set({
      toastNotice: granted
        ? role === "driver"
          ? `Location enabled — ${label}`
          : `Location enabled — ${label}`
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

  setPickup: (pickup) => set({ pickup, offeredFare: null, routeDirections: null }),
  setDropoff: (dropoff) => set({ dropoff, offeredFare: null, routeDirections: null }),
  setRouteDirections: (routeDirections) => set({ routeDirections }),

  saveFavouriteLocation: (type, location) =>
    set((s) => {
      const next = s.savedFavourites.filter((f) => f.type !== type);
      return {
        savedFavourites: [
          ...next,
          {
            id: `fav-${type}-${Date.now()}`,
            type,
            label: location.label || type.charAt(0) + type.slice(1).toLowerCase(),
            name: location.name || location.address || location.label,
            suburb: location.suburb || location.address || "",
            address: location.address || location.suburb || location.name,
            lat: location.lat,
            lng: location.lng,
            x: location.x ?? 265,
            y: location.y ?? 215,
          },
        ],
      };
    }),

  removeFavouriteLocation: (idOrType) =>
    set((s) => ({
      savedFavourites: s.savedFavourites.filter(
        (f) => f.id !== idOrType && f.type !== idOrType
      ),
    })),

  updateUserProfile: (patch) =>
    set((s) => ({
      userProfile: { ...s.userProfile, ...patch },
      toastNotice: "Profile updated (Demo)",
    })),

  setThemeMode: (themeMode) => set({ themeMode }),

  addSavedCard: (card) =>
    set((s) => {
      const hasDefault = s.savedCards.some((c) => c.isDefault);
      return {
        savedCards: [
          ...s.savedCards,
          {
            id: `card-${Date.now()}`,
            isDefault: !hasDefault,
            ...card,
          },
        ],
        toastNotice: `${card.cardBrand} •••• ${card.lastFour} saved (Demo)`,
      };
    }),

  setDefaultCard: (cardId) =>
    set((s) => ({
      savedCards: s.savedCards.map((c) => ({ ...c, isDefault: c.id === cardId })),
      toastNotice: "Default card updated",
    })),

  removeSavedCard: (cardId) =>
    set((s) => ({
      savedCards: s.savedCards.filter((c) => c.id !== cardId),
      toastNotice: "Card removed",
    })),

  clearAppStorageDemo: () =>
    set({
      savedFavourites: [],
      routeDirections: null,
      offeredFare: null,
      ridePhase: "idle",
      screen: "home",
      historyStack: [],
      toastNotice: "App storage cleared & state reset",
    }),

  logoutDemo: () =>
    set({
      isAuthenticated: false,
      screen: "auth",
      authStep: "role-selection",
      historyStack: [],
      ridePhase: "idle",
      toastNotice: "Signed out (Demo)",
    }),

  markNotificationRead: (id) =>
    set((s) => ({
      notifications: s.notifications.map((n) =>
        n.id === id ? { ...n, isUnread: false } : n
      ),
    })),

  markAllNotificationsRead: () =>
    set((s) => ({
      notifications: s.notifications.map((n) => ({ ...n, isUnread: false })),
      toastNotice: "All notifications marked as read",
    })),

  clearNotifications: () =>
    set({
      notifications: [],
      toastNotice: "Notifications cleared",
    }),

  seedSampleNotifications: () =>
    set({
      notifications: [
        {
          id: "notif-1",
          title: "Ride Completed · Sandton City",
          message: "Your trip to Rosebank Gautrain was completed safely. Fare R84 settled.",
          time: "12m ago",
          category: "Trips",
          isUnread: true,
        },
        {
          id: "notif-2",
          title: "Shared Carpool Savings Unlocked",
          message: "Save up to 50% on shared corridor trips across Johannesburg & Gqeberha.",
          time: "2h ago",
          category: "Offers",
          isUnread: true,
        },
        {
          id: "notif-3",
          title: "Invite Friends & Earn R25",
          message: "Share code JIKELEZA-SA25 with friends and earn R25 credit on their first trip.",
          time: "1d ago",
          category: "Promotions",
          isUnread: false,
        },
        {
          id: "notif-4",
          title: "POPIA Security Verified",
          message: "Your trusted emergency contacts and account security settings are active.",
          time: "3d ago",
          category: "Account",
          isUnread: false,
        },
      ],
      toastNotice: "Sample notifications loaded",
    }),

  setTripType: (tripType) => set({ tripType, offeredFare: null }),
  setPassengerCount: (passengerCount) => set({ passengerCount, offeredFare: null }),
  setSelectedVehicleId: (selectedVehicleId) => set({ selectedVehicleId, offeredFare: null }),
  setPaymentMethod: (paymentMethod) => set({ paymentMethod }),
  setOfferedFare: (offeredFare) => set({ offeredFare }),

  getFareSummary: () => {
    const {
      pickup,
      dropoff,
      routeDirections,
      selectedVehicleId,
      tripType,
      passengerCount,
      offeredFare,
    } = get();
    const computed = computeRouteMetrics(pickup, dropoff);
    const distanceKm = routeDirections?.distanceKm ?? computed.distanceKm;
    const durationMin = routeDirections?.durationMin ?? computed.durationMin;
    const fares = calculateJikelezaFare(distanceKm, durationMin);
    const vehicle =
      VEHICLE_CATALOGUE.find((v) => v.id === selectedVehicleId) || VEHICLE_CATALOGUE[1];

    const isBike = vehicle.id === 1 || vehicle.fareKey === "bike";
    const isPremium = vehicle.id === 4 || vehicle.fareKey === "cabPremium";
    const effectivePax = isBike || tripType === "solo" ? 1 : passengerCount;

    let minimumFare = 24 * effectivePax;
    if (isBike) {
      minimumFare = 15;
    } else if (isPremium) {
      minimumFare = tripType === "solo" ? 70 : 35 * effectivePax;
    } else if (tripType === "solo") {
      minimumFare = 50;
    }

    const recommendedFare = minimumFare;
    return {
      distanceKm,
      durationMin,
      fares,
      vehicle,
      minimumFare,
      recommendedFare,
      activeFare: Math.max(minimumFare, offeredFare ?? recommendedFare),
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
        notifications: [
          {
            id: `notif-${Date.now()}`,
            title: `Ride Completed · ${dropoff.name}`,
            message: `Arrived safely with ${assignedDriver.name}. Demo fare R${summary.activeFare} via ${paymentMethod}.`,
            time: "Just now",
            category: "Trips",
            isUnread: true,
          },
          ...s.notifications,
        ],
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

  cancelDemoRide: (reason = "") => {
    hapticsAdapter.trigger("light");
    const { pickup, dropoff, paymentMethod } = get();
    const summary = get().getFareSummary();
    const nowLabel = new Date().toLocaleDateString("en-ZA", {
      weekday: "short",
      day: "2-digit",
      month: "short",
      year: "2-digit",
    });
    const timeLabel = new Date().toLocaleTimeString("en-ZA", {
      hour: "2-digit",
      minute: "2-digit",
      hour12: false,
    });
    set((s) => ({
      ridePhase: "idle",
      rideProgress: 0,
      lastCancelledRide: reason ? { pickup, dropoff, reason, at: Date.now() } : null,
      rideHistory: reason
        ? [
            {
              id: `trip-${Date.now()}`,
              date: nowLabel,
              pickupTime: timeLabel,
              pickup: pickup.suburb || pickup.name,
              dropoff: dropoff.suburb || dropoff.name,
              distanceKm: summary.distanceKm,
              durationMin: summary.durationMin,
              vehicle: summary.vehicle.name,
              driver: "Not assigned",
              fare: summary.activeFare,
              status: "Cancelled",
              paymentMethod,
            },
            ...s.rideHistory,
          ]
        : s.rideHistory,
      notifications: reason
        ? [
            {
              id: `notif-${Date.now()}`,
              title: "Ride Request Cancelled",
              message: `Your ride to ${dropoff.name} was cancelled (${reason}). You have not been charged.`,
              time: "Just now",
              category: "Trips",
              isUnread: true,
            },
            ...s.notifications,
          ]
        : s.notifications,
      toastNotice: reason ? "Ride request cancelled" : "Demo ride cancelled — no charges applied",
    }));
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
      userCurrentLocation: null,
      lastCancelledRide: null,
      pickup: DEFAULT_PICKUP,
      dropoff: DEFAULT_DROPOFF,
      routeDirections: null,
      savedFavourites: [],
      themeMode: "light",
      tripType: "shared",
      passengerCount: 1,
      selectedVehicleId: 2,
      paymentMethod: "Cash",
      offeredFare: null,
      ridePhase: "idle",
      rideProgress: 0,
      walletBalance: 340,
      transactions: INITIAL_WALLET_TX,
      rideHistory: INITIAL_RIDE_HISTORY,
      notifications: [],
      driverOnline: false,
      driverRidePhase: "idle",
      driverEarningsToday: 1240,
      driverTripsToday: 7,
      toastNotice: null,
    }),
}));
