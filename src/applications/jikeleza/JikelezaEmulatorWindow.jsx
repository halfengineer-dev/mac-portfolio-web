import { lazy } from "react";
import MobileEmulator from "../../components/emulator/MobileEmulator";
import { useJikelezaPreviewStore } from "./store/jikelezaPreviewStore";

const JikelezaPreview = lazy(() => import("./JikelezaPreview"));

export default function JikelezaEmulatorWindow() {
  const screen = useJikelezaPreviewStore((s) => s.screen);
  const role = useJikelezaPreviewStore((s) => s.role);
  const authStep = useJikelezaPreviewStore((s) => s.authStep);
  const onboardingIndex = useJikelezaPreviewStore((s) => s.onboardingIndex);
  const isDriverScreen = screen === "home" && role === "driver";
  const isOnboarding = screen === "onboarding";
  const isLoginHero = screen === "auth" && authStep === "login";

  const statusBarTheme = isDriverScreen
    ? "light"
    : isOnboarding
      ? onboardingIndex === 0
        ? "dark"
        : "light"
      : "dark";

  const navTheme = isDriverScreen || isOnboarding ? "light" : "dark";

  return (
    <MobileEmulator
      appId="jikeleza"
      initialPosition={{ top: 44, left: 140 }}
      statusBarTheme={statusBarTheme}
      navTheme={navTheme}
      screenBgClass={isDriverScreen || isOnboarding ? "bg-black" : "bg-white"}
      fullBleedSystemBars={isOnboarding}
      overlayStatusBar={isOnboarding || isLoginHero}
      renderApp={(props) => <JikelezaPreview {...props} />}
    />
  );
}
