import { useMemo, useState } from "react";
import {
  AlertTriangle,
  Bookmark,
  BookOpen,
  Check,
  Download,
  ExternalLink,
  FolderPlus,
  History,
  Layers,
  Pencil,
  Plus,
  RotateCw,
  Search,
  Shield,
  Trash2,
  X,
} from "lucide-react";
import { START_PAGE_URL } from "../config/safariConfig.js";
import { formatBytes } from "../engine/DownloadManager.js";
import { filterHistory, groupHistoryByDay } from "../engine/HistoryManager.js";
import { useSafariStore } from "../store/safariStore.js";

const SECTIONS = [
  { id: "tab-groups", label: "Groups", icon: Layers },
  { id: "bookmarks", label: "Bookmarks", icon: Bookmark },
  { id: "reading-list", label: "Reading", icon: BookOpen },
  { id: "history", label: "History", icon: History },
  { id: "downloads", label: "Downloads", icon: Download },
];

export default function SafariSidebar({ mobile = false, onClose }) {
  const sidebarSection = useSafariStore((s) => s.sidebarSection);
  const setSidebarSection = useSafariStore((s) => s.setSidebarSection);
  const tabGroups = useSafariStore((s) => s.tabGroups);
  const activeGroupId = useSafariStore((s) => s.activeGroupId);
  const tabs = useSafariStore((s) => s.tabs);
  const activeTabId = useSafariStore((s) => s.activeTabId);

  const bookmarks = useSafariStore((s) => s.bookmarks);
  const bookmarkFolders = useSafariStore((s) => s.bookmarkFolders);
  const readingList = useSafariStore((s) => s.readingList);
  const history = useSafariStore((s) => s.history);
  const downloads = useSafariStore((s) => s.downloads);

  const navigate = useSafariStore((s) => s.navigate);
  const switchTabGroup = useSafariStore((s) => s.switchTabGroup);
  const createTabGroup = useSafariStore((s) => s.createTabGroup);
  const closePrivateSession = useSafariStore((s) => s.closePrivateSession);
  const addBookmark = useSafariStore((s) => s.addBookmark);
  const updateBookmark = useSafariStore((s) => s.updateBookmark);
  const deleteBookmark = useSafariStore((s) => s.deleteBookmark);
  const moveBookmark = useSafariStore((s) => s.moveBookmark);
  const addBookmarkFolder = useSafariStore((s) => s.addBookmarkFolder);
  const toggleReadingListItemRead = useSafariStore((s) => s.toggleReadingListItemRead);
  const removeReadingListItem = useSafariStore((s) => s.removeReadingListItem);
  const removeHistoryItem = useSafariStore((s) => s.removeHistoryItem);
  const clearHistory = useSafariStore((s) => s.clearHistory);
  const startDownload = useSafariStore((s) => s.startDownload);
  const removeDownload = useSafariStore((s) => s.removeDownload);
  const clearDownloads = useSafariStore((s) => s.clearDownloads);

  const [historyQuery, setHistoryQuery] = useState("");
  const [confirmClearHistory, setConfirmClearHistory] = useState(false);
  const [newGroupName, setNewGroupName] = useState("");
  const [newFolderName, setNewFolderName] = useState("");
  const [editingBmId, setEditingBmId] = useState(null);
  const [bmDraftTitle, setBmDraftTitle] = useState("");
  const [bmDraftUrl, setBmDraftUrl] = useState("");

  const activeTab = tabs.find((t) => t.id === activeTabId) || tabs[0];

  const groupedHistory = useMemo(() => {
    const filtered = filterHistory(history, historyQuery);
    return groupHistoryByDay(filtered);
  }, [history, historyQuery]);

  const handleOpenUrl = (url) => {
    navigate(url);
    if (mobile) onClose?.();
  };

  return (
    <aside
      aria-label="Safari Sidebar"
      className={`${
        mobile
          ? "w-full h-full flex flex-col"
          : "w-64 m-2 mr-0 rounded-[14px] border border-[var(--os-separator)] bg-[var(--surface-secondary)] backdrop-blur-xl flex flex-col shrink-0 overflow-hidden"
      }`}
    >
      {/* Section Tabs */}
      <div className="p-2 border-b border-[var(--os-separator)] flex items-center justify-between gap-1 shrink-0">
        <div className="flex-1 grid grid-cols-5 gap-0.5 p-0.5 rounded-[9px] bg-black/6 dark:bg-white/10">
          {SECTIONS.map((sec) => {
            const Icon = sec.icon;
            const active = sidebarSection === sec.id;
            return (
              <button
                key={sec.id}
                type="button"
                title={sec.label}
                aria-label={sec.label}
                onClick={() => setSidebarSection(sec.id)}
                className={`py-1.5 rounded-[7px] flex items-center justify-center transition-colors ${
                  active
                    ? "bg-white dark:bg-white/20 text-[#0a84ff] shadow-xs"
                    : "opacity-65 hover:opacity-100"
                }`}
              >
                <Icon className="w-3.5 h-3.5" />
              </button>
            );
          })}
        </div>
        {mobile && (
          <button
            type="button"
            onClick={onClose}
            aria-label="Close sidebar"
            className="p-1.5 rounded-[8px] hover:bg-black/8 dark:hover:bg-white/10"
          >
            <X className="w-4 h-4" />
          </button>
        )}
      </div>

      {/* Section Content */}
      <div className="flex-1 overflow-y-auto os-scroll p-2.5 space-y-3 text-[12px]">
        {/* TAB GROUPS */}
        {sidebarSection === "tab-groups" && (
          <div className="space-y-3">
            <div className="text-[10.5px] font-semibold uppercase tracking-wider opacity-50 px-1">
              Tab Groups
            </div>
            <div className="space-y-1">
              {tabGroups.map((grp) => {
                const count = tabs.filter((t) => t.groupId === grp.id).length;
                const active = activeGroupId === grp.id;
                return (
                  <button
                    key={grp.id}
                    type="button"
                    onClick={() => {
                      switchTabGroup(grp.id);
                      if (mobile) onClose?.();
                    }}
                    className={`w-full flex items-center justify-between px-2.5 py-2 rounded-[9px] text-left transition-colors ${
                      active
                        ? grp.isPrivate
                          ? "bg-purple-500/20 text-purple-600 dark:text-purple-300 font-semibold"
                          : "bg-[#0a84ff]/15 text-[#0a84ff] font-semibold"
                        : "hover:bg-black/6 dark:hover:bg-white/10"
                    }`}
                  >
                    <span className="flex items-center gap-2 min-w-0">
                      {grp.isPrivate ? (
                        <Shield className="w-3.5 h-3.5 shrink-0 text-purple-500" />
                      ) : (
                        <Layers className="w-3.5 h-3.5 shrink-0 opacity-70" />
                      )}
                      <span className="truncate">{grp.name}</span>
                    </span>
                    <span className="text-[10.5px] opacity-60 shrink-0">
                      {count > 0 ? count : grp.presetUrls?.length || 0}
                    </span>
                  </button>
                );
              })}
            </div>

            {activeGroupId === "private" && (
              <button
                type="button"
                onClick={closePrivateSession}
                className="w-full py-1.5 px-2.5 rounded-[8px] bg-purple-500/15 hover:bg-purple-500/25 text-purple-600 dark:text-purple-300 font-medium text-[11.5px]"
              >
                End Private Session & Clear Tabs
              </button>
            )}

            <form
              onSubmit={(e) => {
                e.preventDefault();
                if (!newGroupName.trim()) return;
                createTabGroup(newGroupName);
                setNewGroupName("");
              }}
              className="flex items-center gap-1 pt-2 border-t border-[var(--os-separator)]"
            >
              <input
                type="text"
                value={newGroupName}
                onChange={(e) => setNewGroupName(e.target.value)}
                placeholder="New Tab Group..."
                className="flex-1 min-w-0 px-2 py-1 rounded-[7px] bg-black/5 dark:bg-white/8 outline-none text-[11.5px]"
              />
              <button
                type="submit"
                aria-label="Create tab group"
                className="p-1.5 rounded-[7px] bg-[#0a84ff] text-white hover:opacity-90"
              >
                <Plus className="w-3.5 h-3.5" />
              </button>
            </form>
          </div>
        )}

        {/* BOOKMARKS */}
        {sidebarSection === "bookmarks" && (
          <div className="space-y-3">
            <div className="flex items-center justify-between px-1">
              <span className="text-[10.5px] font-semibold uppercase tracking-wider opacity-50">
                Bookmarks
              </span>
              {activeTab && activeTab.url !== START_PAGE_URL && (
                <button
                  type="button"
                  onClick={() =>
                    addBookmark({
                      title: activeTab.title,
                      url: activeTab.url,
                      favicon: activeTab.favicon,
                      folderId: "favorites",
                    })
                  }
                  className="text-[11px] font-medium text-[#0a84ff] hover:underline flex items-center gap-0.5"
                >
                  <Plus className="w-3 h-3" /> Add Current
                </button>
              )}
            </div>

            {bookmarkFolders.map((folder) => {
              const items = bookmarks.filter((b) => b.folderId === folder.id);
              return (
                <div key={folder.id} className="space-y-1">
                  <div className="text-[11px] font-semibold opacity-65 px-1">
                    {folder.name} ({items.length})
                  </div>
                  {items.length === 0 ? (
                    <div className="text-[11px] opacity-45 px-2 py-1">Empty folder</div>
                  ) : (
                    items.map((bm, idx) => (
                      <div
                        key={bm.id}
                        className="group rounded-[8px] hover:bg-black/5 dark:hover:bg-white/8 p-1.5"
                      >
                        {editingBmId === bm.id ? (
                          <div className="space-y-1">
                            <input
                              type="text"
                              value={bmDraftTitle}
                              onChange={(e) => setBmDraftTitle(e.target.value)}
                              className="w-full px-1.5 py-1 rounded bg-white/80 dark:bg-black/30 text-[11.5px] outline-none"
                            />
                            <input
                              type="text"
                              value={bmDraftUrl}
                              onChange={(e) => setBmDraftUrl(e.target.value)}
                              className="w-full px-1.5 py-1 rounded bg-white/80 dark:bg-black/30 text-[11px] outline-none"
                            />
                            <div className="flex gap-1 justify-end">
                              <button
                                type="button"
                                onClick={() => setEditingBmId(null)}
                                className="px-2 py-0.5 rounded bg-black/10 dark:bg-white/10 text-[11px]"
                              >
                                Cancel
                              </button>
                              <button
                                type="button"
                                onClick={() => {
                                  updateBookmark(bm.id, {
                                    title: bmDraftTitle.trim() || bm.title,
                                    url: bmDraftUrl.trim() || bm.url,
                                  });
                                  setEditingBmId(null);
                                }}
                                className="px-2 py-0.5 rounded bg-[#0a84ff] text-white text-[11px]"
                              >
                                Save
                              </button>
                            </div>
                          </div>
                        ) : (
                          <div className="flex items-center justify-between gap-1.5">
                            <button
                              type="button"
                              onClick={() => handleOpenUrl(bm.url)}
                              className="flex-1 min-w-0 flex items-center gap-2 text-left"
                            >
                              <img
                                src={bm.favicon || "/images/safari.png"}
                                alt=""
                                onError={(e) => {
                                  e.currentTarget.src = "/images/safari.png";
                                }}
                                className="w-4 h-4 rounded object-contain shrink-0"
                              />
                              <div className="min-w-0">
                                <div className="font-medium truncate">{bm.title}</div>
                                <div className="text-[10px] opacity-50 truncate">{bm.url}</div>
                              </div>
                            </button>
                            <div className="opacity-0 group-hover:opacity-100 flex items-center gap-0.5 shrink-0">
                              {idx > 0 && (
                                <button
                                  type="button"
                                  title="Move up"
                                  onClick={() => moveBookmark(bm.id, items[idx - 1].id)}
                                  className="px-1 text-[10px] opacity-70 hover:opacity-100"
                                >
                                  ↑
                                </button>
                              )}
                              <button
                                type="button"
                                title="Edit bookmark"
                                onClick={() => {
                                  setEditingBmId(bm.id);
                                  setBmDraftTitle(bm.title);
                                  setBmDraftUrl(bm.url);
                                }}
                                className="p-1 rounded hover:bg-black/10 dark:hover:bg-white/15"
                              >
                                <Pencil className="w-3 h-3" />
                              </button>
                              <button
                                type="button"
                                title="Delete bookmark"
                                onClick={() => deleteBookmark(bm.id)}
                                className="p-1 rounded hover:bg-[#ff3b30]/20 text-[#ff3b30]"
                              >
                                <Trash2 className="w-3 h-3" />
                              </button>
                            </div>
                          </div>
                        )}
                      </div>
                    ))
                  )}
                </div>
              );
            })}

            <form
              onSubmit={(e) => {
                e.preventDefault();
                if (!newFolderName.trim()) return;
                addBookmarkFolder(newFolderName);
                setNewFolderName("");
              }}
              className="flex items-center gap-1 pt-2 border-t border-[var(--os-separator)]"
            >
              <input
                type="text"
                value={newFolderName}
                onChange={(e) => setNewFolderName(e.target.value)}
                placeholder="New Folder..."
                className="flex-1 min-w-0 px-2 py-1 rounded-[7px] bg-black/5 dark:bg-white/8 outline-none text-[11.5px]"
              />
              <button
                type="submit"
                aria-label="Create bookmark folder"
                className="p-1.5 rounded-[7px] bg-black/10 dark:bg-white/15 hover:bg-[#0a84ff] hover:text-white"
              >
                <FolderPlus className="w-3.5 h-3.5" />
              </button>
            </form>
          </div>
        )}

        {/* READING LIST */}
        {sidebarSection === "reading-list" && (
          <div className="space-y-2.5">
            <div className="flex items-center justify-between px-1">
              <span className="text-[10.5px] font-semibold uppercase tracking-wider opacity-50">
                Reading List
              </span>
              <span className="text-[10.5px] opacity-55">
                {readingList.filter((i) => !i.isRead).length} unread
              </span>
            </div>
            {readingList.length === 0 ? (
              <div className="p-3 rounded-[10px] bg-black/[0.03] dark:bg-white/[0.04] text-[11.5px] opacity-65">
                Save articles or project pages from the Share menu to read later.
              </div>
            ) : (
              readingList.map((item) => (
                <div
                  key={item.id}
                  className="p-2 rounded-[10px] border border-[var(--os-separator)] bg-black/[0.02] dark:bg-white/[0.03] space-y-1.5"
                >
                  <button
                    type="button"
                    onClick={() => handleOpenUrl(item.url)}
                    className="w-full text-left flex items-start gap-2"
                  >
                    <img
                      src={item.favicon || "/images/safari.png"}
                      alt=""
                      className="w-4 h-4 mt-0.5 rounded shrink-0"
                    />
                    <div className="min-w-0 flex-1">
                      <div
                        className={`font-medium leading-snug ${
                          item.isRead ? "opacity-55 line-through" : ""
                        }`}
                      >
                        {item.title}
                      </div>
                      <div className="text-[10px] opacity-50 truncate">{item.url}</div>
                    </div>
                  </button>
                  {item.inaccessible && (
                    <div className="flex items-center gap-1 text-[10.5px] text-amber-500">
                      <AlertTriangle className="w-3 h-3 shrink-0" />
                      <span>Destination previously unreachable</span>
                    </div>
                  )}
                  <div className="flex items-center justify-between pt-1 border-t border-[var(--os-separator)] text-[10.5px]">
                    <button
                      type="button"
                      onClick={() => toggleReadingListItemRead(item.id)}
                      className="flex items-center gap-1 text-[#0a84ff] hover:underline"
                    >
                      <Check className="w-3 h-3" />
                      <span>{item.isRead ? "Mark Unread" : "Mark Read"}</span>
                    </button>
                    <button
                      type="button"
                      onClick={() => removeReadingListItem(item.id)}
                      className="opacity-60 hover:text-[#ff3b30]"
                    >
                      Remove
                    </button>
                  </div>
                </div>
              ))
            )}
          </div>
        )}

        {/* HISTORY */}
        {sidebarSection === "history" && (
          <div className="space-y-2.5">
            <div className="flex items-center justify-between px-1">
              <span className="text-[10.5px] font-semibold uppercase tracking-wider opacity-50">
                History
              </span>
              {history.length > 0 && !confirmClearHistory && (
                <button
                  type="button"
                  onClick={() => setConfirmClearHistory(true)}
                  className="text-[11px] text-[#ff3b30] hover:underline"
                >
                  Clear...
                </button>
              )}
            </div>

            {confirmClearHistory && (
              <div className="p-2.5 rounded-[10px] bg-[#ff3b30]/12 border border-[#ff3b30]/25 space-y-2">
                <div className="text-[11.5px] font-medium">
                  Clear all Safari browsing history?
                </div>
                <div className="flex gap-1.5">
                  <button
                    type="button"
                    onClick={() => {
                      clearHistory();
                      setConfirmClearHistory(false);
                    }}
                    className="flex-1 py-1 rounded-[7px] bg-[#ff3b30] text-white text-[11px] font-medium"
                  >
                    Clear History
                  </button>
                  <button
                    type="button"
                    onClick={() => setConfirmClearHistory(false)}
                    className="flex-1 py-1 rounded-[7px] bg-black/10 dark:bg-white/10 text-[11px]"
                  >
                    Cancel
                  </button>
                </div>
              </div>
            )}

            <div className="flex items-center gap-1.5 px-2 py-1 rounded-[8px] bg-black/6 dark:bg-white/10">
              <Search className="w-3.5 h-3.5 opacity-55 shrink-0" />
              <input
                type="text"
                value={historyQuery}
                onChange={(e) => setHistoryQuery(e.target.value)}
                placeholder="Search history..."
                className="flex-1 min-w-0 bg-transparent outline-none text-[11.5px]"
              />
            </div>

            {groupedHistory.length === 0 ? (
              <div className="p-3 text-[11.5px] opacity-55 text-center">
                {historyQuery ? "No matching history entries." : "No browsing history yet."}
              </div>
            ) : (
              groupedHistory.map((group) => (
                <div key={group.label} className="space-y-1">
                  <div className="text-[10.5px] font-semibold opacity-55 px-1">
                    {group.label}
                  </div>
                  {group.items.map((item) => (
                    <div
                      key={item.id}
                      className="group flex items-center justify-between gap-1.5 px-2 py-1.5 rounded-[8px] hover:bg-black/6 dark:hover:bg-white/10"
                    >
                      <button
                        type="button"
                        onClick={() => handleOpenUrl(item.url)}
                        className="flex-1 min-w-0 flex items-center gap-2 text-left"
                      >
                        <img
                          src={item.favicon || "/images/safari.png"}
                          alt=""
                          onError={(e) => {
                            e.currentTarget.src = "/images/safari.png";
                          }}
                          className="w-3.5 h-3.5 rounded shrink-0"
                        />
                        <div className="min-w-0">
                          <div className="truncate font-medium">{item.title}</div>
                          <div className="text-[10px] opacity-50 truncate">{item.url}</div>
                        </div>
                      </button>
                      <button
                        type="button"
                        aria-label="Delete history item"
                        onClick={() => removeHistoryItem(item.id)}
                        className="opacity-0 group-hover:opacity-100 p-1 rounded hover:text-[#ff3b30]"
                      >
                        <X className="w-3 h-3" />
                      </button>
                    </div>
                  ))}
                </div>
              ))
            )}
          </div>
        )}

        {/* DOWNLOADS */}
        {sidebarSection === "downloads" && (
          <div className="space-y-2.5">
            <div className="flex items-center justify-between px-1">
              <span className="text-[10.5px] font-semibold uppercase tracking-wider opacity-50">
                Downloads
              </span>
              {downloads.length > 0 && (
                <button
                  type="button"
                  onClick={clearDownloads}
                  className="text-[11px] text-[#0a84ff] hover:underline"
                >
                  Clear
                </button>
              )}
            </div>

            {/* Quick Portfolio Resume Download */}
            <button
              type="button"
              onClick={() => startDownload("/files/resume.pdf", "Sourav_Dubey_Resume.pdf")}
              className="w-full flex items-center justify-between px-2.5 py-2 rounded-[9px] bg-[#0a84ff]/12 hover:bg-[#0a84ff]/20 text-[#0a84ff] font-medium"
            >
              <span className="flex items-center gap-2">
                <Download className="w-3.5 h-3.5" />
                <span>Download Resume PDF</span>
              </span>
              <span className="text-[10px] opacity-75">PDF</span>
            </button>

            {downloads.length === 0 ? (
              <div className="p-3 text-[11.5px] opacity-55 text-center">
                No downloads yet. Portfolio documents and supported files appear here.
              </div>
            ) : (
              downloads.map((dl) => (
                <div
                  key={dl.id}
                  className="p-2 rounded-[10px] border border-[var(--os-separator)] bg-black/[0.02] dark:bg-white/[0.03] space-y-1.5"
                >
                  <div className="flex items-start justify-between gap-2">
                    <div className="min-w-0">
                      <div className="font-medium truncate">{dl.filename}</div>
                      <div className="text-[10.5px] opacity-60">
                        {dl.status === "completed"
                          ? `Completed · ${formatBytes(dl.sizeBytes)}`
                          : dl.status === "in_progress"
                          ? `Downloading · ${dl.progress}%`
                          : dl.status === "unsupported"
                          ? "Opened externally (cross-origin)"
                          : "Failed"}
                      </div>
                    </div>
                    <button
                      type="button"
                      onClick={() => removeDownload(dl.id)}
                      className="p-1 opacity-55 hover:opacity-100"
                    >
                      <X className="w-3 h-3" />
                    </button>
                  </div>

                  {dl.status === "in_progress" && (
                    <div className="h-1.5 rounded-full bg-black/10 dark:bg-white/10 overflow-hidden">
                      <div
                        className="h-full bg-[#0a84ff] transition-all"
                        style={{ width: `${dl.progress}%` }}
                      />
                    </div>
                  )}

                  {dl.error && (
                    <div className="text-[10.5px] text-amber-500 leading-snug">
                      {dl.error}
                    </div>
                  )}

                  <div className="flex items-center gap-2 pt-1 border-t border-[var(--os-separator)] text-[11px]">
                    {dl.url === "/files/resume.pdf" ? (
                      <button
                        type="button"
                        onClick={() => handleOpenUrl("portfolio://resume")}
                        className="text-[#0a84ff] hover:underline flex items-center gap-1"
                      >
                        <ExternalLink className="w-3 h-3" /> Open in Safari
                      </button>
                    ) : (
                      <a
                        href={dl.url}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="text-[#0a84ff] hover:underline flex items-center gap-1"
                      >
                        <ExternalLink className="w-3 h-3" /> Open
                      </a>
                    )}
                    <button
                      type="button"
                      onClick={() => startDownload(dl.url, dl.filename)}
                      className="opacity-75 hover:opacity-100 flex items-center gap-1"
                    >
                      <RotateCw className="w-3 h-3" /> Again
                    </button>
                  </div>
                </div>
              ))
            )}
          </div>
        )}
      </div>
    </aside>
  );
}
