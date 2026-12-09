import { lazy } from "react";
import MobileEmulator from "../../components/emulator/MobileEmulator";
import { useSwairajPreviewStore } from "./store/swairajPreviewStore";

const SwairajPreview = lazy(() => import("./SwairajPreview"));

export default function SwairajEmulatorWindow() {
  const scheme = useSwairajPreviewStore((s) => s.scheme);
  const screen = useSwairajPreviewStore((s) => s.screen);
  const isDark = scheme === "dark" && screen !== "splash" && screen !== "onboarding";

  return (
    <MobileEmulator
      appId="swairaj"
      initialPosition={{ top: 52, left: 260 }}
      statusBarTheme={isDark ? "light" : "dark"}
      navTheme={isDark ? "light" : "dark"}
      screenBgClass={isDark ? "bg-slate-900" : "bg-[#f8f9fa]"}
      renderApp={(props) => <SwairajPreview {...props} />}
    />
  );
}
