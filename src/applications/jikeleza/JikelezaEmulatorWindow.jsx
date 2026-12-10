import { lazy, useEffect } from "react";
import MobileEmulator from "../../components/emulator/MobileEmulator";
import { useJikelezaPreviewStore } from "./store/jikelezaPreviewStore";

const loadJikelezaPreview = () => import("./JikelezaPreview");
const JikelezaPreview = lazy(loadJikelezaPreview);

const PREFETCH_IMAGES = [
  "/images/apps/jikeleza/logo-transparent.webp",
  "/images/apps/jikeleza/onboarding1.webp",
];

export default function JikelezaEmulatorWindow() {
  const screen = useJikelezaPreviewStore((s) => s.screen);
  const authStep = useJikelezaPreviewStore((s) => s.authStep);
  const onboardingIndex = useJikelezaPreviewStore((s) => s.onboardingIndex);
  const themeMode = useJikelezaPreviewStore((s) => s.themeMode);

  // Warm the lazy preview chunk & splash/first-onboarding assets while user views App Preview card
  useEffect(() => {
    loadJikelezaPreview().catch(() => {});
    if (typeof Image !== "undefined") {
      PREFETCH_IMAGES.forEach((src) => {
        const img = new Image();
        img.decoding = "async";
        img.src = src;
      });
    }
  }, []);

  const isOnboarding = screen === "onboarding";
  const isLoginHero = screen === "auth" && authStep === "login";
  const isDarkProfile =
    screen === "profile" &&
    (themeMode === "dark" ||
      (themeMode === "system" &&
        typeof document !== "undefined" &&
        document.documentElement.getAttribute("data-theme") === "dark"));

  const statusBarTheme = isDarkProfile
    ? "light"
    : isOnboarding
      ? onboardingIndex === 0
        ? "dark"
        : "light"
      : "dark";

  const navTheme = isOnboarding || isDarkProfile ? "light" : "dark";

  return (
    <MobileEmulator
      appId="jikeleza"
      initialPosition={{ top: 44, left: 140 }}
      statusBarTheme={statusBarTheme}
      navTheme={navTheme}
      screenBgClass={
        isOnboarding
          ? "bg-black"
          : isDarkProfile
            ? "bg-[#12151B]"
            : "bg-white"
      }
      fullBleedSystemBars={isOnboarding}
      overlayStatusBar={isOnboarding || isLoginHero}
      preloadApp={loadJikelezaPreview}
      renderApp={(props) => <JikelezaPreview {...props} />}
    />
  );
}
