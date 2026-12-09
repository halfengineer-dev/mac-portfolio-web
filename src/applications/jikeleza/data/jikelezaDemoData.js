/**
 * Jikeleza Demo Data & Ported Fare Calculation Engine
 * Mirrors rateStructure and calculateFare from jikeleza/src/utils/fare.ts
 * and VehicleSelector DEFAULT_CATALOGUE + South Africa locations.
 */

export const RATE_STRUCTURE = {
  bike: { baseFare: 10, perKmRate: 7, perMinRate: 0.5, minimumFare: 25 },
  auto: { baseFare: 15, perKmRate: 11, perMinRate: 0.7, minimumFare: 30 },
  car: { baseFare: 20, perKmRate: 16, perMinRate: 1, minimumFare: 50 },
  cabPremium: { baseFare: 30, perKmRate: 19, perMinRate: 1.5, minimumFare: 70 },
};

export function calculateJikelezaFare(
  distanceKm,
  durationMin,
  trafficLevel = 1.15,
  demandLevel = 1.05
) {
  if (!distanceKm || !durationMin) {
    return { bike: 0, auto: 0, car: 0, cabPremium: 0 };
  }
  const cityMultiplier = 1.1;
  const calc = ({ baseFare, perKmRate, perMinRate, minimumFare }) => {
    const raw =
      (baseFare + distanceKm * perKmRate + durationMin * perMinRate) *
      trafficLevel *
      demandLevel *
      cityMultiplier;
    return Math.ceil(Math.max(raw, minimumFare));
  };
  return {
    bike: calc(RATE_STRUCTURE.bike),
    auto: calc(RATE_STRUCTURE.auto),
    car: calc(RATE_STRUCTURE.car),
    cabPremium: calc(RATE_STRUCTURE.cabPremium),
  };
}

export const ONBOARDING_SLIDES = [
  {
    id: 1,
    titleTop: "Travel In",
    titleBottom: "Absolute Comfort",
    description:
      "Experience the safest and fastest way to get around the city with premium cars.",
    image: "/images/apps/jikeleza/onboarding1.webp",
    align: "top-left",
    primaryColor: "#2F50C1",
  },
  {
    id: 2,
    titleTop: "Ride with",
    titleBottom: "Complete Safety",
    description:
      "Verified cars, live ride tracking, and 24/7 customer support ensure peace of mind every journey.",
    image: "/images/apps/jikeleza/onboarding2.webp",
    align: "bottom-center",
    primaryColor: "#2F50C1",
  },
  {
    id: 3,
    titleTop: "Easy Pay",
    titleBottom: "Zero Hassle",
    description:
      "Pay with Credit Card, Digital Wallet or Cash and make your payment faster.",
    image: "/images/apps/jikeleza/onboarding3.webp",
    align: "bottom-center",
    primaryColor: "#2F50C1",
  },
];

// Coordinates mapped onto our 600x600 Johannesburg/Gauteng interactive vector canvas
export const SA_LANDMARKS = [
  {
    id: "sandton",
    name: "Sandton City Mall",
    suburb: "Sandton, Johannesburg",
    lat: -26.1076,
    lng: 28.0567,
    x: 265,
    y: 215,
    tag: "Popular",
  },
  {
    id: "rosebank",
    name: "Rosebank Gautrain",
    suburb: "Rosebank, Johannesburg",
    lat: -26.1467,
    lng: 28.0416,
    x: 245,
    y: 285,
    tag: "Transit",
  },
  {
    id: "melrose",
    name: "Melrose Arch",
    suburb: "Melrose North",
    lat: -26.1336,
    lng: 28.0686,
    x: 318,
    y: 255,
    tag: "Dining",
  },
  {
    id: "jhb-cbd",
    name: "Johannesburg CBD",
    suburb: "Gandhi Square",
    lat: -26.2041,
    lng: 28.0473,
    x: 260,
    y: 395,
    tag: "CBD",
  },
  {
    id: "ortambo",
    name: "O.R. Tambo Airport",
    suburb: "Kempton Park",
    lat: -26.1367,
    lng: 28.2411,
    x: 495,
    y: 260,
    tag: "Airport",
  },
  {
    id: "mall-africa",
    name: "Mall of Africa",
    suburb: "Midrand",
    lat: -26.0156,
    lng: 28.1075,
    x: 355,
    y: 110,
    tag: "Shopping",
  },
  {
    id: "pretoria",
    name: "Pretoria Central",
    suburb: "Gauteng North",
    lat: -25.7479,
    lng: 28.2293,
    x: 455,
    y: 62,
    tag: "Intercity",
  },
];

export const VEHICLE_CATALOGUE = [
  {
    id: 1,
    code: "bike-taxi",
    fareKey: "bike",
    name: "Bike Taxi",
    subtitle: "Motorcycle · 1 passenger",
    etaMin: 3,
    maxPassengers: 1,
    image: "/images/apps/jikeleza/bike.webp",
  },
  {
    id: 2,
    code: "toyota-tazz",
    fareKey: "car",
    name: "Toyota Tazz",
    subtitle: "Hatchback · Up to 4 passengers",
    etaMin: 4,
    maxPassengers: 4,
    isDefault: true,
    image: "/images/apps/jikeleza/cab.webp",
  },
  {
    id: 3,
    code: "mazda-323",
    fareKey: "auto",
    name: "Compact Saver",
    subtitle: "City Compact · Up to 3 passengers",
    etaMin: 5,
    maxPassengers: 3,
    image: "/images/apps/jikeleza/auto.webp",
  },
  {
    id: 4,
    code: "jikeleza-exec",
    fareKey: "cabPremium",
    name: "Jikeleza Executive",
    subtitle: "Premium Sedan · Up to 4 passengers",
    etaMin: 6,
    maxPassengers: 4,
    image: "/images/apps/jikeleza/cab-premium.webp",
  },
];

export const DEMO_DRIVERS = [
  {
    id: "drv-1",
    name: "Thabo Mokoena",
    rating: 4.92,
    trips: 1420,
    vehicle: "Toyota Tazz · White",
    plate: "GP 42 JK ZN",
    phone: "+27 82 ••• •194 (Demo)",
    otp: "4821",
  },
  {
    id: "drv-2",
    name: "Naledi Khumalo",
    rating: 4.96,
    trips: 980,
    vehicle: "VW Polo Vivo · Silver",
    plate: "GP 88 NK ZN",
    phone: "+27 71 ••• •602 (Demo)",
    otp: "7390",
  },
];

export const INITIAL_RIDE_HISTORY = [
  {
    id: "trip-101",
    date: "Today, 09:15",
    pickup: "Rosebank Gautrain",
    dropoff: "Sandton City Mall",
    distanceKm: 4.6,
    durationMin: 11,
    vehicle: "Toyota Tazz",
    driver: "Thabo Mokoena",
    fare: 128,
    status: "Completed",
    paymentMethod: "Jikeleza Wallet",
  },
  {
    id: "trip-102",
    date: "Yesterday, 18:40",
    pickup: "Sandton City Mall",
    dropoff: "O.R. Tambo Airport",
    distanceKm: 23.4,
    durationMin: 28,
    vehicle: "Jikeleza Executive",
    driver: "Naledi Khumalo",
    fare: 615,
    status: "Completed",
    paymentMethod: "Demo Card •••• 4242",
  },
  {
    id: "trip-103",
    date: "Dec 04, 14:10",
    pickup: "Johannesburg CBD",
    dropoff: "Melrose Arch",
    distanceKm: 10.2,
    durationMin: 19,
    vehicle: "Bike Taxi",
    driver: "Sipho Dlamini",
    fare: 115,
    status: "Completed",
    paymentMethod: "Cash",
  },
];

export const INITIAL_WALLET_TX = [
  {
    id: "tx-1",
    title: "Ride to Sandton City",
    date: "Today, 09:26",
    amount: -128,
    type: "debit",
  },
  {
    id: "tx-2",
    title: "Wallet Top-up (Demo)",
    date: "Yesterday, 12:05",
    amount: 300,
    type: "credit",
  },
  {
    id: "tx-3",
    title: "Referral Bonus Reward",
    date: "Dec 02, 16:40",
    amount: 50,
    type: "credit",
  },
];

export const DRIVER_HOTSPOTS = [
  { id: "hs-1", name: "Sandton CBD", surge: "1.3x", demand: "High", x: 265, y: 215, radius: 52 },
  { id: "hs-2", name: "O.R. Tambo Terminal", surge: "1.5x", demand: "Peak", x: 495, y: 260, radius: 56 },
  { id: "hs-3", name: "Rosebank Zone", surge: "1.1x", demand: "Rising", x: 245, y: 285, radius: 42 },
];

export const INCOMING_DRIVER_OFFERS = [
  {
    id: "offer-1",
    passengerName: "Lindiwe Ndlovu",
    passengerRating: 4.9,
    pickup: "Sandton City Mall",
    dropoff: "O.R. Tambo Airport",
    distanceKm: 22.8,
    durationMin: 26,
    fare: 445,
    tripType: "Solo",
    pickupPoint: { x: 265, y: 215 },
    dropoffPoint: { x: 495, y: 260 },
  },
  {
    id: "offer-2",
    passengerName: "Kagiso Molefe",
    passengerRating: 4.85,
    pickup: "Melrose Arch",
    dropoff: "Johannesburg CBD",
    distanceKm: 9.4,
    durationMin: 17,
    fare: 195,
    tripType: "Shared (2 seats)",
    pickupPoint: { x: 318, y: 255 },
    dropoffPoint: { x: 260, y: 395 },
  },
];

// Popular destinations matching SearchDestination.tsx
export const POPULAR_DESTINATIONS = [
  {
    id: "pop-1",
    name: "RockLand Polutry",
    suburb: "Uitenhage, Eastern Cape",
    lat: -33.767460638538736,
    lng: 25.35941858650596,
    x: 245,
    y: 285,
    tag: "Popular",
  },
  {
    id: "pop-2",
    name: "Cuyler St.",
    suburb: "Kariega, Eastern Cape",
    lat: -33.768654017306126,
    lng: 25.38920061277378,
    x: 318,
    y: 255,
    tag: "Popular",
  },
  {
    id: "pop-3",
    name: "Motherwell Shopping Centre",
    suburb: "Gqeberha, Eastern Cape",
    lat: -33.80986672585705,
    lng: 25.59364154232936,
    x: 260,
    y: 395,
    tag: "Popular",
  },
  {
    id: "pop-4",
    name: "Port Elizabeth",
    suburb: "Gqeberha Central, Eastern Cape",
    lat: -33.997913914742014,
    lng: 25.663097744176593,
    x: 495,
    y: 260,
    tag: "Popular",
  },
];
