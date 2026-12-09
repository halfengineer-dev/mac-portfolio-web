import { ArrowLeft, Columns3, GalleryHorizontal, LayoutGrid, List } from "lucide-react";
import { locations } from "#constants";
import { useDesktopStore } from "../../store/desktopStore";
import { useCmsStore } from "../../store/cmsStore";
import WindowFrame from "./WindowFrame";

export default function FinderWindow() {
  const finderLocation = useDesktopStore((s) => s.finderLocation);
  const finderFolderId = useDesktopStore((s) => s.finderFolderId);
  const finderViewMode = useDesktopStore((s) => s.finderViewMode);
  const finderShowToolbar = useDesktopStore((s) => s.finderShowToolbar);
  const finderShowSidebar = useDesktopStore((s) => s.finderShowSidebar);
  const finderSelectedItemId = useDesktopStore((s) => s.finderSelectedItemId);

  const setFinderLocation = useDesktopStore((s) => s.setFinderLocation);
  const setFinderFolderId = useDesktopStore((s) => s.setFinderFolderId);
  const setFinderViewMode = useDesktopStore((s) => s.setFinderViewMode);
  const setFinderSelectedItem = useDesktopStore((s) => s.setFinderSelectedItem);
  const openWindow = useDesktopStore((s) => s.openWindow);

  const cmsLocations = useCmsStore((s) => s.data.finder?.locations);
  const activeLocations =
    cmsLocations && Object.keys(cmsLocations).length > 0 ? cmsLocations : locations;

  const activeLocation = activeLocations[finderLocation] || activeLocations.work || locations.work;
  const activeFolder =
    finderFolderId !== null
      ? (activeLocation.children || []).find((c) => c.id === finderFolderId) || null
      : null;

  const currentItems = activeFolder ? activeFolder.children || [] : activeLocation.children || [];

  const handleOpenItem = (item) => {
    if (item.kind === "folder") {
      setFinderFolderId(item.id);
      return;
    }
    if (item.fileType === "txt" || item.fileType === "md" || item.fileType === "json") {
      openWindow("txtfile", item);
    } else if (item.fileType === "img") {
      openWindow("imgfile", item);
    } else if (item.fileType === "pdf") {
      openWindow("resume", item);
    } else if (item.fileType === "url" || item.internalUrl || item.href) {
      openWindow(
        "safari",
        { url: item.internalUrl || item.href, newTab: true },
        { recentLabel: item.name }
      );
    }
  };

  const title = activeFolder ? `${activeLocation.name} — ${activeFolder.name}` : `Finder — ${activeLocation.name}`;

  return (
    <WindowFrame
      windowId="finder"
      title={title}
      widthClass="w-[min(94vw,760px)]"
      initialPosition={{ top: 68, left: 90 }}
    >
      {/* Optional Finder Toolbar (controlled by View -> Show/Hide Toolbar) */}
      {finderShowToolbar && (
        <div className="h-10 px-3 border-b border-[var(--os-separator)] flex items-center justify-between gap-3 bg-black/[0.02] dark:bg-white/[0.02] shrink-0">
          <div className="flex items-center gap-2">
            <button
              type="button"
              disabled={!activeFolder}
              onClick={() => setFinderFolderId(null)}
              aria-label="Back to folder"
              className="w-7 h-7 rounded-[6px] flex items-center justify-center hover:bg-black/8 dark:hover:bg-white/10 disabled:opacity-30"
            >
              <ArrowLeft className="w-4 h-4" />
            </button>
            <span className="text-[12px] font-semibold truncate">
              {activeFolder ? activeFolder.name : activeLocation.name}
            </span>
          </div>

          {/* View Mode Switcher synced with Menu Bar View Menu */}
          <div className="flex items-center gap-0.5 p-0.5 rounded-[7px] bg-black/7 dark:bg-white/10">
            {[
              { id: "icons", icon: LayoutGrid, label: "As Icons" },
              { id: "list", icon: List, label: "As List" },
              { id: "columns", icon: Columns3, label: "As Columns" },
              { id: "gallery", icon: GalleryHorizontal, label: "As Gallery" },
            ].map((mode) => {
              const Icon = mode.icon;
              const active = finderViewMode === mode.id;
              return (
                <button
                  key={mode.id}
                  type="button"
                  title={mode.label}
                  aria-label={mode.label}
                  onClick={() => setFinderViewMode(mode.id)}
                  className={`p-1.5 rounded-[5px] ${
                    active
                      ? "bg-white dark:bg-white/20 shadow-xs text-[#007aff]"
                      : "opacity-65 hover:opacity-100"
                  }`}
                >
                  <Icon className="w-3.5 h-3.5" />
                </button>
              );
            })}
          </div>
        </div>
      )}

      <div className="flex flex-1 min-h-[340px] max-h-[65vh] group-data-[maximized=true]/win:max-h-none">
        {/* Translucent Inset Tahoe Sidebar */}
        {finderShowSidebar && (
          <aside className="w-40 sm:w-50 m-2 sm:mr-0 rounded-[14px] border border-[var(--os-separator)] bg-[var(--surface-secondary)] backdrop-blur-md p-3 space-y-4 shrink-0 overflow-y-auto os-scroll">
            <div>
              <h3 className="text-[11px] font-semibold uppercase tracking-wider opacity-45 px-2 mb-1.5">
                Favorites
              </h3>
              <ul className="space-y-0.5">
                {Object.values(activeLocations).map((loc) => {
                  const active = finderLocation === loc.type;
                  return (
                    <li key={loc.id}>
                      <button
                        type="button"
                        onClick={() => setFinderLocation(loc.type, null)}
                        className={`w-full flex items-center gap-2 px-2.5 py-1.5 rounded-[9px] text-[12.5px] font-medium text-left transition-colors ${
                          active
                            ? "bg-[var(--accent-primary)]/16 text-[var(--accent-primary)]"
                            : "hover:bg-black/6 dark:hover:bg-white/10"
                        }`}
                      >
                        <img src={loc.icon} alt="" className="w-4 h-4 dark:invert opacity-80" />
                        <span className="truncate">{loc.name}</span>
                      </button>
                    </li>
                  );
                })}
              </ul>
            </div>

            <div>
              <h3 className="text-[11px] font-semibold uppercase tracking-wider opacity-45 px-2 mb-1.5">
                Featured Work
              </h3>
              <ul className="space-y-0.5">
                {(activeLocations.work?.children || [])
                  .filter((proj) => proj.kind === "folder")
                  .map((proj) => (
                  <li key={proj.id}>
                    <button
                      type="button"
                      onClick={() => setFinderLocation("work", proj.id)}
                      className={`w-full flex items-center gap-2 px-2.5 py-1.5 rounded-[7px] text-[12px] text-left truncate ${
                        finderLocation === "work" && finderFolderId === proj.id
                          ? "bg-[#007aff]/15 text-[#007aff] font-medium"
                          : "hover:bg-black/6 dark:hover:bg-white/10"
                      }`}
                    >
                      <img src="/images/folder.png" alt="" className="w-4 h-4 shrink-0" />
                      <span className="truncate">{proj.name}</span>
                    </button>
                  </li>
                ))}
              </ul>
            </div>
          </aside>
        )}

        {/* Content Area */}
        <div className="flex-1 p-5 os-scroll overflow-y-auto">
          {activeFolder?.summary && (
            <div className="mb-4 p-3 rounded-[10px] bg-[#007aff]/8 border border-[#007aff]/20">
              <div className="text-[13px] font-bold">{activeFolder.name}</div>
              <p className="text-[12px] opacity-80 mt-0.5">{activeFolder.summary}</p>
              {activeFolder.techStack && (
                <div className="flex flex-wrap gap-1 mt-2">
                  {activeFolder.techStack.map((t) => (
                    <span
                      key={t}
                      className="text-[10.5px] font-medium px-2 py-0.5 rounded bg-black/8 dark:bg-white/12"
                    >
                      {t}
                    </span>
                  ))}
                </div>
              )}
            </div>
          )}

          {finderViewMode === "list" || finderViewMode === "columns" ? (
            <div className="divide-y divide-[var(--os-separator)] border border-[var(--os-separator)] rounded-[10px] overflow-hidden">
              {currentItems.map((item) => {
                const selected = finderSelectedItemId === item.id;
                return (
                  <button
                    key={item.id}
                    type="button"
                    onClick={() => setFinderSelectedItem(item.id)}
                    onDoubleClick={() => handleOpenItem(item)}
                    className={`w-full flex items-center justify-between px-3 py-2 text-left text-[12.5px] ${
                      selected
                        ? "bg-[#007aff] text-white"
                        : "hover:bg-black/5 dark:hover:bg-white/8"
                    }`}
                  >
                    <span className="flex items-center gap-2.5 min-w-0">
                      <img src={item.icon} alt="" className="w-5 h-5 object-contain shrink-0" />
                      <span className="font-medium truncate">{item.name}</span>
                    </span>
                    <span className="text-[11px] opacity-65 shrink-0 capitalize">
                      {item.kind === "folder" ? "Folder" : item.fileType || "File"}
                    </span>
                  </button>
                );
              })}
            </div>
          ) : (
            <div
              className={`grid gap-4 ${
                finderViewMode === "gallery"
                  ? "grid-cols-1 sm:grid-cols-2"
                  : "grid-cols-2 sm:grid-cols-3 md:grid-cols-4"
              }`}
            >
              {currentItems.map((item) => {
                const selected = finderSelectedItemId === item.id;
                return (
                  <button
                    key={item.id}
                    type="button"
                    onClick={() => {
                      setFinderSelectedItem(item.id);
                      handleOpenItem(item);
                    }}
                    className={`group flex flex-col items-center text-center p-3 rounded-[12px] transition-colors ${
                      selected
                        ? "bg-[#007aff]/15 ring-1 ring-[#007aff]"
                        : "hover:bg-black/5 dark:hover:bg-white/8"
                    }`}
                  >
                    <img
                      src={item.icon}
                      alt={item.name}
                      className="w-14 h-14 object-contain mb-2 group-hover:scale-105 transition-transform"
                    />
                    <span className="text-[12px] font-medium leading-snug line-clamp-2">
                      {item.name}
                    </span>
                    {item.techStack && (
                      <span className="text-[10px] opacity-55 mt-1 truncate max-w-full">
                        {item.techStack.slice(0, 2).join(" · ")}
                      </span>
                    )}
                  </button>
                );
              })}
            </div>
          )}
        </div>
      </div>
    </WindowFrame>
  );
}
