import { HelpCircle, Keyboard } from "lucide-react";
import { KEYBOARD_SHORTCUTS_LIST, OWNER_PROFILE } from "../../../constants/systemData";
import { useDesktopStore } from "../../../store/desktopStore";
import WindowFrame from "../../windows/WindowFrame";

export default function PortfolioHelpWindow() {
  const winData = useDesktopStore((s) => s.windows.portfolioHelp?.data);
  const openWindow = useDesktopStore((s) => s.openWindow);
  const tab = winData?.tab || "overview";

  return (
    <WindowFrame
      windowId="portfolioHelp"
      title="Portfolio Help & Shortcuts"
      widthClass="w-[min(94vw,540px)]"
      initialPosition={{ top: 96, left: 190 }}
    >
      <div className="p-5 os-scroll overflow-y-auto space-y-4">
        <div className="flex items-center gap-2 border-b border-[var(--os-separator)] pb-3">
          <button
            type="button"
            onClick={() => openWindow("portfolioHelp", { tab: "overview" })}
            className={`px-3 py-1 rounded-[7px] text-[12px] font-semibold flex items-center gap-1.5 ${
              tab === "overview"
                ? "bg-[#007aff] text-white"
                : "hover:bg-black/6 dark:hover:bg-white/10"
            }`}
          >
            <HelpCircle className="w-3.5 h-3.5" />
            <span>Navigation Guide</span>
          </button>
          <button
            type="button"
            onClick={() => openWindow("portfolioHelp", { tab: "shortcuts" })}
            className={`px-3 py-1 rounded-[7px] text-[12px] font-semibold flex items-center gap-1.5 ${
              tab === "shortcuts"
                ? "bg-[#007aff] text-white"
                : "hover:bg-black/6 dark:hover:bg-white/10"
            }`}
          >
            <Keyboard className="w-3.5 h-3.5" />
            <span>Keyboard Shortcuts</span>
          </button>
        </div>

        {tab === "overview" ? (
          <div className="space-y-2.5 text-[12.5px] leading-relaxed">
            <h3 className="text-[14px] font-bold">
              Welcome to {OWNER_PROFILE.name}’s macOS Portfolio
            </h3>
            <p className="opacity-80">
              Every system menu, widget, and desktop application shares a unified OS state:
            </p>
            <ul className="list-disc pl-5 space-y-1.5 opacity-80">
              <li>
                <strong>Menu Bar (Top Left):</strong> Click the Apple icon for About This Mac,
                System Settings, Recent Items, Force Quit, Sleep, Restart, Shut Down, or Lock Screen.
              </li>
              <li>
                <strong>Dynamic Application Menus:</strong> Menus update automatically as you switch
                between Finder, Terminal, Safari, Contacts, and Preview.
              </li>
              <li>
                <strong>Notification Center (Click Date/Time):</strong> Slide-out widgets with live
                Calendar, Ludhiana & World Clocks, Weather, Developer Activity, and opt-in Ambient Synth.
              </li>
              <li>
                <strong>Control Center & Spotlight:</strong> Toggle Dark Mode, Display Brightness,
                Night Shift, Focus Mode, or press <kbd className="px-1 py-0.5 rounded bg-black/10 dark:bg-white/15">⌘K</kbd> to search Jikeleza, React Native, Experience, or Resume.
              </li>
            </ul>
          </div>
        ) : (
          <div className="space-y-1.5">
            {KEYBOARD_SHORTCUTS_LIST.map((sc) => (
              <div
                key={sc.keys}
                className="flex items-center justify-between py-1.5 px-2.5 rounded-[8px] bg-black/[0.035] dark:bg-white/[0.05] text-[12.5px]"
              >
                <span>{sc.description}</span>
                <kbd className="font-mono text-[11.5px] font-semibold px-2 py-0.5 rounded bg-black/10 dark:bg-white/15">
                  {sc.keys}
                </kbd>
              </div>
            ))}
          </div>
        )}
      </div>
    </WindowFrame>
  );
}
