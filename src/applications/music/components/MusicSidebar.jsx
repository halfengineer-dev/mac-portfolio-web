import {
  Clock,
  Disc,
  Heart,
  Home,
  ListMusic,
  Mic2,
  Music,
  PanelLeftClose,
  PictureInPicture2,
  Plus,
  Search,
  Sparkles,
  Tag,
  X,
} from "lucide-react";
import { useWindowFrameControls } from "../../../components/windows/windowControlsContext.js";
import { useMusicStore } from "../store/musicStore.js";
import { MUSIC_VIEWS } from "../types/music.types.js";
import MusicAppIcon from "./MusicAppIcon.jsx";

const NAV_LIBRARY_ITEMS = [
  { id: MUSIC_VIEWS.HOME, label: "Listen Now", icon: Home },
  { id: MUSIC_VIEWS.RECENTLY_ADDED, label: "Recently Added", icon: Clock },
  { id: MUSIC_VIEWS.SONGS, label: "Songs", icon: Music },
  { id: MUSIC_VIEWS.ALBUMS, label: "Albums", icon: Disc },
  { id: MUSIC_VIEWS.ARTISTS, label: "Artists", icon: Mic2 },
  { id: MUSIC_VIEWS.GENRES, label: "Genres", icon: Tag },
  { id: MUSIC_VIEWS.FAVORITES, label: "Favorites", icon: Heart },
];

export default function MusicSidebar({
  searchInputRef,
  mobileDrawerOpen = false,
  onCloseMobileDrawer,
  isMobile = false,
}) {
  const controls = useWindowFrameControls();
  const activeView = useMusicStore((s) => s.activeView);
  const selectedPlaylistId = useMusicStore((s) => s.selectedPlaylistId);
  const searchQuery = useMusicStore((s) => s.searchQuery);
  const playlists = useMusicStore((s) => s.playlists);
  const favoritesCount = useMusicStore((s) => s.favorites.length);
  const songsCount = useMusicStore((s) => s.songs.length);
  const miniPlayerOpen = useMusicStore((s) => s.miniPlayerOpen);

  const setActiveView = useMusicStore((s) => s.setActiveView);
  const openPlaylist = useMusicStore((s) => s.openPlaylist);
  const setSearchQuery = useMusicStore((s) => s.setSearchQuery);
  const toggleSidebar = useMusicStore((s) => s.toggleSidebar);
  const toggleMiniPlayer = useMusicStore((s) => s.toggleMiniPlayer);
  const setNewPlaylistModalOpen = useMusicStore((s) => s.setNewPlaylistModalOpen);

  const handleSelectView = (view) => {
    setActiveView(view);
    if (searchQuery) setSearchQuery("");
    if (isMobile) onCloseMobileDrawer?.();
  };

  const handleSelectPlaylist = (playlistId) => {
    openPlaylist(playlistId);
    if (searchQuery) setSearchQuery("");
    if (isMobile) onCloseMobileDrawer?.();
  };

  const sidebarBody = (
    <aside
      aria-label="Music Library Navigation"
      className="h-full w-[236px] flex flex-col bg-black/[0.04] dark:bg-black/30 border-r border-[var(--os-separator)] backdrop-blur-2xl select-none shrink-0"
    >
      {/* Top Traffic Lights & Drag Bar (Desktop) */}
      <div
        onPointerDown={!isMobile ? controls?.onHeaderPointerDown : undefined}
        onDoubleClick={!isMobile ? controls?.onToggleMaximize : undefined}
        className="h-[44px] px-3.5 flex items-center justify-between shrink-0"
      >
        {isMobile ? (
          <div className="flex items-center gap-2">
            <MusicAppIcon size="sm" />
            <span className="text-[14px] font-bold tracking-tight">Music</span>
          </div>
        ) : (
          <div className="flex items-center gap-2">
            <button
              type="button"
              aria-label="Close Music"
              onClick={controls?.onClose}
              className="w-3 h-3 rounded-full bg-[#ff5f57] hover:brightness-90 border border-black/15 flex items-center justify-center group"
            >
              <span className="text-[9px] font-bold text-black/65 opacity-0 group-hover:opacity-100 leading-none">
                ×
              </span>
            </button>
            <button
              type="button"
              aria-label="Minimize Music"
              onClick={controls?.onMinimize}
              className="w-3 h-3 rounded-full bg-[#febc2e] hover:brightness-90 border border-black/15 flex items-center justify-center group"
            >
              <span className="text-[9px] font-bold text-black/65 opacity-0 group-hover:opacity-100 leading-none">
                −
              </span>
            </button>
            <button
              type="button"
              aria-label={controls?.isMaximized ? "Exit Full Screen" : "Enter Full Screen"}
              onClick={controls?.onToggleMaximize}
              className="w-3 h-3 rounded-full bg-[#28c840] hover:brightness-90 border border-black/15 flex items-center justify-center group"
            >
              <span className="text-[8px] font-bold text-black/65 opacity-0 group-hover:opacity-100 leading-none">
                +
              </span>
            </button>
          </div>
        )}

        <button
          type="button"
          onClick={isMobile ? onCloseMobileDrawer : toggleSidebar}
          aria-label={isMobile ? "Close sidebar" : "Collapse sidebar"}
          title={isMobile ? "Close" : "Hide Sidebar"}
          className="p-1.5 rounded-[8px] opacity-70 hover:opacity-100 hover:bg-black/8 dark:hover:bg-white/10 transition-colors"
        >
          {isMobile ? <X className="w-4 h-4" /> : <PanelLeftClose className="w-4 h-4" />}
        </button>
      </div>

      {/* Search Input */}
      <div className="px-3 pb-2.5 shrink-0">
        <div className="relative flex items-center">
          <Search className="w-3.5 h-3.5 absolute left-2.5 opacity-50 pointer-events-none" />
          <input
            ref={searchInputRef}
            type="search"
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            placeholder="Search library..."
            aria-label="Search music library"
            className="w-full h-8 pl-8 pr-7 rounded-[9px] bg-black/[0.06] dark:bg-white/[0.08] border border-black/[0.06] dark:border-white/[0.08] text-[12.5px] outline-none focus:ring-2 focus:ring-[#fa243c]/60 placeholder:opacity-50"
          />
          {searchQuery && (
            <button
              type="button"
              onClick={() => setSearchQuery("")}
              aria-label="Clear search"
              className="absolute right-2 p-0.5 rounded-full opacity-60 hover:opacity-100"
            >
              <X className="w-3 h-3" />
            </button>
          )}
        </div>
      </div>

      {/* Scrollable Navigation Sections */}
      <div className="flex-1 overflow-y-auto os-scroll px-2.5 pb-3 space-y-4">
        {/* Apple Music / Library */}
        <div>
          <div className="px-2.5 py-1 text-[10.5px] font-semibold uppercase tracking-wider opacity-45">
            Library
          </div>
          <nav className="space-y-0.5 mt-0.5">
            {NAV_LIBRARY_ITEMS.map((item) => {
              const Icon = item.icon;
              const isActive = !searchQuery.trim() && activeView === item.id;
              return (
                <button
                  key={item.id}
                  type="button"
                  onClick={() => handleSelectView(item.id)}
                  className={`w-full flex items-center justify-between gap-2.5 px-2.5 py-1.5 rounded-[9px] text-[13px] font-medium transition-colors ${
                    isActive
                      ? "bg-[#fa243c]/16 text-[#fa243c] dark:bg-[#fa243c]/22 dark:text-[#ff455b]"
                      : "hover:bg-black/[0.05] dark:hover:bg-white/[0.07] opacity-85"
                  }`}
                >
                  <span className="flex items-center gap-2.5 min-w-0">
                    <Icon className="w-4 h-4 shrink-0" />
                    <span className="truncate">{item.label}</span>
                  </span>
                  {item.id === MUSIC_VIEWS.SONGS && songsCount > 0 && (
                    <span className="text-[10.5px] opacity-55 tabular-nums">{songsCount}</span>
                  )}
                  {item.id === MUSIC_VIEWS.FAVORITES && favoritesCount > 0 && (
                    <span className="text-[10.5px] opacity-55 tabular-nums">{favoritesCount}</span>
                  )}
                </button>
              );
            })}
          </nav>
        </div>

        {/* Playlists */}
        <div>
          <div className="px-2.5 py-1 flex items-center justify-between">
            <span className="text-[10.5px] font-semibold uppercase tracking-wider opacity-45">
              Playlists
            </span>
            <button
              type="button"
              onClick={() => setNewPlaylistModalOpen(true)}
              aria-label="New Playlist"
              title="New Playlist (⌘⇧N)"
              className="p-0.5 rounded hover:bg-black/8 dark:hover:bg-white/10 opacity-70 hover:opacity-100"
            >
              <Plus className="w-3.5 h-3.5" />
            </button>
          </div>

          <nav className="space-y-0.5 mt-0.5">
            <button
              type="button"
              onClick={() => handleSelectView(MUSIC_VIEWS.PLAYLISTS)}
              className={`w-full flex items-center justify-between gap-2.5 px-2.5 py-1.5 rounded-[9px] text-[13px] font-medium transition-colors ${
                !searchQuery.trim() && activeView === MUSIC_VIEWS.PLAYLISTS
                  ? "bg-[#fa243c]/16 text-[#fa243c] dark:bg-[#fa243c]/22 dark:text-[#ff455b]"
                  : "hover:bg-black/[0.05] dark:hover:bg-white/[0.07] opacity-85"
              }`}
            >
              <span className="flex items-center gap-2.5 min-w-0">
                <ListMusic className="w-4 h-4 shrink-0" />
                <span className="truncate">All Playlists</span>
              </span>
              {playlists.length > 0 && (
                <span className="text-[10.5px] opacity-55 tabular-nums">{playlists.length}</span>
              )}
            </button>

            {playlists.map((pl) => {
              const isActive =
                !searchQuery.trim() &&
                activeView === MUSIC_VIEWS.PLAYLIST_DETAIL &&
                selectedPlaylistId === pl.id;
              return (
                <button
                  key={pl.id}
                  type="button"
                  onClick={() => handleSelectPlaylist(pl.id)}
                  className={`w-full flex items-center justify-between gap-2 px-2.5 py-1.5 rounded-[9px] text-[12.5px] transition-colors ${
                    isActive
                      ? "bg-[#fa243c]/16 text-[#fa243c] dark:bg-[#fa243c]/22 dark:text-[#ff455b] font-medium"
                      : "hover:bg-black/[0.05] dark:hover:bg-white/[0.07] opacity-80"
                  }`}
                >
                  <span className="flex items-center gap-2 min-w-0">
                    <Sparkles className="w-3.5 h-3.5 shrink-0 opacity-65" />
                    <span className="truncate">{pl.name}</span>
                  </span>
                  <span className="text-[10.5px] opacity-50 tabular-nums shrink-0">
                    {pl.songIds.length}
                  </span>
                </button>
              );
            })}

            <button
              type="button"
              onClick={() => {
                setNewPlaylistModalOpen(true);
                if (isMobile) onCloseMobileDrawer?.();
              }}
              className="w-full flex items-center gap-2.5 px-2.5 py-1.5 rounded-[9px] text-[12.5px] font-medium text-[#fa243c] hover:bg-[#fa243c]/10 transition-colors mt-1"
            >
              <Plus className="w-4 h-4 shrink-0" />
              <span>New Playlist</span>
            </button>
          </nav>
        </div>
      </div>

      {/* Bottom Mini-Player Toggle */}
      <div className="p-2.5 border-t border-[var(--os-separator)] shrink-0">
        <button
          type="button"
          onClick={toggleMiniPlayer}
          className={`w-full flex items-center justify-between px-2.5 py-1.5 rounded-[9px] text-[12px] font-medium transition-colors ${
            miniPlayerOpen
              ? "bg-[#fa243c]/14 text-[#fa243c]"
              : "hover:bg-black/[0.05] dark:hover:bg-white/[0.08] opacity-80"
          }`}
        >
          <span className="flex items-center gap-2">
            <PictureInPicture2 className="w-3.5 h-3.5" />
            <span>Mini Player</span>
          </span>
          <span className="text-[10px] opacity-65">{miniPlayerOpen ? "On" : "Off"}</span>
        </button>
      </div>
    </aside>
  );

  if (isMobile) {
    if (!mobileDrawerOpen) return null;
    return (
      <div className="fixed inset-0 z-50 flex">
        <div
          onClick={onCloseMobileDrawer}
          className="absolute inset-0 bg-black/45 backdrop-blur-xs"
        />
        <div className="relative z-10 h-full bg-[var(--surface-primary)]">{sidebarBody}</div>
      </div>
    );
  }

  return sidebarBody;
}
