import { lazy } from "react";
import MobileEmulator from "../../components/emulator/MobileEmulator";
import { useJikelezaPreviewStore } from "./store/jikelezaPreviewStore";

const JikelezaPreview = lazy(() => import("./JikelezaPreview"));

export default function JikelezaEmulatorWindow() {
  const screen = useJikelezaPreviewStore((s) => s.screen);
  const authStep = useJikelezaPreviewStore((s) => s.authStep);
  const onboardingIndex = useJikelezaPreviewStore((s) => s.onboardingIndex);
  const themeMode = useJikelezaPreviewStore((s) => s.themeMode);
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
      renderApp={(props) => <JikelezaPreview {...props} />}
    />
  );
}
