import { useEffect, useRef, useState } from "react";
import { Check, ChevronRight } from "lucide-react";
import { useOutsideClick } from "../../../hooks/useOutsideClick.js";
import { canFolderReceiveVisitorItems, getFolderOperationMode, isInTrash } from "../engine/vfsEngine.js";
import { useFinderStore } from "../store/finderStore.js";
import { BUILTIN_TAGS, FINDER_SORT_FIELDS, SYSTEM_IDS } from "../types/finderTypes.js";

export default function FinderContextMenu({
  menu,
  windowId,
  orderedIds = [],
  onClose,
  onOpenItem,
  onNewFinderWindow,
  onTriggerUpload,
  onDownloadItems,
}) {
  const nodes = useFinderStore((s) => s.nodes);
  const favorites = useFinderStore((s) => s.favorites);
  const customTags = useFinderStore((s) => s.customTags);
  const clipboard = useFinderStore((s) => s.clipboard);
  const preferences = useFinderStore((s) => s.preferences);
  const adminSession = useFinderStore((s) => s.adminSession);
  const activeTab = useFinderStore((s) => s.getActiveTab(windowId));

  const createTab = useFinderStore((s) => s.createTab);
  const startRename = useFinderStore((s) => s.startRename);
  const unlockFolderAsAdmin = useFinderStore((s) => s.unlockFolderAsAdmin);
  const lockFolderAsAdmin = useFinderStore((s) => s.lockFolderAsAdmin);
  const navigateTo = useFinderStore((s) => s.navigateTo);
  const duplicateSelection = useFinderStore((s) => s.duplicateSelection);
  const copySelection = useFinderStore((s) => s.copySelection);
  const cutSelection = useFinderStore((s) => s.cutSelection);
  const pasteIntoFolder = useFinderStore((s) => s.pasteIntoFolder);
  const moveItems = useFinderStore((s) => s.moveItems);
  const moveItemsToTrash = useFinderStore((s) => s.moveItemsToTrash);
  const restoreItems = useFinderStore((s) => s.restoreItems);
  const requestPermanentDelete = useFinderStore((s) => s.requestPermanentDelete);
  const openQuickLook = useFinderStore((s) => s.openQuickLook);
  const openGetInfo = useFinderStore((s) => s.openGetInfo);
  const toggleTagOnNodes = useFinderStore((s) => s.toggleTagOnNodes);
  const addFavorite = useFinderStore((s) => s.addFavorite);
  const removeFavorite = useFinderStore((s) => s.removeFavorite);
  const createNewFolder = useFinderStore((s) => s.createNewFolder);
  const openNewFileModal = useFinderStore((s) => s.openNewFileModal);
  const setPreference = useFinderStore((s) => s.setPreference);
  const lockedUnlocked = useFinderStore((s) => s.lockedFolder.unlocked);
  const lockLockedFolder = useFinderStore((s) => s.lockLockedFolder);

  const menuRef = useRef(null);
  const [subMenuOpen, setSubMenuOpen] = useState(null); // 'tags' | 'move' | 'sort' | 'view'

  useOutsideClick(menuRef, onClose, Boolean(menu));

  useEffect(() => {
    if (!menu) return undefined;
    const onKey = (e) => {
      if (e.key === "Escape") {
        e.preventDefault();
        onClose();
        return;
      }
      const items = menuRef.current?.querySelectorAll('[role="menuitem"]');
      if (!items || items.length === 0) return;
      const arr = Array.from(items);
      const idx = arr.indexOf(document.activeElement);
      if (e.key === "ArrowDown") {
        e.preventDefault();
        arr[(idx + 1) % arr.length]?.focus();
      } else if (e.key === "ArrowUp") {
        e.preventDefault();
        arr[(idx - 1 + arr.length) % arr.length]?.focus();
      }
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [menu, onClose]);

  if (!menu) return null;

  const allTags = [...BUILTIN_TAGS, ...(customTags || [])];

  if (menu.kind === "sidebar-favorite") {
    return (
      <div
        ref={menuRef}
        role="menu"
        style={{ left: menu.x, top: menu.y }}
        className="tahoe-glass-elevated fixed z-[9600] w-52 rounded-[13px] p-1.5 text-[12px] shadow-2xl select-none"
      >
        <button
          type="button"
          role="menuitem"
          onClick={() => {
            useFinderStore.getState().navigateTo(windowId, menu.targetId);
            onClose();
          }}
          className="w-full text-left px-2.5 py-1.5 rounded-[7px] hover:bg-[var(--accent-primary)] hover:text-white"
        >
          Open {menu.label}
        </button>
        {menu.targetId === SYSTEM_IDS.LOCKED && lockedUnlocked && (
          <button
            type="button"
            role="menuitem"
            onClick={() => {
              lockLockedFolder();
              onClose();
            }}
            className="w-full text-left px-2.5 py-1.5 rounded-[7px] hover:bg-amber-500 hover:text-white"
          >
            Lock Folder
          </button>
        )}
        {menu.targetId !== SYSTEM_IDS.LOCKED && (
          <button
            type="button"
            role="menuitem"
            onClick={() => {
              removeFavorite(menu.targetId);
              onClose();
            }}
            className="w-full text-left px-2.5 py-1.5 rounded-[7px] hover:bg-rose-500 hover:text-white"
          >
            Remove from Sidebar
          </button>
        )}
      </div>
    );
  }

  if (menu.kind === "empty") {
    const folder = nodes[menu.folderId];
    const opMode = getFolderOperationMode(nodes, folder?.id, {
      isAdminAuthenticated: adminSession.authenticated,
      unlockedFolderIds: adminSession.unlockedVfsIds,
    });
    const canWriteHere = Boolean(folder?.type === "folder" && opMode !== "system-locked");

    return (
      <div
        ref={menuRef}
        role="menu"
        style={{ left: menu.x, top: menu.y }}
        className="tahoe-glass-elevated fixed z-[9600] w-56 rounded-[13px] p-1.5 text-[12px] shadow-2xl select-none"
      >
        <button
          type="button"
          role="menuitem"
          disabled={!canWriteHere}
          onClick={() => {
            createNewFolder(windowId);
            onClose();
          }}
          className="w-full text-left px-2.5 py-1.5 rounded-[7px] hover:bg-[var(--accent-primary)] hover:text-white disabled:opacity-40"
        >
          New Folder
        </button>
        <button
          type="button"
          role="menuitem"
          disabled={!canWriteHere}
          onClick={() => {
            openNewFileModal(windowId, menu.folderId);
            onClose();
          }}
          className="w-full text-left px-2.5 py-1.5 rounded-[7px] hover:bg-[var(--accent-primary)] hover:text-white disabled:opacity-40"
        >
          New Document...
        </button>
        <button
          type="button"
          role="menuitem"
          disabled={!canWriteHere}
          onClick={() => {
            onTriggerUpload();
            onClose();
          }}
          className="w-full text-left px-2.5 py-1.5 rounded-[7px] hover:bg-[var(--accent-primary)] hover:text-white disabled:opacity-40"
        >
          Upload Files...
        </button>
        <div className="my-1 h-[1px] bg-[var(--os-separator)]" />
        <button
          type="button"
          role="menuitem"
          disabled={!canWriteHere || !clipboard?.nodeIds?.length}
          onClick={() => {
            pasteIntoFolder(windowId, menu.folderId);
            onClose();
          }}
          className="w-full text-left px-2.5 py-1.5 rounded-[7px] hover:bg-[var(--accent-primary)] hover:text-white disabled:opacity-40"
        >
          Paste Item{clipboard?.nodeIds?.length > 1 ? "s" : ""}
        </button>
        <div className="my-1 h-[1px] bg-[var(--os-separator)]" />

        <div
          className="relative"
          onMouseEnter={() => setSubMenuOpen("view")}
          onMouseLeave={() => setSubMenuOpen(null)}
        >
          <button
            type="button"
            role="menuitem"
            className="w-full flex items-center justify-between px-2.5 py-1.5 rounded-[7px] hover:bg-[var(--accent-primary)] hover:text-white"
          >
            <span>View</span>
            <ChevronRight className="w-3.5 h-3.5" />
          </button>
          {subMenuOpen === "view" && (
            <div className="tahoe-glass-elevated absolute left-full top-0 ml-1 w-40 rounded-[11px] p-1.5 shadow-xl">
              {[
                { id: "icons", label: "as Icons" },
                { id: "list", label: "as List" },
                { id: "columns", label: "as Columns" },
                { id: "gallery", label: "as Gallery" },
              ].map((v) => (
                <button
                  key={v.id}
                  type="button"
                  onClick={() => {
                    setPreference("viewMode", v.id);
                    onClose();
                  }}
                  className="w-full flex items-center justify-between px-2.5 py-1.5 rounded-[7px] hover:bg-[var(--accent-primary)] hover:text-white"
                >
                  <span>{v.label}</span>
                  {preferences.viewMode === v.id && <Check className="w-3.5 h-3.5" />}
                </button>
              ))}
            </div>
          )}
        </div>

        <div
          className="relative"
          onMouseEnter={() => setSubMenuOpen("sort")}
          onMouseLeave={() => setSubMenuOpen(null)}
        >
          <button
            type="button"
            role="menuitem"
            className="w-full flex items-center justify-between px-2.5 py-1.5 rounded-[7px] hover:bg-[var(--accent-primary)] hover:text-white"
          >
            <span>Sort By</span>
            <ChevronRight className="w-3.5 h-3.5" />
          </button>
          {subMenuOpen === "sort" && (
            <div className="tahoe-glass-elevated absolute left-full top-0 ml-1 w-44 rounded-[11px] p-1.5 shadow-xl">
              {FINDER_SORT_FIELDS.map((f) => (
                <button
                  key={f.id}
                  type="button"
                  onClick={() => {
                    setPreference("sortBy", f.id);
                    onClose();
                  }}
                  className="w-full flex items-center justify-between px-2.5 py-1.5 rounded-[7px] hover:bg-[var(--accent-primary)] hover:text-white"
                >
                  <span>{f.label}</span>
                  {preferences.sortBy === f.id && <Check className="w-3.5 h-3.5" />}
                </button>
              ))}
            </div>
          )}
        </div>

        {folder && (
          <>
            <div className="my-1 h-[1px] bg-[var(--os-separator)]" />
            <button
              type="button"
              role="menuitem"
              onClick={() => {
                openGetInfo(folder.id);
                onClose();
              }}
              className="w-full text-left px-2.5 py-1.5 rounded-[7px] hover:bg-[var(--accent-primary)] hover:text-white"
            >
              Get Info
            </button>
          </>
        )}
      </div>
    );
  }

  // Item context menu
  const item = menu.item;
  if (!item) return null;
  const selectedIds = activeTab?.selectedIds?.includes(item.id)
    ? activeTab.selectedIds
    : [item.id];
  const isMulti = selectedIds.length > 1;
  const inTrash = isInTrash(nodes, item.id);
  const allVisitor = selectedIds.every((id) => nodes[id]?.origin === "visitor" && !nodes[id]?.isReadOnly);
  const allAdminEditableCms = selectedIds.every((id) => {
    const n = nodes[id];
    if (!n || n.origin !== "cms" || !n.cmsMeta?.cmsId || !adminSession.authenticated) return false;
    return n.type === "file"
      ? adminSession.unlockedVfsIds.includes(n.parentId)
      : adminSession.unlockedVfsIds.includes(n.parentId) || adminSession.unlockedVfsIds.includes(n.id);
  });
  const canDeleteAdminCms = selectedIds.every((id) => {
    const n = nodes[id];
    return Boolean(
      n &&
        n.origin === "cms" &&
        n.cmsMeta?.cmsId &&
        adminSession.authenticated &&
        adminSession.unlockedVfsIds.includes(n.parentId)
    );
  });
  const canRenameItem = !isMulti && (allVisitor || allAdminEditableCms);
  const isCmsAdminFolder =
    !isMulti &&
    item.type === "folder" &&
    adminSession.authenticated &&
    Boolean(item.cmsMeta?.cmsId);
  const isCmsAdminFolderUnlocked = isCmsAdminFolder && adminSession.unlockedVfsIds.includes(item.id);
  const parentAllowCopy = canFolderReceiveVisitorItems(nodes, item.parentId);
  const isFolder = item.type === "folder";
  const isFav = favorites.includes(item.id);

  return (
    <div
      ref={menuRef}
      role="menu"
      style={{ left: menu.x, top: menu.y }}
      className="tahoe-glass-elevated fixed z-[9600] w-56 rounded-[13px] p-1.5 text-[12px] shadow-2xl select-none"
    >
      {inTrash ? (
        <>
          {allVisitor && (
            <button
              type="button"
              role="menuitem"
              onClick={() => {
                restoreItems(windowId, selectedIds);
                onClose();
              }}
              className="w-full text-left px-2.5 py-1.5 rounded-[7px] hover:bg-[var(--accent-primary)] hover:text-white font-medium"
            >
              Put Back
            </button>
          )}
          <button
            type="button"
            role="menuitem"
            onClick={() => {
              openGetInfo(item.id);
              onClose();
            }}
            className="w-full text-left px-2.5 py-1.5 rounded-[7px] hover:bg-[var(--accent-primary)] hover:text-white"
          >
            Get Info
          </button>
          {allVisitor && (
            <>
              <div className="my-1 h-[1px] bg-[var(--os-separator)]" />
              <button
                type="button"
                role="menuitem"
                onClick={() => {
                  requestPermanentDelete(selectedIds);
                  onClose();
                }}
                className="w-full text-left px-2.5 py-1.5 rounded-[7px] text-rose-500 hover:bg-rose-500 hover:text-white"
              >
                Delete Immediately...
              </button>
            </>
          )}
        </>
      ) : (
        <>
          {!isMulti && (
            <button
              type="button"
              role="menuitem"
              onClick={() => {
                onOpenItem(item);
                onClose();
              }}
              className="w-full text-left px-2.5 py-1.5 rounded-[7px] hover:bg-[var(--accent-primary)] hover:text-white font-medium"
            >
              Open
            </button>
          )}
          {!isMulti && isFolder && (
            <>
              <button
                type="button"
                role="menuitem"
                onClick={() => {
                  createTab(windowId, item.id);
                  onClose();
                }}
                className="w-full text-left px-2.5 py-1.5 rounded-[7px] hover:bg-[var(--accent-primary)] hover:text-white"
              >
                Open in New Tab
              </button>
              <button
                type="button"
                role="menuitem"
                onClick={() => {
                  onNewFinderWindow?.(item.id);
                  onClose();
                }}
                className="w-full text-left px-2.5 py-1.5 rounded-[7px] hover:bg-[var(--accent-primary)] hover:text-white"
              >
                Open in New Window
              </button>
            </>
          )}
          {!isMulti && !isFolder && (
            <button
              type="button"
              role="menuitem"
              onClick={() => {
                openQuickLook(windowId, item.id, orderedIds);
                onClose();
              }}
              className="w-full text-left px-2.5 py-1.5 rounded-[7px] hover:bg-[var(--accent-primary)] hover:text-white"
            >
              Quick Look
            </button>
          )}

          <div className="my-1 h-[1px] bg-[var(--os-separator)]" />

          {canRenameItem && (
            <button
              type="button"
              role="menuitem"
              onClick={() => {
                startRename(windowId, item.id);
                onClose();
              }}
              className="w-full text-left px-2.5 py-1.5 rounded-[7px] hover:bg-[var(--accent-primary)] hover:text-white"
            >
              Rename
            </button>
          )}
          {isCmsAdminFolder && (
            <button
              type="button"
              role="menuitem"
              onClick={() => {
                if (isCmsAdminFolderUnlocked) {
                  lockFolderAsAdmin(item.id);
                } else if (item.isLocked) {
                  navigateTo(windowId, item.id);
                } else {
                  unlockFolderAsAdmin(item.id);
                }
                onClose();
              }}
              className="w-full text-left px-2.5 py-1.5 rounded-[7px] hover:bg-[var(--accent-primary)] hover:text-white"
            >
              {isCmsAdminFolderUnlocked ? "Lock Folder (Admin)" : "Unlock Folder for Admin Editing"}
            </button>
          )}
          {parentAllowCopy && (
            <button
              type="button"
              role="menuitem"
              onClick={() => {
                duplicateSelection(windowId, selectedIds);
                onClose();
              }}
              className="w-full text-left px-2.5 py-1.5 rounded-[7px] hover:bg-[var(--accent-primary)] hover:text-white"
            >
              Duplicate
            </button>
          )}
          <button
            type="button"
            role="menuitem"
            onClick={() => {
              copySelection(windowId, selectedIds);
              onClose();
            }}
            className="w-full text-left px-2.5 py-1.5 rounded-[7px] hover:bg-[var(--accent-primary)] hover:text-white"
          >
            Copy {isMulti ? `${selectedIds.length} Items` : `"${item.name}"`}
          </button>
          {allVisitor && (
            <button
              type="button"
              role="menuitem"
              onClick={() => {
                cutSelection(windowId, selectedIds);
                onClose();
              }}
              className="w-full text-left px-2.5 py-1.5 rounded-[7px] hover:bg-[var(--accent-primary)] hover:text-white"
            >
              Cut
            </button>
          )}

          {allVisitor && (
            <div
              className="relative"
              onMouseEnter={() => setSubMenuOpen("move")}
              onMouseLeave={() => setSubMenuOpen(null)}
            >
              <button
                type="button"
                role="menuitem"
                className="w-full flex items-center justify-between px-2.5 py-1.5 rounded-[7px] hover:bg-[var(--accent-primary)] hover:text-white"
              >
                <span>Move to</span>
                <ChevronRight className="w-3.5 h-3.5" />
              </button>
              {subMenuOpen === "move" && (
                <div className="tahoe-glass-elevated absolute left-full top-0 ml-1 w-44 rounded-[11px] p-1.5 shadow-xl">
                  {[
                    { id: SYSTEM_IDS.DESKTOP, label: "Desktop" },
                    { id: SYSTEM_IDS.DOCUMENTS, label: "Documents" },
                    { id: SYSTEM_IDS.DOWNLOADS, label: "Downloads" },
                    { id: SYSTEM_IDS.PROJECTS, label: "Projects" },
                    { id: SYSTEM_IDS.ABOUT, label: "About Me" },
                    { id: SYSTEM_IDS.RESUME, label: "Resume" },
                  ].map((dest) => (
                    <button
                      key={dest.id}
                      type="button"
                      onClick={() => {
                        moveItems(windowId, selectedIds, dest.id);
                        onClose();
                      }}
                      className="w-full text-left px-2.5 py-1.5 rounded-[7px] hover:bg-[var(--accent-primary)] hover:text-white"
                    >
                      {dest.label}
                    </button>
                  ))}
                </div>
              )}
            </div>
          )}

          <button
            type="button"
            role="menuitem"
            onClick={() => {
              onDownloadItems(selectedIds);
              onClose();
            }}
            className="w-full text-left px-2.5 py-1.5 rounded-[7px] hover:bg-[var(--accent-primary)] hover:text-white"
          >
            {isMulti || isFolder ? "Download as ZIP" : "Download"}
          </button>

          {!isMulti && isFolder && (
            <button
              type="button"
              role="menuitem"
              onClick={() => {
                if (isFav) removeFavorite(item.id);
                else addFavorite(item.id);
                onClose();
              }}
              className="w-full text-left px-2.5 py-1.5 rounded-[7px] hover:bg-[var(--accent-primary)] hover:text-white"
            >
              {isFav ? "Remove from Favorites" : "Add to Favorites"}
            </button>
          )}

          <div
            className="relative"
            onMouseEnter={() => setSubMenuOpen("tags")}
            onMouseLeave={() => setSubMenuOpen(null)}
          >
            <button
              type="button"
              role="menuitem"
              className="w-full flex items-center justify-between px-2.5 py-1.5 rounded-[7px] hover:bg-[var(--accent-primary)] hover:text-white"
            >
              <span>Tags</span>
              <ChevronRight className="w-3.5 h-3.5" />
            </button>
            {subMenuOpen === "tags" && (
              <div className="tahoe-glass-elevated absolute left-full top-0 ml-1 w-44 rounded-[11px] p-1.5 shadow-xl max-h-56 overflow-y-auto os-scroll">
                {allTags.map((tag) => {
                  const has = item.tags?.includes(tag.id);
                  return (
                    <button
                      key={tag.id}
                      type="button"
                      onClick={() => {
                        toggleTagOnNodes(selectedIds, tag.id);
                        onClose();
                      }}
                      className="w-full flex items-center justify-between px-2.5 py-1.5 rounded-[7px] hover:bg-[var(--accent-primary)] hover:text-white"
                    >
                      <span className="flex items-center gap-2">
                        <span
                          style={{ backgroundColor: tag.color }}
                          className="w-2.5 h-2.5 rounded-full"
                        />
                        <span>{tag.name}</span>
                      </span>
                      {has && <Check className="w-3.5 h-3.5" />}
                    </button>
                  );
                })}
              </div>
            )}
          </div>

          <div className="my-1 h-[1px] bg-[var(--os-separator)]" />

          <button
            type="button"
            role="menuitem"
            onClick={() => {
              openGetInfo(item.id);
              onClose();
            }}
            className="w-full text-left px-2.5 py-1.5 rounded-[7px] hover:bg-[var(--accent-primary)] hover:text-white"
          >
            Get Info
          </button>

          {(allVisitor || canDeleteAdminCms) && (
            <button
              type="button"
              role="menuitem"
              onClick={() => {
                moveItemsToTrash(windowId, selectedIds);
                onClose();
              }}
              className="w-full text-left px-2.5 py-1.5 rounded-[7px] text-rose-500 hover:bg-rose-500 hover:text-white"
            >
              {canDeleteAdminCms ? "Delete from Production..." : "Move to Trash"}
            </button>
          )}
        </>
      )}
    </div>
  );
}
