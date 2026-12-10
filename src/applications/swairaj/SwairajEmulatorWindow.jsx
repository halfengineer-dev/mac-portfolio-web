import { lazy, useEffect } from "react";
import MobileEmulator from "../../components/emulator/MobileEmulator";
import { useSwairajPreviewStore } from "./store/swairajPreviewStore";

const loadSwairajPreview = () => import("./SwairajPreview");
const SwairajPreview = lazy(loadSwairajPreview);

const PREFETCH_IMAGES = [
  "/images/apps/swairaj/splash-screen.png",
  "/images/apps/swairaj/onboarding1.webp",
];

export default function SwairajEmulatorWindow() {
  const scheme = useSwairajPreviewStore((s) => s.scheme);
  const screen = useSwairajPreviewStore((s) => s.screen);

  // Warm the lazy preview chunk & splash/first-onboarding assets while user views App Preview card
  useEffect(() => {
    loadSwairajPreview().catch(() => {});
    if (typeof Image !== "undefined") {
      PREFETCH_IMAGES.forEach((src) => {
        const img = new Image();
        img.decoding = "async";
        img.src = src;
      });
    }
  }, []);

  const isOnboarding = screen === "onboarding";
  const isSplash = screen === "splash";
  const isAuthScreen = screen === "guest-auth" || screen === "signup" || screen === "otp";
  const isFullBleed = isOnboarding || isSplash || isAuthScreen;
  const isDark = scheme === "dark" && !isOnboarding && !isSplash;

  return (
    <MobileEmulator
      appId="swairaj"
      initialPosition={{ top: 52, left: 260 }}
      statusBarTheme={isDark ? "light" : "dark"}
      navTheme={isDark ? "light" : "dark"}
      screenBgClass={
        isFullBleed
          ? "bg-white"
          : isDark
            ? "bg-[#0A1128]"
            : "bg-[#EAF2FB]"
      }
      fullBleedSystemBars={isFullBleed}
      overlayStatusBar={isFullBleed}
      preloadApp={loadSwairajPreview}
      renderApp={(props) => <SwairajPreview {...props} />}
    />
  );
}
