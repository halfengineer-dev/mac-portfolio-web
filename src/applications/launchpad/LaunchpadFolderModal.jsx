import { useEffect, useRef, useState } from "react";
import { ArrowUpRight, Check, Pencil, X } from "lucide-react";
import AppIconBadge from "../../components/ui/AppIconBadge";
import { animateLaunchpadFolderOpen } from "./launchpadAnimations";

export default function LaunchpadFolderModal({
  folder,
  iconSize = 68,
  allowEdit = true,
  onClose,
  onLaunchApp,
  onRenameFolder,
  onRemoveApp,
}) {
  const panelRef = useRef(null);
  const gridRef = useRef(null);
  const inputRef = useRef(null);

  const [editingTitle, setEditingTitle] = useState(false);
  const [draftTitle, setDraftTitle] = useState(folder?.name || "");
  const folderId = folder?.id;

  useEffect(() => {
    if (!folderId || !panelRef.current) return;
    const items = gridRef.current?.querySelectorAll("[data-folder-app-item]");
    animateLaunchpadFolderOpen(panelRef.current, items);
  }, [folderId]);

  useEffect(() => {
    if (editingTitle) {
      inputRef.current?.focus();
      inputRef.current?.select();
    }
  }, [editingTitle]);

  if (!folder) return null;

  const commitRename = () => {
    const clean = draftTitle.trim();
    if (clean && clean !== folder.name) {
      onRenameFolder?.(folder.id, clean);
    } else {
      setDraftTitle(folder.name);
    }
    setEditingTitle(false);
  };

  const folderIconSize = Math.max(54, Math.min(76, iconSize));

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-label={`${folder.name} folder`}
      onClick={(e) => {
        if (e.target === e.currentTarget) onClose();
      }}
      className="fixed inset-0 z-30 flex flex-col items-center justify-center px-4 pb-12 bg-black/35 backdrop-blur-md"
    >
      {/* Folder Title Above Panel (Authentic macOS Launchpad Folder Style) */}
      <div className="mb-4 flex items-center justify-center gap-2 max-w-[90vw]">
        {editingTitle ? (
          <form
            onSubmit={(e) => {
              e.preventDefault();
              commitRename();
            }}
            className="flex items-center gap-1.5"
          >
            <input
              ref={inputRef}
              type="text"
              value={draftTitle}
              maxLength={40}
              onChange={(e) => setDraftTitle(e.target.value)}
              onBlur={commitRename}
              onKeyDown={(e) => {
                if (e.key === "Escape") {
                  e.stopPropagation();
                  setDraftTitle(folder.name);
                  setEditingTitle(false);
                }
              }}
              aria-label="Folder name"
              className="px-3 py-1 rounded-xl bg-white/20 border border-white/35 text-white text-[22px] sm:text-[26px] font-semibold text-center outline-none focus:ring-2 focus:ring-[#0a84ff] w-[240px] sm:w-[300px]"
            />
            <button
              type="button"
              onMouseDown={(e) => {
                e.preventDefault();
                commitRename();
              }}
              aria-label="Save folder name"
              className="w-8 h-8 rounded-full bg-white/20 hover:bg-white/30 text-white flex items-center justify-center"
            >
              <Check className="w-4 h-4" />
            </button>
          </form>
        ) : (
          <div className="flex items-center gap-2">
            <h2
              onClick={() => {
                if (allowEdit) {
                  setDraftTitle(folder.name);
                  setEditingTitle(true);
                }
              }}
              className={`text-[24px] sm:text-[28px] font-semibold text-white tracking-tight drop-shadow-[0_2px_10px_rgba(0,0,0,0.45)] ${
                allowEdit ? "cursor-text hover:opacity-90" : ""
              }`}
            >
              {folder.name}
            </h2>
            {allowEdit && (
              <button
                type="button"
                onClick={() => {
                  setDraftTitle(folder.name);
                  setEditingTitle(true);
                }}
                aria-label="Rename folder"
                title="Rename folder"
                className="w-7 h-7 rounded-full bg-white/15 hover:bg-white/28 text-white/85 hover:text-white flex items-center justify-center transition-colors"
              >
                <Pencil className="w-3.5 h-3.5" />
              </button>
            )}
          </div>
        )}
      </div>

      {/* Folder Translucent Liquid Glass Surface */}
      <div
        ref={panelRef}
        className="relative w-full max-w-[540px] rounded-[30px] p-5 sm:p-7 bg-white/18 dark:bg-slate-900/45 backdrop-blur-2xl border border-white/30 shadow-[0_28px_72px_rgba(0,0,0,0.5),inset_0_1px_0_rgba(255,255,255,0.32)]"
      >
        <button
          type="button"
          onClick={onClose}
          aria-label="Close folder"
          className="absolute top-3.5 right-3.5 w-7 h-7 rounded-full bg-white/15 hover:bg-white/30 text-white flex items-center justify-center transition-colors focus-visible:outline-2 focus-visible:outline-[#0a84ff]"
        >
          <X className="w-4 h-4" />
        </button>

        <div
          ref={gridRef}
          className="grid grid-cols-2 xs:grid-cols-3 sm:grid-cols-3 gap-x-4 gap-y-5 pt-2 max-h-[54vh] overflow-y-auto os-scroll"
        >
          {folder.apps.map((app) => (
            <div
              key={app.id}
              data-folder-app-item
              className="group relative flex flex-col items-center"
            >
              {allowEdit && onRemoveApp && (
                <button
                  type="button"
                  onClick={(e) => {
                    e.stopPropagation();
                    onRemoveApp(app.id, folder.id);
                  }}
                  title={`Move ${app.name} out of ${folder.name}`}
                  aria-label={`Move ${app.name} out of folder`}
                  className="opacity-0 group-hover:opacity-100 focus-visible:opacity-100 transition-opacity absolute top-0.5 right-2 z-10 w-5 h-5 rounded-full bg-black/55 hover:bg-black/80 text-white border border-white/25 flex items-center justify-center"
                >
                  <ArrowUpRight className="w-3 h-3" />
                </button>
              )}

              <button
                type="button"
                onClick={() => onLaunchApp(app.id)}
                title={app.description ? `${app.name} — ${app.description}` : app.name}
                aria-label={`Open ${app.name}`}
                className="flex flex-col items-center gap-2 p-2 rounded-[18px] hover:bg-white/12 transition-all duration-150 focus:outline-none focus-visible:ring-2 focus-visible:ring-[#0a84ff]"
              >
                <div className="transition-transform duration-150 group-hover:scale-[1.07] group-active:scale-[0.96]">
                  <AppIconBadge
                    app={app}
                    sizePx={folderIconSize}
                    variant="launchpad"
                  />
                </div>
                <span className="max-w-[96px] text-center text-[12px] sm:text-[12.5px] font-medium text-white leading-tight line-clamp-2 drop-shadow-[0_1px_4px_rgba(0,0,0,0.7)]">
                  {app.name}
                </span>
              </button>
            </div>
          ))}
        </div>
      </div>
    </div>
  );
}
