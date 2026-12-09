import { useEffect, useState } from "react";
import WindowFrame from "../../../components/windows/WindowFrame";
import { useWindowFrameControls } from "../../../components/windows/windowControlsContext";
import { useDesktopStore } from "../../../store/desktopStore";
import { getCategoryMeta, getSubScreenMeta } from "../config/settingsConfig";
import SettingsContent from "./SettingsContent";
import SettingsHeader from "./SettingsHeader";
import SettingsSidebar from "./SettingsSidebar";

function SettingsBody() {
  const controls = useWindowFrameControls();
  const activeScreen = useDesktopStore((s) => s.settingsTab) || "general";
  const subScreen = useDesktopStore((s) => s.settingsSubScreen) || null;
  const settingsHistory = useDesktopStore((s) => s.settingsHistory) || [];
  const settingsHistoryIndex = useDesktopStore((s) => s.settingsHistoryIndex) ?? 0;
  const setSettingsTab = useDesktopStore((s) => s.setSettingsTab);
  const settingsGoBack = useDesktopStore((s) => s.settingsGoBack);
  const settingsGoForward = useDesktopStore((s) => s.settingsGoForward);

  const [isMobile, setIsMobile] = useState(
    typeof window !== "undefined" ? window.innerWidth < 640 : false
  );
  const [mobileShowList, setMobileShowList] = useState(false);

  useEffect(() => {
    const onResize = () => setIsMobile(window.innerWidth < 640);
    window.addEventListener("resize", onResize);
    return () => window.removeEventListener("resize", onResize);
  }, []);

  const canGoBack = settingsHistoryIndex > 0;
  const canGoForward = settingsHistoryIndex < settingsHistory.length - 1;

  const categoryMeta = getCategoryMeta(activeScreen);
  const subMeta = subScreen ? getSubScreenMeta(subScreen) : null;
  const currentTitle = subMeta ? subMeta.label : categoryMeta.label;

  const handleNavigate = (screen, nextSub = null) => {
    setSettingsTab(screen, nextSub);
    if (isMobile) {
      setMobileShowList(false);
    }
  };

  const handleMobileBack = () => {
    if (subScreen) {
      setSettingsTab(activeScreen, null);
    } else {
      setMobileShowList(true);
    }
  };

  return (
    <div className="flex flex-1 min-h-0 overflow-hidden bg-[#f5f6fa]/95 dark:bg-[#1b1c20]/96">
      {/* Desktop & Tablet Persistent Sidebar (~30% width) */}
      {!isMobile && (
        <SettingsSidebar
          activeScreen={activeScreen}
          onSelectScreen={handleNavigate}
          onHeaderPointerDown={controls?.onHeaderPointerDown}
          onClose={controls?.onClose}
          onMinimize={controls?.onMinimize}
          onToggleMaximize={controls?.onToggleMaximize}
          isMaximized={controls?.isMaximized}
        />
      )}

      {/* Main Content / Mobile Dual-Pane */}
      <div className="flex-1 min-w-0 min-h-0 flex flex-col overflow-hidden">
        <SettingsHeader
          title={currentTitle}
          canGoBack={canGoBack}
          canGoForward={canGoForward}
          onGoBack={settingsGoBack}
          onGoForward={settingsGoForward}
          onHeaderPointerDown={controls?.onHeaderPointerDown}
          onToggleMaximize={controls?.onToggleMaximize}
          isMobile={isMobile}
          mobileShowList={mobileShowList}
          onMobileBack={handleMobileBack}
          onMobileClose={controls?.onClose}
        />

        {isMobile && mobileShowList ? (
          <SettingsSidebar
            activeScreen={activeScreen}
            onSelectScreen={handleNavigate}
            isMobileView={true}
          />
        ) : (
          <SettingsContent
            activeScreen={activeScreen}
            subScreen={subScreen}
            onNavigate={handleNavigate}
          />
        )}
      </div>
    </div>
  );
}

export default function SettingsWindow() {
  const [isMobile, setIsMobile] = useState(
    typeof window !== "undefined" ? window.innerWidth < 640 : false
  );

  useEffect(() => {
    const onResize = () => setIsMobile(window.innerWidth < 640);
    window.addEventListener("resize", onResize);
    return () => window.removeEventListener("resize", onResize);
  }, []);

  return (
    <WindowFrame
      windowId="systemSettings"
      title="System Settings"
      hideTitleBar={true}
      widthClass={isMobile ? "w-[calc(100vw-12px)]" : "w-[min(94vw,890px)]"}
      heightClass={isMobile ? "h-[calc(100dvh-116px)]" : "h-[min(84dvh,640px)]"}
      initialPosition={{ top: 54, left: 86 }}
    >
      <SettingsBody />
    </WindowFrame>
  );
}
