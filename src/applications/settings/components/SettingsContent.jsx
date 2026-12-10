import { useEffect, useRef } from "react";
import AppleAccountScreen from "../screens/AppleAccountScreen";
import GeneralScreen from "../screens/GeneralScreen";
import AppearanceScreen from "../screens/AppearanceScreen";
import WallpaperScreen from "../screens/WallpaperScreen";
import DesktopDockScreen from "../screens/DesktopDockScreen";
import DisplaysScreen from "../screens/DisplaysScreen";
import MenuBarScreen from "../screens/MenuBarScreen";
import AccessibilityScreen from "../screens/AccessibilityScreen";
import SoundScreen from "../screens/SoundScreen";
import {
  FocusScreen,
  NotificationsScreen,
} from "../screens/NotificationsFocusScreens";
import {
  BatteryScreen,
  BluetoothScreen,
  NetworkScreen,
  VpnScreen,
  WifiScreen,
} from "../screens/ConnectivityScreens";
import {
  GameCenterScreen,
  InternetAccountsScreen,
  LockScreenSettings,
  PrivacySecurityScreen,
  ScreenTimeScreen,
  SiriIntelligenceScreen,
  SpotlightScreen,
  TouchIdScreen,
  UsersGroupsScreen,
} from "../screens/SystemExtrasScreens";

export default function SettingsContent({
  activeScreen,
  subScreen,
  onNavigate,
}) {
  const scrollRef = useRef(null);

  useEffect(() => {
    if (scrollRef.current) {
      scrollRef.current.scrollTop = 0;
    }
  }, [activeScreen, subScreen]);

  const renderScreen = () => {
    switch (activeScreen) {
      case "appleAccount":
        return <AppleAccountScreen onNavigate={onNavigate} />;
      case "wifi":
        return <WifiScreen />;
      case "bluetooth":
        return <BluetoothScreen />;
      case "network":
        return <NetworkScreen onNavigate={onNavigate} />;
      case "vpn":
        return <VpnScreen />;
      case "battery":
        return <BatteryScreen />;
      case "general":
        return (
          <GeneralScreen
            subScreen={subScreen}
            onOpenSubScreen={(sub) => onNavigate("general", sub)}
          />
        );
      case "accessibility":
        return <AccessibilityScreen />;
      case "appearance":
        return <AppearanceScreen />;
      case "siri":
        return <SiriIntelligenceScreen />;
      case "desktopDock":
        return <DesktopDockScreen />;
      case "displays":
        return <DisplaysScreen />;
      case "menuBar":
        return <MenuBarScreen />;
      case "spotlight":
        return <SpotlightScreen />;
      case "wallpaper":
        return <WallpaperScreen />;
      case "notifications":
        return (
          <NotificationsScreen
            subScreen={subScreen}
            onOpenSubScreen={(sub) => onNavigate("notifications", sub)}
            onBack={() => onNavigate("notifications", null)}
          />
        );
      case "sound":
        return <SoundScreen />;
      case "focus":
        return <FocusScreen />;
      case "screenTime":
        return <ScreenTimeScreen />;
      case "lockScreen":
        return <LockScreenSettings />;
      case "privacy":
        return <PrivacySecurityScreen onNavigate={onNavigate} />;
      case "touchId":
        return <TouchIdScreen onNavigate={onNavigate} />;
      case "usersGroups":
        return <UsersGroupsScreen />;
      case "internetAccounts":
        return <InternetAccountsScreen />;
      case "gameCenter":
        return <GameCenterScreen />;
      default:
        return (
          <GeneralScreen
            subScreen={subScreen}
            onOpenSubScreen={(sub) => onNavigate("general", sub)}
          />
        );
    }
  };

  return (
    <div
      ref={scrollRef}
      className="flex-1 min-h-0 overflow-y-auto overflow-x-hidden os-scroll px-4 sm:px-6 pb-6 pt-1"
    >
      <div
        key={`${activeScreen}-${subScreen || "root"}`}
        className="max-w-[640px] mx-auto transition-opacity duration-150"
      >
        {renderScreen()}
      </div>
    </div>
  );
}
