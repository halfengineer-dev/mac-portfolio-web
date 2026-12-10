import AppIconBadge from "../../components/ui/AppIconBadge";

/**
 * Renders either a single Launchpad Application tile or a Folder tile
 * containing miniature previews of its contained applications.
 */
export default function LaunchpadTile({
  item,
  iconSize = 72,
  isSelected = false,
  isDragging = false,
  isDropTarget = false,
  dropMode = null, // 'reorder' | 'folder' | null
  onClick,
  onPointerDown,
  onKeyDown,
  tileRef,
}) {
  if (!item) return null;

  const isFolder = item.type === "folder";
  const label = isFolder ? item.name : item.app?.name || "";
  const description = isFolder
    ? `${item.apps.length} ${item.apps.length === 1 ? "app" : "apps"}`
    : item.app?.description || "";

  const miniCount = isFolder ? Math.min(9, item.apps.length) : 0;
  const miniCols = miniCount <= 4 ? 2 : 3;
  const miniIconSize = Math.max(
    11,
    Math.floor((iconSize - 16 - (miniCols - 1) * 4) / miniCols)
  );

  return (
    <div
      ref={tileRef}
      data-launchpad-tile
      data-token={item.token}
      className={`relative flex flex-col items-center justify-start select-none transition-opacity duration-150 ${
        isDragging ? "opacity-25 scale-95" : "opacity-100"
      }`}
    >
      <button
        type="button"
        onClick={onClick}
        onPointerDown={onPointerDown}
        onKeyDown={onKeyDown}
        title={description ? `${label} — ${description}` : label}
        aria-label={isFolder ? `${label} folder, ${item.apps.length} apps` : `Open ${label}`}
        className={`group relative flex flex-col items-center gap-2 p-2 rounded-[20px] transition-transform duration-150 focus:outline-none focus-visible:ring-2 focus-visible:ring-[#0a84ff] focus-visible:bg-white/15 ${
          isSelected ? "bg-white/18 ring-2 ring-white/45" : ""
        }`}
      >
        {/* Icon or Folder Squircle */}
        <div
          style={{ width: iconSize, height: iconSize }}
          className={`relative flex items-center justify-center transition-all duration-150 ${
            isDropTarget && dropMode === "folder"
              ? "scale-110 ring-3 ring-white/80 rounded-[24%] bg-white/25 shadow-[0_0_24px_rgba(255,255,255,0.4)]"
              : isDropTarget && dropMode === "reorder"
              ? "ring-2 ring-[#0a84ff] rounded-[24%]"
              : "group-hover:scale-[1.07] group-active:scale-[0.96]"
          }`}
        >
          {isFolder ? (
            <div
              style={{
                width: iconSize,
                height: iconSize,
                gridTemplateColumns: `repeat(${miniCols}, minmax(0, 1fr))`,
              }}
              className="rounded-[22%] p-2 bg-white/22 dark:bg-white/14 backdrop-blur-md border border-white/30 shadow-[0_10px_24px_rgba(0,0,0,0.32),inset_0_1px_0_rgba(255,255,255,0.35)] grid place-items-center gap-[3px] overflow-hidden"
            >
              {item.apps.slice(0, 9).map((subApp) => (
                <div
                  key={subApp.id}
                  style={{ width: miniIconSize, height: miniIconSize }}
                  className="flex items-center justify-center overflow-hidden"
                >
                  <AppIconBadge
                    app={subApp}
                    sizePx={miniIconSize}
                    variant="mini"
                  />
                </div>
              ))}
            </div>
          ) : (
            <div className="relative w-full h-full flex items-center justify-center group-hover:drop-shadow-[0_10px_20px_rgba(0,0,0,0.45)]">
              <AppIconBadge
                app={item.app}
                sizePx={iconSize}
                variant="launchpad"
              />
              {item.app?.badge && (
                <span className="absolute -top-1 -right-1 px-1.5 py-0.5 rounded-full text-[9px] font-bold uppercase tracking-wide bg-[#0a84ff] text-white shadow-md border border-white/40 leading-none">
                  {item.app.badge}
                </span>
              )}
            </div>
          )}
        </div>

        {/* App / Folder Label */}
        <span className="max-w-[96px] sm:max-w-[108px] text-center text-[12px] sm:text-[12.5px] font-medium text-white/95 group-hover:text-white leading-tight line-clamp-2 drop-shadow-[0_1px_4px_rgba(0,0,0,0.75)]">
          {label}
        </span>
      </button>
    </div>
  );
}
