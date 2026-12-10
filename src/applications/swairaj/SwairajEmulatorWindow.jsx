import { lazy } from "react";
import MobileEmulator from "../../components/emulator/MobileEmulator";
import { useSwairajPreviewStore } from "./store/swairajPreviewStore";

const SwairajPreview = lazy(() => import("./SwairajPreview"));

export default function SwairajEmulatorWindow() {
  const scheme = useSwairajPreviewStore((s) => s.scheme);
  const screen = useSwairajPreviewStore((s) => s.screen);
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
      renderApp={(props) => <SwairajPreview {...props} />}
    />
  );
}
