/**
 * Centralized Preview Mode Configuration & Isolation Guardrails.
 * Guarantees that portfolio previews never touch production APIs,
 * payments, OTP gateways, or public civic submission endpoints.
 */

export const PREVIEW_SECURITY_LOCKS = Object.freeze({
  environment: "preview",
  demoMode: true,
  allowProductionWrites: false,
  allowRealPayments: false,
  allowRealOtp: false,
  allowPublicReports: false,
  exposeCredentials: false,
});

/**
 * @typedef {Object} MobilePreviewConfig
 * @property {boolean} enabled
 * @property {"jikeleza" | "swairaj"} app
 * @property {string} displayName
 * @property {string} subtitle
 * @property {string} version
 * @property {"preview"} environment
 * @property {"hybrid-browser-preview"} runtimeType
 * @property {boolean} demoMode
 * @property {false} allowProductionWrites
 * @property {false} allowRealPayments
 * @property {false} allowRealOtp
 * @property {false} allowPublicReports
 * @property {string} sourceProjectName
 * @property {string[]} disabledNativeCapabilities
 */

export const MOBILE_PREVIEW_CONFIGS = Object.freeze({
  jikeleza: Object.freeze({
    enabled: true,
    app: "jikeleza",
    displayName: "Jikeleza",
    subtitle: "Ride-Hailing & Mobility",
    version: "1.4.10",
    ...PREVIEW_SECURITY_LOCKS,
    runtimeType: "hybrid-browser-preview",
    sourceProjectName: "jikeleza (RN 0.83.1)",
    accentColor: "#f10000",
    brandColor: "#194BFD",
    iconPath: "/images/apps/jikeleza/app-icon.png",
    description:
      "Explore the ride-hailing experience, browse the interactive South Africa map, simulate booking a ride, and switch between Passenger & Driver modes.",
    highlights: [
      "Interactive pan & zoom city map with live routes",
      "Dynamic vehicle catalogue & fare calculation",
      "Simulated ride booking, live tracking & safety SOS",
      "Preview-safe Passenger & Driver role switcher",
    ],
    disabledNativeCapabilities: [
      "Real SMS OTP dispatch",
      "Live Google Maps native SDK tiles",
      "Production Stripe/PayFast payments",
      "Background GPS foreground service",
    ],
  }),
  swairaj: Object.freeze({
    enabled: true,
    app: "swairaj",
    displayName: "Swairaj — Ek Pehal",
    subtitle: "Civic Engagement & Governance",
    version: "1.0.3",
    ...PREVIEW_SECURITY_LOCKS,
    runtimeType: "hybrid-browser-preview",
    sourceProjectName: "Swairaj (RN 0.83.1)",
    accentColor: "#FF9933",
    brandColor: "#1B365D",
    iconPath: "/images/apps/swairaj/app-icon.png",
    description:
      "Explore the civic feed, browse community issues & polls, inspect governance accountability data, and test reporting workflows safely in demo mode.",
    highlights: [
      "Civic feed with Breaking, Issues, Polls & Leader updates",
      "Governance & Accountability constituency explorer",
      "Post detail, live comments, search & user profiles",
      "Demo-only civic issue & corruption report wizard",
    ],
    disabledNativeCapabilities: [
      "Real Aadhaar / Voter ID camera OCR",
      "Firebase Phone Auth SMS verification",
      "Production public report submissions",
      "Native push notifications (FCM)",
    ],
  }),
});

export function getPreviewConfig(appId) {
  return MOBILE_PREVIEW_CONFIGS[appId] || null;
}

/**
 * Runtime guard called before any simulated mutation (booking, payment, OTP, report).
 * Always blocks real production side-effects and returns a safe preview verdict.
 */
export function assertPreviewSafeAction(appId, actionName) {
  const cfg = getPreviewConfig(appId);
  if (!cfg || !cfg.enabled || cfg.environment !== "preview") {
    throw new Error(`Preview runtime blocked unconfigured action: ${actionName}`);
  }
  if (
    cfg.allowProductionWrites ||
    cfg.allowRealPayments ||
    cfg.allowRealOtp ||
    cfg.allowPublicReports
  ) {
    throw new Error(`Security invariant violated for ${appId}:${actionName}`);
  }
  return {
    allowedInSimulation: true,
    blockedProductionSideEffect: true,
    app: appId,
    action: actionName,
    notice: "Simulated in isolated portfolio preview mode — no production data affected.",
  };
}
