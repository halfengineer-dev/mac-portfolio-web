import { useEffect, useRef, useState } from "react";
import {
  ArrowDown,
  ArrowUp,
  ChevronLeft,
  ChevronRight,
  Download,
  ExternalLink,
  Eye,
  EyeOff,
  FolderOpen,
  Globe,
  HardDrive,
  Info,
  KeyRound,
  Laptop,
  Loader2,
  Lock,
  Radio,
  RefreshCw,
  RotateCcw,
  Share2,
  Smartphone,
  Trash2,
  Unlock,
  Upload,
  X,
} from "lucide-react";
import { useCmsStore } from "../../../store/cmsStore.ts";
import { useDesktopStore } from "../../../store/desktopStore.js";
import { SafeMarkdownView } from "../../../utils/safeMarkdown.tsx";
import {
  canAcceptDropTarget,
  formatDisplayName,
  formatFileSize,
  getChildren,
  getFolderOperationMode,
  getNodeAncestors,
  getVirtualPath,
  groupNodes,
  sortNodes,
  splitNameExtension,
} from "../engine/vfsEngine.js";
import { useFinderStore } from "../store/finderStore.js";
import { SYSTEM_IDS, VIRTUAL_LOCATIONS } from "../types/finderTypes.js";
import { formatFinderDate, useResolvedNodeUrl } from "../hooks/useFinderNodeUrl.js";
import {
  FinderItemThumbnail,
  SmallKindIcon,
  TagDots,
} from "./FinderIcons.jsx";

function InlineRenameInput({ node, onCommit, onCancel, className = "" }) {
  const inputRef = useRef(null);
  const [value, setValue] = useState(node.name);
  const committedRef = useRef(false);

  useEffect(() => {
    const el = inputRef.current;
    if (!el) return;
    el.focus();
    if (node.type === "file") {
      const { stem } = splitNameExtension(node.name);
      el.setSelectionRange(0, stem.length);
    } else {
      el.select();
    }
  }, [node.id, node.name, node.type]);

  const finish = () => {
    if (committedRef.current) return;
    committedRef.current = true;
    const trimmed = value.trim();
    if (!trimmed || trimmed === node.name) {
      onCancel();
    } else {
      onCommit(node.id, trimmed);
    }
  };

  return (
    <input
      ref={inputRef}
      type="text"
      value={value}
      onClick={(e) => e.stopPropagation()}
      onDoubleClick={(e) => e.stopPropagation()}
      onChange={(e) => setValue(e.target.value)}
      onBlur={finish}
      onKeyDown={(e) => {
        e.stopPropagation();
        if (e.key === "Enter") {
          e.preventDefault();
          finish();
        } else if (e.key === "Escape") {
          e.preventDefault();
          committedRef.current = true;
          onCancel();
        }
      }}
      aria-label={`Rename ${node.name}`}
      className={`px-1.5 py-0.5 rounded-[5px] bg-white dark:bg-[#1e2230] text-[var(--text-primary)] border border-[var(--accent-primary)] outline-none text-[12px] shadow-sm ${className}`}
    />
  );
}

function SimulatedSpecialView({ locationId, windowId }) {
  const navigateTo = useFinderStore((s) => s.navigateTo);
  const storageUsageBytes = useFinderStore((s) => s.storageUsageBytes);
  const nodes = useFinderStore((s) => s.nodes);
  const showToast = useDesktopStore((s) => s.showToast);

  if (locationId === VIRTUAL_LOCATIONS.AIRDROP) {
    return (
      <div className="flex-1 flex flex-col items-center justify-center p-6 text-center space-y-4">
        <div className="relative w-28 h-28 rounded-full bg-[var(--accent-primary)]/10 border border-[var(--accent-primary)]/25 flex items-center justify-center">
          <div className="absolute inset-2 rounded-full border border-[var(--accent-primary)]/20 animate-ping" />
          <Radio className="w-10 h-10 text-[var(--accent-primary)]" />
        </div>
        <div className="space-y-1 max-w-md">
          <h2 className="text-[16px] font-bold">AirDrop</h2>
          <p className="text-[12.5px] opacity-70">
            Simulated portfolio sharing radar. Share Sourav&apos;s portfolio or resume instantly.
          </p>
        </div>
        <div className="flex flex-wrap items-center justify-center gap-2 pt-2">
          <button
            type="button"
            onClick={() => {
              if (typeof window !== "undefined") {
                navigator.clipboard?.writeText(window.location.href).catch(() => {});
                showToast("AirDrop Link Copied", "Portfolio URL copied to clipboard.");
              }
            }}
            className="px-3.5 py-1.5 rounded-[9px] bg-[var(--accent-primary)] text-white text-[12px] font-medium flex items-center gap-1.5 hover:opacity-95"
          >
            <Share2 className="w-3.5 h-3.5" />
            <span>Share Portfolio Link</span>
          </button>
          <button
            type="button"
            onClick={() => navigateTo(windowId, SYSTEM_IDS.RESUME)}
            className="px-3.5 py-1.5 rounded-[9px] bg-black/7 dark:bg-white/10 text-[12px] font-medium hover:bg-black/12"
          >
            Open Resume Folder
          </button>
        </div>
      </div>
    );
  }

  if (locationId === VIRTUAL_LOCATIONS.NETWORK) {
    return (
      <div className="flex-1 p-6 space-y-4">
        <div>
          <h2 className="text-[15px] font-bold">Network Locations</h2>
          <p className="text-[12px] opacity-65">Simulated portfolio network volumes</p>
        </div>
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 max-w-xl">
          {[
            { name: "Portfolio Showcase Share", sub: "Published CMS Projects & Docs", target: SYSTEM_IDS.PROJECTS },
            { name: "Public Resume Vault", sub: "Active PDF & Bio", target: SYSTEM_IDS.RESUME },
          ].map((srv) => (
            <button
              key={srv.name}
              type="button"
              onClick={() => navigateTo(windowId, srv.target)}
              className="flex items-center gap-3 p-3.5 rounded-[12px] border border-[var(--os-separator)] bg-black/[0.02] dark:bg-white/[0.03] hover:bg-[var(--accent-primary)]/10 text-left transition-colors"
            >
              <Globe className="w-8 h-8 text-sky-500 shrink-0" />
              <div className="min-w-0">
                <div className="text-[13px] font-semibold truncate">{srv.name}</div>
                <div className="text-[11.5px] opacity-65 truncate">{srv.sub}</div>
              </div>
            </button>
          ))}
        </div>
      </div>
    );
  }

  // Connected Devices
  const visitorFilesCount = Object.values(nodes).filter((n) => n.origin === "visitor").length;
  return (
    <div className="flex-1 p-6 space-y-4">
      <div>
        <h2 className="text-[15px] font-bold">Connected Devices</h2>
        <p className="text-[12px] opacity-65">Virtual volumes &amp; simulated devices in this session</p>
      </div>
      <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 max-w-2xl">
        <button
          type="button"
          onClick={() => navigateTo(windowId, SYSTEM_IDS.ROOT)}
          className="flex items-center gap-3 p-3.5 rounded-[12px] border border-[var(--os-separator)] bg-black/[0.02] dark:bg-white/[0.03] hover:bg-[var(--accent-primary)]/10 text-left"
        >
          <HardDrive className="w-8 h-8 text-slate-500 shrink-0" />
          <div className="min-w-0">
            <div className="text-[13px] font-semibold">Macintosh HD (Virtual)</div>
            <div className="text-[11.5px] opacity-65">
              {visitorFilesCount} visitor items · {formatFileSize(storageUsageBytes)} blobs in browser
            </div>
          </div>
        </button>

        <div className="flex items-center gap-3 p-3.5 rounded-[12px] border border-[var(--os-separator)] bg-black/[0.02] dark:bg-white/[0.03]">
          <Smartphone className="w-8 h-8 text-indigo-500 shrink-0" />
          <div className="min-w-0">
            <div className="text-[13px] font-semibold">iPhone Simulator</div>
            <div className="text-[11.5px] opacity-65">Connected for Jikeleza &amp; Ek Pehal</div>
          </div>
        </div>

        <div className="flex items-center gap-3 p-3.5 rounded-[12px] border border-[var(--os-separator)] bg-black/[0.02] dark:bg-white/[0.03]">
          <Laptop className="w-8 h-8 text-emerald-500 shrink-0" />
          <div className="min-w-0">
            <div className="text-[13px] font-semibold">Sourav&apos;s MacBook Pro</div>
            <div className="text-[11.5px] opacity-65">macOS Tahoe Portfolio Session</div>
          </div>
        </div>
      </div>
    </div>
  );
}

function LockedFolderGate({ compact = false }) {
  const lockedFolder = useFinderStore((s) => s.lockedFolder);
  const unlockLockedFolder = useFinderStore((s) => s.unlockLockedFolder);
  const clearLockedFolderError = useFinderStore((s) => s.clearLockedFolderError);
  const lockedMeta = useCmsStore((s) => s.data?.lockedFolder);

  const [password, setPassword] = useState("");
  const [showPassword, setShowPassword] = useState(false);

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (lockedFolder.unlocking) return;
    await unlockLockedFolder(password);
  };

  if (lockedMeta?.enabled === false) {
    return (
      <div
        onClick={(e) => e.stopPropagation()}
        className="flex-1 flex flex-col items-center justify-center p-6 text-center space-y-2"
      >
        <div className="w-12 h-12 rounded-[14px] bg-black/8 dark:bg-white/10 flex items-center justify-center">
          <Lock className="w-6 h-6 opacity-60" />
        </div>
        <h2 className="text-[15px] font-bold">Locked Folder Disabled</h2>
        <p className="text-[12px] opacity-65 max-w-xs">
          Access to the Locked Folder is currently disabled by the administrator.
        </p>
      </div>
    );
  }

  return (
    <div
      onClick={(e) => e.stopPropagation()}
      className={`flex-1 flex flex-col items-center justify-center ${compact ? "p-4" : "p-6"}`}
    >
      <div className="w-full max-w-[340px] rounded-[18px] border border-[var(--os-separator)] bg-black/[0.02] dark:bg-white/[0.03] backdrop-blur-md p-5 shadow-lg space-y-4">
        <div className="flex flex-col items-center text-center space-y-2">
          <div className="w-12 h-12 rounded-[14px] bg-amber-500/15 border border-amber-500/30 flex items-center justify-center text-amber-500 shadow-xs">
            <Lock className="w-6 h-6" />
          </div>
          <div>
            <h2 className="text-[15px] font-bold">Locked Folder</h2>
            <p className="text-[12px] opacity-70 mt-0.5 leading-snug">
              Enter the password to access protected documents, PDFs, and images.
            </p>
          </div>
          {lockedMeta?.hint && (
            <div className="text-[11px] px-2.5 py-1 rounded-full bg-black/6 dark:bg-white/8 opacity-75">
              Hint: {lockedMeta.hint}
            </div>
          )}
        </div>

        <form onSubmit={handleSubmit} className="space-y-3">
          <div className="relative">
            <KeyRound className="w-3.5 h-3.5 opacity-50 absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none" />
            <input
              type={showPassword ? "text" : "password"}
              autoFocus
              value={password}
              onChange={(e) => {
                setPassword(e.target.value);
                if (lockedFolder.error) clearLockedFolderError();
              }}
              placeholder="Enter password..."
              aria-label="Locked Folder Password"
              className="w-full h-9 pl-8 pr-9 rounded-[10px] bg-white/80 dark:bg-black/35 border border-[var(--os-separator)] focus:border-[var(--accent-primary)] text-[13px] outline-none"
            />
            <button
              type="button"
              onClick={() => setShowPassword((v) => !v)}
              aria-label={showPassword ? "Hide password" : "Show password"}
              className="absolute right-2 top-1/2 -translate-y-1/2 p-1 rounded opacity-60 hover:opacity-100"
            >
              {showPassword ? <EyeOff className="w-3.5 h-3.5" /> : <Eye className="w-3.5 h-3.5" />}
            </button>
          </div>

          {lockedFolder.error && (
            <div
              role="alert"
              className="text-[11.5px] text-rose-600 dark:text-rose-400 bg-rose-500/10 border border-rose-500/20 rounded-[8px] px-2.5 py-1.5 text-center"
            >
              {lockedFolder.error}
            </div>
          )}

          <button
            type="submit"
            disabled={lockedFolder.unlocking || !password}
            className="w-full h-9 rounded-[10px] bg-[var(--accent-primary)] text-white text-[12.5px] font-semibold flex items-center justify-center gap-1.5 hover:opacity-95 disabled:opacity-50 transition-opacity cursor-pointer"
          >
            {lockedFolder.unlocking ? (
              <>
                <Loader2 className="w-3.5 h-3.5 animate-spin" />
                <span>Unlocking...</span>
              </>
            ) : (
              <>
                <Unlock className="w-3.5 h-3.5" />
                <span>Unlock Folder</span>
              </>
            )}
          </button>
        </form>
      </div>
    </div>
  );
}

function ColumnPreviewInspector({ node, onOpenItem, onQuickLook, onGetInfo }) {
  const nodes = useFinderStore((s) => s.nodes);
  const customTags = useFinderStore((s) => s.customTags);
  const lockedUnlocked = useFinderStore((s) => s.lockedFolder.unlocked);
  const resolvedUrl = useResolvedNodeUrl(node);

  if (!node) {
    return (
      <div className="w-64 shrink-0 p-4 flex items-center justify-center text-[12px] opacity-50 text-center">
        Select an item to preview
      </div>
    );
  }

  if ((node.isLocked || node.id === SYSTEM_IDS.LOCKED) && !lockedUnlocked) {
    return (
      <div className="w-64 shrink-0 p-4 flex flex-col items-center justify-center text-center gap-3 border-l border-[var(--os-separator)] bg-black/[0.015] dark:bg-white/[0.015]">
        <div className="w-12 h-12 rounded-[14px] bg-amber-500/15 border border-amber-500/30 flex items-center justify-center text-amber-500">
          <Lock className="w-6 h-6" />
        </div>
        <div>
          <div className="text-[13px] font-bold">{node.name}</div>
          <div className="text-[11px] opacity-65 mt-0.5">Password protected</div>
        </div>
        <button
          type="button"
          onClick={() => onOpenItem(node)}
          className="px-3.5 py-1.5 rounded-[8px] bg-[var(--accent-primary)] text-white text-[12px] font-medium flex items-center gap-1.5"
        >
          <Unlock className="w-3.5 h-3.5" />
          <span>Unlock Folder</span>
        </button>
      </div>
    );
  }

  return (
    <div className="w-64 shrink-0 p-4 flex flex-col gap-3 overflow-y-auto os-scroll border-l border-[var(--os-separator)] bg-black/[0.015] dark:bg-white/[0.015]">
      <div className="flex flex-col items-center text-center pt-2">
        {node.fileType === "img" && resolvedUrl ? (
          <img
            src={resolvedUrl}
            alt={node.name}
            className="w-40 h-28 object-cover rounded-[10px] border border-[var(--os-separator)] shadow-sm"
          />
        ) : (
          <FinderItemThumbnail node={node} sizePx={72} />
        )}
        <div className="mt-2.5 text-[13px] font-semibold break-words w-full">{node.name}</div>
        <div className="text-[11px] opacity-60">
          {node.kind} · {node.type === "folder" ? `${getChildren(nodes, node.id).length} items` : formatFileSize(node.size)}
        </div>
        {node.isReadOnly && (
          <span className="mt-1 inline-flex items-center gap-1 px-2 py-0.5 rounded-full bg-black/6 dark:bg-white/10 text-[10px] opacity-70">
            <Lock className="w-2.5 h-2.5" />
            Portfolio Read-Only
          </span>
        )}
      </div>

      {node.fileType === "audio" && resolvedUrl && (
        <audio controls src={resolvedUrl} className="w-full h-8" />
      )}

      {(node.fileType === "txt" || node.fileType === "md" || node.fileType === "json") && node.content && (
        <div className="p-2 rounded-[8px] bg-black/[0.04] dark:bg-white/[0.05] text-[11px] font-mono max-h-28 overflow-hidden opacity-80">
          {node.content.slice(0, 260)}
        </div>
      )}

      <div className="space-y-1.5 text-[11px] border-t border-[var(--os-separator)] pt-2.5">
        <div className="flex justify-between gap-2">
          <span className="opacity-55">Created</span>
          <span className="truncate">{formatFinderDate(node.createdAt)}</span>
        </div>
        <div className="flex justify-between gap-2">
          <span className="opacity-55">Modified</span>
          <span className="truncate">{formatFinderDate(node.modifiedAt)}</span>
        </div>
        <div className="flex justify-between gap-2">
          <span className="opacity-55">Where</span>
          <span className="truncate">{getVirtualPath(nodes, node.parentId)}</span>
        </div>
        {node.tags?.length > 0 && (
          <div className="flex items-center justify-between gap-2">
            <span className="opacity-55">Tags</span>
            <TagDots tags={node.tags} customTags={customTags} size="md" />
          </div>
        )}
      </div>

      <div className="flex flex-wrap gap-1.5 pt-1">
        <button
          type="button"
          onClick={() => onQuickLook(node.id)}
          className="flex-1 px-2.5 py-1.5 rounded-[8px] bg-black/7 dark:bg-white/10 hover:bg-black/12 text-[11.5px] font-medium flex items-center justify-center gap-1"
        >
          <Eye className="w-3.5 h-3.5" />
          <span>Quick Look</span>
        </button>
        <button
          type="button"
          onClick={() => onOpenItem(node)}
          className="flex-1 px-2.5 py-1.5 rounded-[8px] bg-[var(--accent-primary)] text-white text-[11.5px] font-medium flex items-center justify-center gap-1"
        >
          <ExternalLink className="w-3.5 h-3.5" />
          <span>Open</span>
        </button>
        <button
          type="button"
          onClick={() => onGetInfo(node.id)}
          className="w-full px-2.5 py-1.5 rounded-[8px] bg-black/5 dark:bg-white/8 hover:bg-black/10 text-[11.5px] font-medium flex items-center justify-center gap-1"
        >
          <Info className="w-3.5 h-3.5" />
          <span>Get Info</span>
        </button>
      </div>
    </div>
  );
}

function GalleryStagePreview({ item, onOpenItem, onQuickLook }) {
  const url = useResolvedNodeUrl(item);
  if (!item) return null;

  return (
    <div className="flex-1 min-h-0 flex flex-col items-center justify-center p-4 overflow-hidden">
      {item.fileType === "img" && url ? (
        <img
          src={url}
          alt={item.name}
          onDoubleClick={() => onOpenItem(item)}
          className="max-h-full max-w-full object-contain rounded-[12px] shadow-md cursor-pointer"
        />
      ) : item.fileType === "video" && url ? (
        <video
          controls
          src={url}
          className="max-h-full max-w-full rounded-[12px] shadow-md bg-black"
        />
      ) : item.fileType === "audio" && url ? (
        <div className="p-6 rounded-[16px] border border-[var(--os-separator)] bg-black/[0.03] dark:bg-white/[0.04] flex flex-col items-center gap-3 w-full max-w-sm">
          <FinderItemThumbnail node={item} sizePx={72} />
          <div className="text-[13px] font-semibold">{item.name}</div>
          <audio controls src={url} className="w-full" />
        </div>
      ) : (item.fileType === "md" || item.fileType === "txt" || item.fileType === "json") && item.content ? (
        <div
          onDoubleClick={() => onOpenItem(item)}
          className="w-full max-w-xl max-h-full overflow-y-auto os-scroll p-5 rounded-[14px] border border-[var(--os-separator)] bg-white/80 dark:bg-[#1b1e29]/80 shadow-sm cursor-pointer"
        >
          {item.fileType === "md" ? (
            <SafeMarkdownView content={item.content.slice(0, 1800)} />
          ) : (
            <pre className="whitespace-pre-wrap font-mono text-[12px] leading-relaxed">
              {item.content.slice(0, 1800)}
            </pre>
          )}
        </div>
      ) : (
        <div
          onDoubleClick={() => onOpenItem(item)}
          className="flex flex-col items-center gap-3 cursor-pointer"
        >
          <FinderItemThumbnail node={item} sizePx={96} />
          <button
            type="button"
            onClick={() => onQuickLook(item.id)}
            className="px-3 py-1 rounded-[8px] bg-black/7 dark:bg-white/10 text-[12px] font-medium hover:bg-black/12"
          >
            Quick Look Preview
          </button>
        </div>
      )}
    </div>
  );
}

export default function FinderViews({
  windowId,
  tab,
  items,
  isSearchActive,
  onOpenItem,
  onOpenContextMenu,
  onExternalFileDrop,
}) {
  const nodes = useFinderStore((s) => s.nodes);
  const customTags = useFinderStore((s) => s.customTags);
  const preferences = useFinderStore((s) => s.preferences);
  const renaming = useFinderStore((s) => s.renaming);
  const dragState = useFinderStore((s) => s.dragState);

  const selectItem = useFinderStore((s) => s.selectItem);
  const clearSelection = useFinderStore((s) => s.clearSelection);
  const commitRename = useFinderStore((s) => s.commitRename);
  const cancelRename = useFinderStore((s) => s.cancelRename);
  const setPreference = useFinderStore((s) => s.setPreference);
  const setActiveFilter = useFinderStore((s) => s.setActiveFilter);
  const setColumnSelectionPath = useFinderStore((s) => s.setColumnSelectionPath);
  const setDragState = useFinderStore((s) => s.setDragState);
  const moveItems = useFinderStore((s) => s.moveItems);
  const openQuickLook = useFinderStore((s) => s.openQuickLook);
  const openGetInfo = useFinderStore((s) => s.openGetInfo);
  const restoreItems = useFinderStore((s) => s.restoreItems);
  const restoreAllTrash = useFinderStore((s) => s.restoreAllTrash);
  const requestEmptyTrash = useFinderStore((s) => s.requestEmptyTrash);
  const lockedFolder = useFinderStore((s) => s.lockedFolder);
  const lockLockedFolder = useFinderStore((s) => s.lockLockedFolder);
  const adminSession = useFinderStore((s) => s.adminSession);
  const recentDropFolderId = useFinderStore((s) => s.recentDropFolderId);
  const uploadJobs = useFinderStore((s) => s.uploadJobs);
  const retryUploadJob = useFinderStore((s) => s.retryUploadJob);
  const dismissUploadJob = useFinderStore((s) => s.dismissUploadJob);
  const clearCompletedUploads = useFinderStore((s) => s.clearCompletedUploads);

  const [dropTargetFolderId, setDropTargetFolderId] = useState(null);
  const [externalDropActive, setExternalDropActive] = useState(false);
  const [colWidths, setColWidths] = useState({ name: 260, modified: 165, created: 165, size: 80, kind: 130 });

  const locationId = tab?.locationId;
  const currentFolderNode = nodes[locationId];
  const currentFolderMode = getFolderOperationMode(nodes, locationId, {
    isAdminAuthenticated: adminSession.authenticated,
    unlockedFolderIds: adminSession.unlockedVfsIds,
  });
  const isCurrentFolderAdminUnlocked = currentFolderMode === "admin-unlocked";
  const selectedIds = tab?.selectedIds || [];
  const selectedSet = new Set(selectedIds);
  const orderedIds = items.map((n) => n.id);
  const isSpecialSimulated = [
    VIRTUAL_LOCATIONS.AIRDROP,
    VIRTUAL_LOCATIONS.NETWORK,
    VIRTUAL_LOCATIONS.DEVICES,
  ].includes(locationId);

  if (!isSearchActive && isSpecialSimulated) {
    return <SimulatedSpecialView locationId={locationId} windowId={windowId} />;
  }

  if (!isSearchActive && locationId === SYSTEM_IDS.LOCKED && !lockedFolder.unlocked) {
    return <LockedFolderGate />;
  }

  const handleItemClick = (e, item) => {
    e.stopPropagation();
    if (isRenamingHere(item.id)) return;
    const multi = e.metaKey || e.ctrlKey;
    const range = e.shiftKey;
    if (!multi && !range && item.type === "folder") {
      onOpenItem(item);
      return;
    }
    selectItem(windowId, item.id, { multi, range, orderedIds });
  };

  const handleItemDoubleClick = (e, item) => {
    e.stopPropagation();
    if (isRenamingHere(item.id)) return;
    if (item.type === "folder") return;
    onOpenItem(item);
  };

  const handleItemDragStart = (e, item) => {
    const idsToDrag = selectedSet.has(item.id) ? selectedIds : [item.id];
    setDragState({ sourceWindowId: windowId, nodeIds: idsToDrag });
    e.dataTransfer.effectAllowed = "move";
    e.dataTransfer.setData("text/plain", item.name);
  };

  const handleFolderDragOver = (e, targetFolderId) => {
    const isExternal = Boolean(e.dataTransfer?.types?.includes("Files"));
    const dropCheck = canAcceptDropTarget(nodes, targetFolderId, {
      dragNodeIds: dragState?.nodeIds,
      isExternalFiles: isExternal,
      isAdminAuthenticated: adminSession.authenticated,
      unlockedFolderIds: adminSession.unlockedVfsIds,
    });
    if (dropCheck.allowed) {
      e.preventDefault();
      e.stopPropagation();
      e.dataTransfer.dropEffect = dropCheck.kind === "upload" ? "copy" : "move";
      setExternalDropActive(false);
      if (dropTargetFolderId !== targetFolderId) {
        setDropTargetFolderId(targetFolderId);
      }
    }
  };

  const handleFolderDrop = async (e, targetFolderId) => {
    e.preventDefault();
    e.stopPropagation();
    setDropTargetFolderId(null);
    setExternalDropActive(false);

    if (e.dataTransfer?.files?.length > 0) {
      await onExternalFileDrop?.(e.dataTransfer.files, targetFolderId);
      return;
    }

    if (dragState?.nodeIds?.length) {
      await moveItems(windowId, dragState.nodeIds, targetFolderId);
      setDragState(null);
    }
  };

  const handleCanvasDrop = async (e) => {
    e.preventDefault();
    setExternalDropActive(false);
    setDropTargetFolderId(null);

    if (e.dataTransfer?.files?.length > 0) {
      await onExternalFileDrop?.(e.dataTransfer.files, locationId);
    }
  };

  const startResizeColumn = (colKey, e) => {
    e.preventDefault();
    e.stopPropagation();
    const startX = e.clientX;
    const startW = colWidths[colKey] || 140;
    const onMove = (ev) => {
      const nextW = Math.max(70, Math.min(480, startW + (ev.clientX - startX)));
      setColWidths((prev) => ({ ...prev, [colKey]: nextW }));
    };
    const onUp = () => {
      window.removeEventListener("pointermove", onMove);
      window.removeEventListener("pointerup", onUp);
    };
    window.addEventListener("pointermove", onMove);
    window.addEventListener("pointerup", onUp);
  };

  const grouped = groupNodes(items, preferences.groupBy, customTags);
  const isRenamingHere = (id) => renaming?.windowId === windowId && renaming?.nodeId === id;

  // Column View helper: build column chain rooted at current folder (or Home if inside Home subtree)
  const renderColumnView = () => {
    const baseChain = currentFolderNode ? getNodeAncestors(nodes, currentFolderNode.id) : [];
    const rootIdx = baseChain.findIndex((n) => n.id === SYSTEM_IDS.HOME);
    const startFolder = rootIdx !== -1 && baseChain.length > rootIdx + 1 ? baseChain[rootIdx + 1] : currentFolderNode;

    // Build Miller columns & preview inspector
    const columns = [];
    let activeInspectorNode = null;
    const rootChildren = sortNodes(
      getChildren(nodes, startFolder?.id || SYSTEM_IDS.PROJECTS, {
        includeHidden: preferences.showHiddenFiles,
      }),
      preferences.sortBy,
      preferences.sortDir
    );
    columns.push({
      parentId: startFolder?.id || SYSTEM_IDS.PROJECTS,
      items: rootChildren,
      selectedChildId: tab?.columnSelectionPath?.[0] || selectedIds[0] || null,
    });

    for (let i = 0; i < (tab?.columnSelectionPath || []).length; i += 1) {
      const selId = tab.columnSelectionPath[i];
      const selNode = nodes[selId];
      if (!selNode) break;
      if (selNode.type === "folder") {
        if ((selNode.isLocked || selNode.id === SYSTEM_IDS.LOCKED) && !lockedFolder.unlocked) {
          columns.push({
            parentId: selNode.id,
            isLockedGate: true,
            items: [],
            selectedChildId: null,
          });
          break;
        }
        const ch = sortNodes(
          getChildren(nodes, selNode.id, { includeHidden: preferences.showHiddenFiles }),
          preferences.sortBy,
          preferences.sortDir
        );
        columns.push({
          parentId: selNode.id,
          items: ch,
          selectedChildId: tab.columnSelectionPath[i + 1] || null,
        });
      } else {
        activeInspectorNode = selNode;
        break;
      }
    }

    if (!activeInspectorNode && selectedIds.length === 1 && nodes[selectedIds[0]]?.type === "file") {
      activeInspectorNode = nodes[selectedIds[0]];
    } else if (!activeInspectorNode && tab?.columnSelectionPath?.length) {
      const lastId = tab.columnSelectionPath[tab.columnSelectionPath.length - 1];
      activeInspectorNode = nodes[lastId] || null;
    }

    return (
      <div className="flex-1 min-h-0 flex overflow-x-auto os-scroll divide-x divide-[var(--os-separator)]">
        {columns.map((col, colIndex) => (
          <div
            key={`${col.parentId}-${colIndex}`}
            className={`${col.isLockedGate ? "w-80 flex flex-col" : "w-56 p-1.5 space-y-0.5"} shrink-0 h-full overflow-y-auto os-scroll`}
          >
            {col.isLockedGate ? (
              <LockedFolderGate compact />
            ) : col.items.length === 0 ? (
              <div className="p-4 text-[11.5px] opacity-45 text-center">Empty folder</div>
            ) : (
              col.items.map((item) => {
                const isSel = col.selectedChildId === item.id || selectedSet.has(item.id);
                return (
                  <button
                    key={item.id}
                    type="button"
                    draggable
                    onDragStart={(e) => handleItemDragStart(e, item)}
                    onDragOver={(e) => {
                      if (item.type === "folder") handleFolderDragOver(e, item.id);
                    }}
                    onDragLeave={() => {
                      if (dropTargetFolderId === item.id) setDropTargetFolderId(null);
                    }}
                    onDrop={(e) => {
                      if (item.type === "folder") handleFolderDrop(e, item.id);
                    }}
                    onClick={(e) => {
                      e.stopPropagation();
                      const nextPath = [...(tab?.columnSelectionPath || []).slice(0, colIndex), item.id];
                      setColumnSelectionPath(windowId, nextPath);
                      selectItem(windowId, item.id);
                    }}
                    onDoubleClick={() => onOpenItem(item)}
                    onContextMenu={(e) => onOpenContextMenu(e, { kind: "item", item })}
                    className={`w-full flex items-center justify-between gap-2 px-2 py-1.5 rounded-[7px] text-[12px] text-left transition-all ${
                      dropTargetFolderId === item.id || recentDropFolderId === item.id
                        ? "bg-[var(--accent-primary)]/25 ring-1 ring-[var(--accent-primary)] scale-[1.01]"
                        : isSel
                        ? "bg-[var(--accent-primary)] text-white font-medium"
                        : "hover:bg-black/6 dark:hover:bg-white/10"
                    }`}
                  >
                    <span className="flex items-center gap-2 min-w-0">
                      <SmallKindIcon node={item} className="w-4 h-4 shrink-0" />
                      <span className="truncate">{formatDisplayName(item)}</span>
                    </span>
                    <span className="flex items-center gap-1 shrink-0">
                      <TagDots tags={item.tags} customTags={customTags} />
                      {item.type === "folder" && <ChevronRight className="w-3.5 h-3.5 opacity-70" />}
                    </span>
                  </button>
                );
              })
            )}
          </div>
        ))}
        <ColumnPreviewInspector
          node={activeInspectorNode || currentFolderNode}
          onOpenItem={onOpenItem}
          onQuickLook={(id) => openQuickLook(windowId, id, orderedIds)}
          onGetInfo={openGetInfo}
        />
      </div>
    );
  };

  // Gallery View helper
  const renderGalleryView = () => {
    const activeItem =
      (selectedIds[0] && items.find((i) => i.id === selectedIds[0])) || items[0] || null;
    const activeIdx = activeItem ? items.findIndex((i) => i.id === activeItem.id) : -1;

    if (items.length === 0) {
      return (
        <div className="flex-1 flex flex-col items-center justify-center p-8 text-center opacity-55">
          <FolderOpen className="w-10 h-10 mb-2" />
          <div className="text-[13px] font-medium">No items to preview</div>
        </div>
      );
    }

    return (
      <div className="flex-1 min-h-0 flex flex-col">
        <div className="flex-1 min-h-0 flex items-center relative">
          <button
            type="button"
            disabled={items.length <= 1}
            onClick={() => {
              const prevIdx = (activeIdx - 1 + items.length) % items.length;
              selectItem(windowId, items[prevIdx].id);
            }}
            aria-label="Previous item"
            className="ml-2 p-2 rounded-full bg-black/6 dark:bg-white/10 hover:bg-black/12 disabled:opacity-30 shrink-0"
          >
            <ChevronLeft className="w-4 h-4" />
          </button>

          <GalleryStagePreview
            item={activeItem}
            onOpenItem={onOpenItem}
            onQuickLook={(id) => openQuickLook(windowId, id, orderedIds)}
          />

          <button
            type="button"
            disabled={items.length <= 1}
            onClick={() => {
              const nextIdx = (activeIdx + 1) % items.length;
              selectItem(windowId, items[nextIdx].id);
            }}
            aria-label="Next item"
            className="mr-2 p-2 rounded-full bg-black/6 dark:bg-white/10 hover:bg-black/12 disabled:opacity-30 shrink-0"
          >
            <ChevronRight className="w-4 h-4" />
          </button>
        </div>

        {activeItem && (
          <div className="px-4 py-1.5 border-t border-[var(--os-separator)] flex items-center justify-between text-[11.5px] bg-black/[0.015] dark:bg-white/[0.015]">
            <div className="flex items-center gap-2 min-w-0">
              <span className="font-semibold truncate">{formatDisplayName(activeItem)}</span>
              <span className="opacity-55 shrink-0">· {activeItem.kind}</span>
              <TagDots tags={activeItem.tags} customTags={customTags} />
            </div>
            <div className="flex items-center gap-2 shrink-0">
              <button
                type="button"
                onClick={() => openQuickLook(windowId, activeItem.id, orderedIds)}
                className="px-2 py-0.5 rounded bg-black/6 dark:bg-white/10 hover:bg-black/12 text-[11px]"
              >
                Quick Look
              </button>
              <button
                type="button"
                onClick={() => onOpenItem(activeItem)}
                className="px-2 py-0.5 rounded bg-[var(--accent-primary)] text-white text-[11px]"
              >
                Open
              </button>
            </div>
          </div>
        )}

        {/* Thumbnail Strip */}
        <div className="h-24 px-3 py-2 border-t border-[var(--os-separator)] flex items-center gap-2 overflow-x-auto os-scroll shrink-0 bg-black/[0.02] dark:bg-white/[0.02]">
          {items.map((item) => {
            const selected = item.id === activeItem?.id;
            return (
              <button
                key={item.id}
                type="button"
                onClick={(e) => handleItemClick(e, item)}
                onDoubleClick={(e) => handleItemDoubleClick(e, item)}
                onContextMenu={(e) => onOpenContextMenu(e, { kind: "item", item })}
                className={`flex flex-col items-center justify-center w-20 h-20 p-1.5 rounded-[10px] shrink-0 transition-all ${
                  selected
                    ? "bg-[var(--accent-primary)]/18 ring-2 ring-[var(--accent-primary)]"
                    : "hover:bg-black/6 dark:hover:bg-white/10"
                }`}
              >
                <FinderItemThumbnail node={item} sizePx={44} />
                <span className="text-[10.5px] truncate w-full text-center mt-1">
                  {formatDisplayName(item)}
                </span>
              </button>
            );
          })}
        </div>
      </div>
    );
  };

  const renderSortIndicator = (fieldId) => {
    if (preferences.sortBy !== fieldId) return null;
    return preferences.sortDir === "asc" ? (
      <ArrowUp className="w-3 h-3 inline ml-1" />
    ) : (
      <ArrowDown className="w-3 h-3 inline ml-1" />
    );
  };

  const toggleSortColumn = (fieldId) => {
    if (preferences.sortBy === fieldId) {
      setPreference("sortDir", preferences.sortDir === "asc" ? "desc" : "asc");
    } else {
      setPreference("sortBy", fieldId);
      setPreference("sortDir", "asc");
    }
  };

  return (
    <div
      onClick={() => clearSelection(windowId)}
      onContextMenu={(e) => onOpenContextMenu(e, { kind: "empty", folderId: locationId })}
      onDragOver={(e) => {
        if (e.dataTransfer?.types?.includes("Files") && currentFolderMode !== "system-locked") {
          e.preventDefault();
          e.dataTransfer.dropEffect = "copy";
          setExternalDropActive(true);
        }
      }}
      onDragLeave={(e) => {
        if (!e.currentTarget.contains(e.relatedTarget)) {
          setExternalDropActive(false);
        }
      }}
      onDrop={handleCanvasDrop}
      className="relative flex-1 min-h-0 flex flex-col overflow-hidden"
    >
      {/* External Upload Drag Overlay */}
      {externalDropActive && (
        <div className="pointer-events-none absolute inset-2 z-30 rounded-[14px] border-2 border-dashed border-[var(--accent-primary)] bg-[var(--accent-primary)]/10 backdrop-blur-xs flex flex-col items-center justify-center gap-2">
          <Upload className="w-8 h-8 text-[var(--accent-primary)]" />
          <div className="text-[13px] font-semibold">
            {isCurrentFolderAdminUnlocked
              ? `Drop to upload persistently into ${currentFolderNode?.name || "Finder"} (Admin)`
              : `Drop files into ${currentFolderNode?.name || "Finder"}`}
          </div>
          <div className="text-[11px] opacity-70">
            Supports PDF, Images, Video, Audio, TXT, Markdown, and JSON
          </div>
        </div>
      )}

      {/* Locked Folder Unlocked Banner */}
      {!isSearchActive && locationId === SYSTEM_IDS.LOCKED && lockedFolder.unlocked && (
        <div className="px-4 py-2 border-b border-[var(--os-separator)] bg-emerald-500/[0.06] flex flex-wrap items-center justify-between gap-2 shrink-0">
          <div className="flex items-center gap-2 text-[12px]">
            <Unlock className="w-4 h-4 text-emerald-500" />
            <span className="font-semibold">Locked Folder</span>
            <span className="opacity-65 hidden sm:inline">
              {isCurrentFolderAdminUnlocked
                ? "· Admin Mode · Drag & drop uploads save permanently to production"
                : "· Unlocked for this session · Drop files to try locally"}
            </span>
          </div>
          <button
            type="button"
            onClick={(e) => {
              e.stopPropagation();
              lockLockedFolder();
            }}
            className="px-2.5 py-1 rounded-[7px] bg-amber-500/15 text-amber-700 dark:text-amber-300 hover:bg-amber-500 hover:text-white text-[11.5px] font-medium flex items-center gap-1 transition-colors cursor-pointer"
          >
            <Lock className="w-3 h-3" />
            <span>Lock Folder</span>
          </button>
        </div>
      )}

      {/* Trash Action Banner */}
      {!isSearchActive && locationId === SYSTEM_IDS.TRASH && (
        <div className="px-4 py-2 border-b border-[var(--os-separator)] bg-black/[0.02] dark:bg-white/[0.02] flex flex-wrap items-center justify-between gap-2 shrink-0">
          <div className="flex items-center gap-2 text-[12px]">
            <Trash2 className="w-4 h-4 text-rose-500" />
            <span className="font-semibold">Trash</span>
            <span className="opacity-60 hidden sm:inline">
              · Visitor deleted items can be restored or permanently erased
            </span>
          </div>
          <div className="flex items-center gap-1.5">
            {selectedIds.length > 0 && (
              <button
                type="button"
                onClick={(e) => {
                  e.stopPropagation();
                  restoreItems(windowId, selectedIds);
                }}
                className="px-2.5 py-1 rounded-[7px] bg-[var(--accent-primary)] text-white text-[11.5px] font-medium flex items-center gap-1"
              >
                <RotateCcw className="w-3 h-3" />
                <span>Restore</span>
              </button>
            )}
            <button
              type="button"
              onClick={(e) => {
                e.stopPropagation();
                restoreAllTrash(windowId);
              }}
              className="px-2.5 py-1 rounded-[7px] bg-black/7 dark:bg-white/10 hover:bg-black/12 text-[11.5px] font-medium"
            >
              Restore All
            </button>
            <button
              type="button"
              onClick={(e) => {
                e.stopPropagation();
                requestEmptyTrash();
              }}
              className="px-2.5 py-1 rounded-[7px] bg-rose-500/15 text-rose-600 dark:text-rose-400 hover:bg-rose-500 hover:text-white text-[11.5px] font-medium transition-colors"
            >
              Empty Trash
            </button>
          </div>
        </div>
      )}

      {/* Portfolio Project Summary Banner (preserved from original portfolio design) */}
      {!isSearchActive && currentFolderNode?.summary && (
        <div className="mx-4 mt-3 p-3 rounded-[11px] bg-[var(--accent-primary)]/8 border border-[var(--accent-primary)]/20 shrink-0">
          <div className="flex items-center justify-between gap-2">
            <div className="text-[13px] font-bold">{currentFolderNode.name}</div>
            <span className="text-[10.5px] px-2 py-0.5 rounded-full bg-black/6 dark:bg-white/10 opacity-70 inline-flex items-center gap-1">
              <Lock className="w-2.5 h-2.5" />
              Portfolio Project
            </span>
          </div>
          <p className="text-[12px] opacity-80 mt-0.5">{currentFolderNode.summary}</p>
          {Array.isArray(currentFolderNode.techStack) && currentFolderNode.techStack.length > 0 && (
            <div className="flex flex-wrap gap-1 mt-2">
              {currentFolderNode.techStack.map((t) => (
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

      {/* Quick Filter Pills (shown during search or when a non-all filter is active) */}
      {(isSearchActive || (tab?.activeFilter && tab.activeFilter !== "all")) && (
        <div className="px-4 py-1.5 border-b border-[var(--os-separator)] flex items-center gap-1.5 overflow-x-auto os-scroll shrink-0 bg-black/[0.015] dark:bg-white/[0.015]">
          <span className="text-[11px] font-semibold opacity-55 mr-1 shrink-0">
            {isSearchActive ? `Search (${items.length}):` : "Filter:"}
          </span>
          {[
            { id: "all", label: "All" },
            { id: "folders", label: "Folders" },
            { id: "documents", label: "Docs" },
            { id: "images", label: "Images" },
            { id: "audio", label: "Audio" },
            { id: "pdf", label: "PDFs" },
            { id: "tagged", label: "Tagged" },
          ].map((flt) => (
            <button
              key={flt.id}
              type="button"
              onClick={(e) => {
                e.stopPropagation();
                setActiveFilter(windowId, flt.id);
              }}
              className={`px-2 py-0.5 rounded-full text-[11px] font-medium shrink-0 transition-colors ${
                (tab?.activeFilter || "all") === flt.id
                  ? "bg-[var(--accent-primary)] text-white"
                  : "bg-black/6 dark:bg-white/10 hover:bg-black/12"
              }`}
            >
              {flt.label}
            </button>
          ))}
        </div>
      )}

      {/* Active View Mode */}
      {preferences.viewMode === "columns" && !isSearchActive ? (
        renderColumnView()
      ) : preferences.viewMode === "gallery" ? (
        renderGalleryView()
      ) : items.length === 0 ? (
        <div className="flex-1 flex flex-col items-center justify-center p-8 text-center opacity-60">
          <FolderOpen className="w-11 h-11 mb-2.5 opacity-60" />
          <div className="text-[13.5px] font-semibold">
            {isSearchActive ? "No matching files found" : "This folder is empty"}
          </div>
          <p className="text-[12px] opacity-75 mt-1 max-w-xs">
            {isSearchActive
              ? "Try a different keyword, clear filters, or switch search scope to This Mac."
              : currentFolderMode !== "system-locked"
              ? "Right-click to create a folder or document, or drag files here."
              : "No items in this location."}
          </p>
        </div>
      ) : preferences.viewMode === "list" || isSearchActive ? (
        <div className="flex-1 overflow-auto os-scroll">
          <table className="w-full text-left border-collapse text-[12px] select-none min-w-[600px]">
            <thead className="sticky top-0 z-10 bg-[var(--surface-secondary)] backdrop-blur-md border-b border-[var(--os-separator)] text-[11px] font-semibold opacity-75">
              <tr>
                <th style={{ width: colWidths.name }} className="relative px-3 py-1.5 font-semibold">
                  <button type="button" onClick={() => toggleSortColumn("name")} className="hover:opacity-100">
                    Name {renderSortIndicator("name")}
                  </button>
                  <span
                    onPointerDown={(e) => startResizeColumn("name", e)}
                    className="absolute right-0 top-1 bottom-1 w-1.5 cursor-col-resize hover:bg-[var(--accent-primary)]/40"
                  />
                </th>
                {isSearchActive && <th className="px-3 py-1.5 font-semibold">Location</th>}
                <th style={{ width: colWidths.modified }} className="relative px-3 py-1.5 font-semibold">
                  <button type="button" onClick={() => toggleSortColumn("modifiedAt")} className="hover:opacity-100">
                    Date Modified {renderSortIndicator("modifiedAt")}
                  </button>
                  <span
                    onPointerDown={(e) => startResizeColumn("modified", e)}
                    className="absolute right-0 top-1 bottom-1 w-1.5 cursor-col-resize hover:bg-[var(--accent-primary)]/40"
                  />
                </th>
                <th style={{ width: colWidths.created }} className="relative px-3 py-1.5 font-semibold hidden md:table-cell">
                  <button type="button" onClick={() => toggleSortColumn("createdAt")} className="hover:opacity-100">
                    Date Created {renderSortIndicator("createdAt")}
                  </button>
                </th>
                <th style={{ width: colWidths.size }} className="px-3 py-1.5 font-semibold text-right">
                  <button type="button" onClick={() => toggleSortColumn("size")} className="hover:opacity-100">
                    Size {renderSortIndicator("size")}
                  </button>
                </th>
                <th style={{ width: colWidths.kind }} className="px-3 py-1.5 font-semibold">
                  <button type="button" onClick={() => toggleSortColumn("kind")} className="hover:opacity-100">
                    Kind {renderSortIndicator("kind")}
                  </button>
                </th>
              </tr>
            </thead>
            <tbody className="divide-y divide-[var(--os-separator)]">
              {grouped.map((grp) => (
                <>
                  {grp.label && (
                    <tr key={`grp-${grp.key}`} className="bg-black/[0.03] dark:bg-white/[0.04]">
                      <td colSpan={isSearchActive ? 6 : 5} className="px-3 py-1 text-[11px] font-bold uppercase tracking-wider opacity-60">
                        {grp.label} ({grp.items.length})
                      </td>
                    </tr>
                  )}
                  {grp.items.map((item) => {
                    const selected = selectedSet.has(item.id);
                    const isDrop = dropTargetFolderId === item.id || recentDropFolderId === item.id;
                    return (
                      <tr
                        key={item.id}
                        draggable
                        onDragStart={(e) => handleItemDragStart(e, item)}
                        onDragOver={(e) => {
                          if (item.type === "folder") handleFolderDragOver(e, item.id);
                        }}
                        onDragLeave={() => {
                          if (dropTargetFolderId === item.id) setDropTargetFolderId(null);
                        }}
                        onDrop={(e) => {
                          if (item.type === "folder") handleFolderDrop(e, item.id);
                        }}
                        onClick={(e) => handleItemClick(e, item)}
                        onDoubleClick={(e) => handleItemDoubleClick(e, item)}
                        onContextMenu={(e) => onOpenContextMenu(e, { kind: "item", item })}
                        className={`${item.type === "folder" ? "cursor-pointer" : "cursor-default"} transition-colors ${
                          isDrop
                            ? "bg-[var(--accent-primary)]/25"
                            : selected
                            ? "bg-[var(--accent-primary)] text-white"
                            : "hover:bg-black/[0.04] dark:hover:bg-white/[0.06]"
                        }`}
                      >
                        <td className="px-3 py-1.5">
                          <div className="flex items-center gap-2 min-w-0">
                            <SmallKindIcon node={item} className="w-4 h-4 shrink-0" />
                            {isRenamingHere(item.id) ? (
                              <InlineRenameInput
                                node={item}
                                onCommit={commitRename}
                                onCancel={cancelRename}
                                className="flex-1 min-w-0"
                              />
                            ) : (
                              <span className="font-medium truncate">{formatDisplayName(item)}</span>
                            )}
                            <TagDots tags={item.tags} customTags={customTags} />
                            {item.isReadOnly && (
                              <Lock className={`w-3 h-3 shrink-0 ${selected ? "opacity-80" : "opacity-40"}`} />
                            )}
                          </div>
                        </td>
                        {isSearchActive && (
                          <td className={`px-3 py-1.5 truncate max-w-[140px] ${selected ? "text-white/85" : "opacity-65"}`}>
                            {nodes[item.parentId]?.name || "/"}
                          </td>
                        )}
                        <td className={`px-3 py-1.5 whitespace-nowrap ${selected ? "text-white/85" : "opacity-65"}`}>
                          {formatFinderDate(item.modifiedAt)}
                        </td>
                        <td className={`px-3 py-1.5 whitespace-nowrap hidden md:table-cell ${selected ? "text-white/85" : "opacity-65"}`}>
                          {formatFinderDate(item.createdAt)}
                        </td>
                        <td className={`px-3 py-1.5 text-right whitespace-nowrap ${selected ? "text-white/85" : "opacity-65"}`}>
                          {item.type === "folder" ? "—" : formatFileSize(item.size)}
                        </td>
                        <td className={`px-3 py-1.5 truncate ${selected ? "text-white/85" : "opacity-65"}`}>
                          {item.kind}
                        </td>
                      </tr>
                    );
                  })}
                </>
              ))}
            </tbody>
          </table>
        </div>
      ) : (
        /* Icon View */
        <div className="flex-1 overflow-y-auto os-scroll p-4 space-y-4">
          {grouped.map((grp) => (
            <div key={grp.key} className="space-y-2">
              {grp.label && (
                <div className="text-[11px] font-bold uppercase tracking-wider opacity-55 border-b border-[var(--os-separator)] pb-1">
                  {grp.label} ({grp.items.length})
                </div>
              )}
              <div
                style={{
                  gridTemplateColumns: `repeat(auto-fill, minmax(${Math.max(88, preferences.iconSize + 36)}px, 1fr))`,
                }}
                className="grid gap-3"
              >
                {grp.items.map((item) => {
                  const selected = selectedSet.has(item.id);
                  const isDrop = dropTargetFolderId === item.id || recentDropFolderId === item.id;
                  return (
                    <div
                      key={item.id}
                      role="button"
                      tabIndex={0}
                      draggable
                      onDragStart={(e) => handleItemDragStart(e, item)}
                      onDragOver={(e) => {
                        if (item.type === "folder") handleFolderDragOver(e, item.id);
                      }}
                      onDragLeave={() => {
                        if (dropTargetFolderId === item.id) setDropTargetFolderId(null);
                      }}
                      onDrop={(e) => {
                        if (item.type === "folder") handleFolderDrop(e, item.id);
                      }}
                      onClick={(e) => handleItemClick(e, item)}
                      onDoubleClick={(e) => handleItemDoubleClick(e, item)}
                      onKeyDown={(e) => {
                        if (e.key === "Enter" && !isRenamingHere(item.id)) {
                          // Note: on macOS Finder Return renames visitor items, Cmd+O or Double-Click opens;
                          // handle Enter in global Finder key listener if desired, or let double-click/Cmd+O open.
                        }
                      }}
                      onContextMenu={(e) => onOpenContextMenu(e, { kind: "item", item })}
                      aria-selected={selected}
                      className={`group flex flex-col items-center text-center p-2.5 rounded-[12px] transition-all ${
                        item.type === "folder" ? "cursor-pointer" : "cursor-default"
                      } ${
                        isDrop
                          ? "bg-[var(--accent-primary)]/22 ring-2 ring-[var(--accent-primary)] scale-[1.03]"
                          : selected
                          ? "bg-[var(--accent-primary)]/16 ring-1 ring-[var(--accent-primary)]"
                          : "hover:bg-black/5 dark:hover:bg-white/8"
                      }`}
                    >
                      <div className="mb-1.5 group-hover:scale-[1.03] transition-transform">
                        <FinderItemThumbnail node={item} sizePx={preferences.iconSize} />
                      </div>

                      {isRenamingHere(item.id) ? (
                        <InlineRenameInput
                          node={item}
                          onCommit={commitRename}
                          onCancel={cancelRename}
                          className="w-full text-center"
                        />
                      ) : (
                        <div className="flex items-center justify-center gap-1 max-w-full">
                          <TagDots tags={item.tags} customTags={customTags} />
                          <span
                            className={`text-[12px] font-medium leading-snug line-clamp-2 px-1.5 py-0.5 rounded-[5px] break-words ${
                              selected ? "bg-[var(--accent-primary)] text-white" : ""
                            }`}
                          >
                            {formatDisplayName(item)}
                          </span>
                        </div>
                      )}

                      {item.techStack && item.techStack.length > 0 && (
                        <span className="text-[10px] opacity-55 mt-0.5 truncate max-w-full">
                          {item.techStack.slice(0, 2).join(" · ")}
                        </span>
                      )}
                    </div>
                  );
                })}
              </div>
            </div>
          ))}
        </div>
      )}

      {/* Non-intrusive Upload Progress & Retry Tray */}
      {uploadJobs.length > 0 && (
        <div
          onClick={(e) => e.stopPropagation()}
          className="absolute bottom-3 right-3 z-40 w-72 rounded-[14px] tahoe-glass-elevated border border-white/25 shadow-xl p-2.5 space-y-2 text-[11.5px]"
        >
          <div className="flex items-center justify-between px-1">
            <span className="font-semibold opacity-80">
              Uploads ({uploadJobs.filter((j) => j.status === "uploading").length} active)
            </span>
            <button
              type="button"
              onClick={clearCompletedUploads}
              className="text-[10.5px] opacity-65 hover:opacity-100"
            >
              Clear finished
            </button>
          </div>
          <div className="space-y-1.5 max-h-40 overflow-y-auto os-scroll">
            {uploadJobs.map((job) => (
              <div
                key={job.id}
                className="p-2 rounded-[9px] bg-black/[0.04] dark:bg-white/[0.06] space-y-1"
              >
                <div className="flex items-center justify-between gap-2">
                  <span className="font-medium truncate">{job.fileName}</span>
                  <div className="flex items-center gap-1 shrink-0">
                    {job.status === "error" && (
                      <button
                        type="button"
                        onClick={() => retryUploadJob(windowId, job.id)}
                        className="px-1.5 py-0.5 rounded bg-[var(--accent-primary)] text-white text-[10px] inline-flex items-center gap-0.5"
                      >
                        <RefreshCw className="w-2.5 h-2.5" />
                        Retry
                      </button>
                    )}
                    <button
                      type="button"
                      onClick={() => dismissUploadJob(job.id)}
                      aria-label="Dismiss upload"
                      className="p-0.5 rounded opacity-55 hover:opacity-100"
                    >
                      <X className="w-3 h-3" />
                    </button>
                  </div>
                </div>
                <div className="h-1.5 rounded-full bg-black/10 dark:bg-white/15 overflow-hidden">
                  <div
                    style={{ width: `${Math.max(4, job.progress)}%` }}
                    className={`h-full transition-all ${
                      job.status === "error"
                        ? "bg-rose-500"
                        : job.status === "done"
                        ? "bg-emerald-500"
                        : "bg-[var(--accent-primary)]"
                    }`}
                  />
                </div>
                {job.error && <div className="text-[10.5px] text-rose-500 truncate">{job.error}</div>}
              </div>
            ))}
          </div>
        </div>
      )}
    </div>
  );
}
