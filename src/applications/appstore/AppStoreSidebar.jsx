import {
  Code2,
  Compass,
  Download,
  Layers,
  LayoutGrid,
  Search,
  Smartphone,
  Sparkles,
  X,
} from "lucide-react";
import { OWNER_PROFILE } from "../../constants/systemData";
import { APP_STORE_NAV } from "./appStoreCatalog";

const NAV_ICONS = {
  discover: Compass,
  projects: Sparkles,
  mobile: Smartphone,
  fullstack: Code2,
  system: LayoutGrid,
  updates: Download,
};

export default function AppStoreSidebar({
  activeTab,
  onSelectTab,
  searchQuery,
  onSearchChange,
  shippedCount,
  profileAvatar,
  profileName,
  onHeaderPointerDown,
  onClose,
  onMinimize,
  onToggleMaximize,
  isMaximized,
  isMobileView = false,
}) {
  return (
    <aside
      aria-label="App Store sections"
      className={`${
        isMobileView
          ? "w-full flex-1 flex flex-col min-h-0"
          : "w-[216px] lg:w-[232px] shrink-0 flex flex-col min-h-0 border-r border-[var(--os-separator)] bg-black/[0.03] dark:bg-[#191b20]/85"
      }`}
    >
      {/* Traffic Lights + Drag Handle */}
      {!isMobileView && (
        <div
          onPointerDown={onHeaderPointerDown}
          onDoubleClick={onToggleMaximize}
          className="h-[46px] px-4 flex items-center justify-between shrink-0 cursor-default select-none"
        >
          <div className="flex items-center gap-2 z-10">
            <button
              type="button"
              aria-label="Close App Store"
              onClick={onClose}
              className="w-3 h-3 rounded-full bg-[#ff5f57] hover:brightness-90 border border-black/12 shadow-inner flex items-center justify-center group"
            >
              <span className="text-[9px] font-bold text-black/65 opacity-0 group-hover:opacity-100 leading-none">
                ×
              </span>
            </button>
            <button
              type="button"
              aria-label="Minimize App Store"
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
          <span className="sr-only">Portfolio App Store</span>
        </div>
      )}

      {/* Search Field */}
      <div className="px-3 pb-3 shrink-0">
        <div className="relative flex items-center">
          <Search className="w-3.5 h-3.5 opacity-50 absolute left-2.5 pointer-events-none" />
          <input
            type="text"
            value={searchQuery}
            onChange={(e) => onSearchChange(e.target.value)}
            placeholder="Search projects & apps"
            aria-label="Search App Store"
            className="w-full h-8 pl-8 pr-7 rounded-[9px] bg-black/[0.06] dark:bg-white/[0.08] border border-black/[0.06] dark:border-white/[0.08] text-[12px] outline-none focus:ring-2 focus:ring-[#0a84ff] placeholder:opacity-55"
          />
          {searchQuery && (
            <button
              type="button"
              onClick={() => onSearchChange("")}
              aria-label="Clear search"
              className="absolute right-2 p-0.5 rounded-full hover:bg-black/10 dark:hover:bg-white/15 opacity-60 hover:opacity-100"
            >
              <X className="w-3 h-3" />
            </button>
          )}
        </div>
      </div>

      {/* Navigation List */}
      <nav aria-label="App Store categories" className="flex-1 overflow-y-auto os-scroll px-2.5 space-y-0.5">
        {APP_STORE_NAV.map((item) => {
          const Icon = NAV_ICONS[item.id] || Layers;
          const isActive = activeTab === item.id && !searchQuery.trim();
          return (
            <button
              key={item.id}
              type="button"
              onClick={() => onSelectTab(item.id)}
              className={`w-full flex items-center justify-between gap-2 px-2.5 py-2 rounded-[9px] text-[12.5px] font-medium transition-colors ${
                isActive
                  ? "bg-black/[0.08] dark:bg-white/[0.12] text-[var(--text-primary)] font-semibold"
                  : "text-[var(--text-primary)]/80 hover:bg-black/[0.05] dark:hover:bg-white/[0.06]"
              }`}
            >
              <span className="flex items-center gap-2.5 min-w-0">
                <Icon
                  className={`w-4 h-4 shrink-0 ${
                    isActive ? "text-[#0a84ff]" : "text-[#0a84ff]/85"
                  }`}
                />
                <span className="truncate">{item.label}</span>
              </span>
              {item.id === "updates" && shippedCount > 0 && (
                <span className="px-1.5 py-0.2 rounded-full bg-black/15 dark:bg-white/20 text-[10.5px] font-semibold tabular-nums">
                  {shippedCount}
                </span>
              )}
            </button>
          );
        })}
      </nav>

      {/* Bottom Profile Footer */}
      <div className="p-3 border-t border-[var(--os-separator)] shrink-0">
        <div className="flex items-center gap-2.5 px-1.5 py-1 rounded-[10px]">
          <img
            src={profileAvatar || "/images/profile.png"}
            alt={profileName || OWNER_PROFILE.name}
            className="w-7 h-7 rounded-full object-cover object-top ring-1 ring-black/10 dark:ring-white/20 shrink-0"
          />
          <div className="min-w-0">
            <div className="text-[12px] font-semibold truncate">
              {(profileName || OWNER_PROFILE.name).toLowerCase()}
            </div>
            <div className="text-[10px] opacity-55 truncate">Portfolio Developer</div>
          </div>
        </div>
      </div>
    </aside>
  );
}
