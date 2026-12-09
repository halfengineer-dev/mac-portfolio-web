import { OWNER_PROFILE } from "../../../constants/systemData";
import { SIDEBAR_GROUPS } from "../config/settingsConfig";
import { CategoryIcon } from "./SettingsPrimitives";
import SettingsSearch from "./SettingsSearch";

export default function SettingsSidebar({
  activeScreen,
  onSelectScreen,
  onHeaderPointerDown,
  onClose,
  onMinimize,
  onToggleMaximize,
  isMaximized,
  isMobileView = false,
}) {
  const isAppleAccountActive = activeScreen === "appleAccount";

  return (
    <aside
      aria-label="System Settings categories"
      className={`${
        isMobileView
          ? "w-full flex-1 flex flex-col min-h-0"
          : "w-[232px] md:w-[258px] lg:w-[272px] shrink-0 flex flex-col min-h-0 border-r border-[var(--os-separator)] bg-black/[0.03] dark:bg-[#1e2026]/80"
      }`}
    >
      {/* Top Traffic Lights + Window Drag Bar (Desktop / Tablet) */}
      {!isMobileView && (
        <div
          onPointerDown={onHeaderPointerDown}
          onDoubleClick={onToggleMaximize}
          className="h-[44px] px-4 flex items-center justify-between shrink-0 cursor-default select-none"
        >
          <div className="flex items-center gap-2 z-10">
            <button
              type="button"
              aria-label="Close System Settings"
              onClick={onClose}
              className="w-3 h-3 rounded-full bg-[#ff5f57] hover:brightness-90 border border-black/12 shadow-inner flex items-center justify-center group"
            >
              <span className="text-[9px] font-bold text-black/65 opacity-0 group-hover:opacity-100 leading-none">
                ×
              </span>
            </button>
            <button
              type="button"
              aria-label="Minimize System Settings"
              onClick={onMinimize}
              className="w-3 h-3 rounded-full bg-[#febc2e] hover:brightness-90 border border-black/12 shadow-inner flex items-center justify-center group"
            >
              <span className="text-[9px] font-bold text-black/65 opacity-0 group-hover:opacity-100 leading-none">
                −
              </span>
            </button>
            <button
              type="button"
              aria-label={isMaximized ? "Exit Full Screen" : "Enter Full Screen"}
              onClick={onToggleMaximize}
              className="w-3 h-3 rounded-full bg-[#28c840] hover:brightness-90 border border-black/12 shadow-inner flex items-center justify-center group"
            >
              <span className="text-[8px] font-bold text-black/65 opacity-0 group-hover:opacity-100 leading-none">
                +
              </span>
            </button>
          </div>
          <span className="sr-only">System Settings</span>
        </div>
      )}

      {/* Search Field */}
      <div className="px-3 pb-2.5 shrink-0">
        <SettingsSearch onSelectResult={onSelectScreen} />
      </div>

      {/* Scrollable Profile + Category Navigation */}
      <nav
        aria-label="Settings navigation"
        className="flex-1 overflow-y-auto os-scroll px-2.5 pb-4 space-y-1"
      >
        {/* Apple Account Profile Card */}
        <button
          type="button"
          onClick={() => onSelectScreen("appleAccount", null)}
          aria-current={isAppleAccountActive ? "page" : undefined}
          className={`w-full flex items-center gap-2.5 px-2.5 py-2 rounded-[10px] text-left transition-colors mb-2 ${
            isAppleAccountActive
              ? "bg-[var(--accent-primary)] text-white shadow-xs"
              : "hover:bg-black/[0.05] dark:hover:bg-white/[0.07]"
          }`}
        >
          <CategoryIcon id="appleAccount" size="md" />
          <div className="min-w-0 flex-1">
            <div className="text-[13px] font-semibold leading-tight truncate">
              {OWNER_PROFILE.name.toLowerCase()}
            </div>
            <div
              className={`text-[11px] leading-tight truncate mt-0.5 ${
                isAppleAccountActive ? "text-white/85" : "text-[var(--text-secondary)]"
              }`}
            >
              Apple Account
            </div>
          </div>
        </button>

        {SIDEBAR_GROUPS.map((group, groupIdx) => (
          <div key={group.id}>
            {groupIdx > 0 && (
              <div
                aria-hidden="true"
                className="my-2 mx-2 h-[1px] bg-[var(--os-separator)]"
              />
            )}
            <div className="space-y-0.5">
              {group.items.map((item) => {
                const active = activeScreen === item.id;
                return (
                  <button
                    key={item.id}
                    type="button"
                    onClick={() => onSelectScreen(item.id, null)}
                    aria-current={active ? "page" : undefined}
                    className={`w-full flex items-center gap-2.5 px-2.5 py-[6px] rounded-[9px] text-[13px] text-left transition-colors focus-visible:outline-2 focus-visible:outline-[var(--accent-primary)] ${
                      active
                        ? "bg-[var(--accent-primary)] text-white font-medium shadow-xs"
                        : "hover:bg-black/[0.05] dark:hover:bg-white/[0.07]"
                    }`}
                  >
                    <CategoryIcon id={item.id} size="sm" />
                    <span className="truncate leading-snug">{item.label}</span>
                  </button>
                );
              })}
            </div>
          </div>
        ))}
      </nav>
    </aside>
  );
}
