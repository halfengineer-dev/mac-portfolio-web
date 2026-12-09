import { useEffect, useMemo, useRef, useState } from "react";
import gsap from "gsap";
import { Menu, PanelLeft, Search, X } from "lucide-react";
import { prefersReducedMotion } from "../../../animations/motionPrefs.js";
import WindowFrame from "../../../components/windows/WindowFrame.jsx";
import { useWindowFrameControls } from "../../../components/windows/windowControlsContext.js";
import { useDesktopStore } from "../../../store/desktopStore.js";
import { useMusicLibrary } from "../hooks/useMusicLibrary.js";
import { useMusicStore } from "../store/musicStore.js";
import { MUSIC_VIEWS } from "../types/music.types.js";
import AlbumDetail from "./AlbumDetail.jsx";
import AlbumsView from "./AlbumsView.jsx";
import ArtistDetail from "./ArtistDetail.jsx";
import ArtistsView from "./ArtistsView.jsx";
import GenresView from "./GenresView.jsx";
import LyricsView from "./LyricsView.jsx";
import MusicAppIcon from "./MusicAppIcon.jsx";
import MusicHome from "./MusicHome.jsx";
import MusicSearch from "./MusicSearch.jsx";
import MusicSidebar from "./MusicSidebar.jsx";
import NowPlaying from "./NowPlaying.jsx";
import PlaybackControls from "./PlaybackControls.jsx";
import PlaybackQueue from "./PlaybackQueue.jsx";
import {
  AllPlaylistsView,
  NewPlaylistModal,
  PlaylistDetailView,
} from "./PlaylistView.jsx";
import SongsView from "./SongsView.jsx";

function isEditableElement(target) {
  if (!target) return false;
  const tag = target.tagName;
  return tag === "INPUT" || tag === "TEXTAREA" || tag === "SELECT" || target.isContentEditable;
}

function MusicTopChrome({
  isMobile,
  sidebarCollapsed,
  onToggleSidebar,
  onOpenMobileDrawer,
  onCloseMobileWindow,
}) {
  const controls = useWindowFrameControls();
  const searchQuery = useMusicStore((s) => s.searchQuery);
  const setSearchQuery = useMusicStore((s) => s.setSearchQuery);

  if (!isMobile && !sidebarCollapsed) {
    return (
      <div
        onPointerDown={controls?.onHeaderPointerDown}
        onDoubleClick={controls?.onToggleMaximize}
        className="h-[36px] px-4 flex items-center justify-end shrink-0 select-none"
      />
    );
  }

  return (
    <div
      onPointerDown={!isMobile ? controls?.onHeaderPointerDown : undefined}
      onDoubleClick={!isMobile ? controls?.onToggleMaximize : undefined}
      className="h-[44px] px-3.5 flex items-center justify-between gap-2 border-b border-[var(--os-separator)] shrink-0 select-none"
    >
      {isMobile ? (
        <>
          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={onCloseMobileWindow}
              aria-label="Close Music"
              className="px-2.5 py-1 rounded-full bg-black/[0.06] dark:bg-white/[0.1] text-[12px] font-medium inline-flex items-center gap-1"
            >
              <X className="w-3.5 h-3.5" />
              <span>Desktop</span>
            </button>
            <button
              type="button"
              onClick={onOpenMobileDrawer}
              aria-label="Open Library Navigation"
              className="px-2.5 py-1 rounded-full bg-black/[0.06] dark:bg-white/[0.1] text-[12px] font-medium inline-flex items-center gap-1"
            >
              <Menu className="w-3.5 h-3.5" />
              <span>Library</span>
            </button>
          </div>
          <div className="relative flex-1 max-w-[180px]">
            <Search className="w-3.5 h-3.5 absolute left-2.5 top-1/2 -translate-y-1/2 opacity-50 pointer-events-none" />
            <input
              type="search"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              placeholder="Search..."
              aria-label="Search music"
              className="w-full h-7 pl-7 pr-2 rounded-full bg-black/[0.06] dark:bg-white/[0.1] text-[12px] outline-none"
            />
          </div>
        </>
      ) : (
        <div className="flex items-center gap-2.5">
          <div className="flex items-center gap-2 mr-1">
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
          <button
            type="button"
            onClick={onToggleSidebar}
            aria-label="Show sidebar"
            title="Show Sidebar"
            className="p-1.5 rounded-[8px] opacity-75 hover:opacity-100 hover:bg-black/8 dark:hover:bg-white/10"
          >
            <PanelLeft className="w-4 h-4" />
          </button>
          <span className="text-[13px] font-semibold opacity-80">Music</span>
        </div>
      )}
    </div>
  );
}

function MusicShellContent({ isMobile = false }) {
  const activeView = useMusicStore((s) => s.activeView);
  const selectedGenre = useMusicStore((s) => s.selectedGenre);
  const searchQuery = useMusicStore((s) => s.searchQuery);
  const sidebarCollapsed = useMusicStore((s) => s.sidebarCollapsed);
  const isQueueOpen = useMusicStore((s) => s.isQueueOpen);
  const isLyricsOpen = useMusicStore((s) => s.isLyricsOpen);
  const isNowPlayingOpen = useMusicStore((s) => s.isNowPlayingOpen);
  const newPlaylistModalOpen = useMusicStore((s) => s.newPlaylistModalOpen);

  const loadLibrary = useMusicStore((s) => s.loadLibrary);
  const toggleSidebar = useMusicStore((s) => s.toggleSidebar);
  const setQueueOpen = useMusicStore((s) => s.setQueueOpen);
  const setLyricsOpen = useMusicStore((s) => s.setLyricsOpen);
  const setNowPlayingOpen = useMusicStore((s) => s.setNowPlayingOpen);
  const setNewPlaylistModalOpen = useMusicStore((s) => s.setNewPlaylistModalOpen);
  const setActiveView = useMusicStore((s) => s.setActiveView);

  const closeWindow = useDesktopStore((s) => s.closeWindow);
  const { songs, recentlyAdded, favoriteSongs, genres } = useMusicLibrary();

  const [mobileDrawerOpen, setMobileDrawerOpen] = useState(false);
  const [seedSongForPlaylist, setSeedSongForPlaylist] = useState(null);
  const searchInputRef = useRef(null);
  const mainBodyRef = useRef(null);

  useEffect(() => {
    loadLibrary();
  }, [loadLibrary]);

  // Subtle view transition animation
  useEffect(() => {
    if (!mainBodyRef.current || prefersReducedMotion()) return undefined;
    const ctx = gsap.context(() => {
      gsap.fromTo(
        mainBodyRef.current,
        { opacity: 0.72, y: 4 },
        { opacity: 1, y: 0, duration: 0.18, ease: "power2.out", clearProps: "transform" }
      );
    });
    return () => ctx.revert();
  }, [activeView, searchQuery]);

  // Scoped Music keyboard shortcuts
  useEffect(() => {
    const onKeyDown = (e) => {
      const desktop = useDesktopStore.getState();
      if (desktop.focusedWindowId !== "music") return;
      if (
        desktop.isSpotlightOpen ||
        desktop.isNotificationCenterOpen ||
        desktop.isControlCenterOpen ||
        desktop.isForceQuitOpen
      ) {
        return;
      }

      const music = useMusicStore.getState();
      const mod = e.metaKey || e.ctrlKey;
      const key = e.key.toLowerCase();

      if (e.key === "Escape") {
        if (music.newPlaylistModalOpen) {
          e.preventDefault();
          music.setNewPlaylistModalOpen(false);
          return;
        }
        if (music.isNowPlayingOpen) {
          e.preventDefault();
          music.setNowPlayingOpen(false);
          return;
        }
        if (music.searchQuery) {
          e.preventDefault();
          music.setSearchQuery("");
        }
        return;
      }

      if (mod && (key === "f" || key === "l") && !e.shiftKey) {
        e.preventDefault();
        if (music.sidebarCollapsed) music.toggleSidebar();
        window.setTimeout(() => {
          searchInputRef.current?.focus();
          searchInputRef.current?.select();
        }, 20);
        return;
      }

      if (mod && key === "n" && e.shiftKey) {
        e.preventDefault();
        music.setNewPlaylistModalOpen(true);
        return;
      }

      if (isEditableElement(e.target)) return;

      if (e.code === "Space" && !mod) {
        e.preventDefault();
        music.togglePlayPause();
        return;
      }

      if (mod && e.key === "ArrowRight") {
        e.preventDefault();
        music.nextTrack(false);
        return;
      }
      if (mod && e.key === "ArrowLeft") {
        e.preventDefault();
        music.previousTrack();
        return;
      }
      if (mod && e.key === "ArrowUp") {
        e.preventDefault();
        music.setVolume(Math.min(100, music.volume + 8));
        return;
      }
      if (mod && e.key === "ArrowDown") {
        e.preventDefault();
        music.setVolume(Math.max(0, music.volume - 8));
      }
    };

    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, []);

  const genreSongs = useMemo(() => {
    if (!selectedGenre) return [];
    const match = genres.find((g) => g.name === selectedGenre);
    return match ? match.songs : [];
  }, [genres, selectedGenre]);

  const handleCreatePlaylistWithSong = (songId) => {
    setSeedSongForPlaylist(songId);
    setNewPlaylistModalOpen(true);
  };

  const renderMainContent = () => {
    if (searchQuery.trim()) {
      return <MusicSearch />;
    }

    switch (activeView) {
      case MUSIC_VIEWS.RECENTLY_ADDED:
        return (
          <SongsView
            title="Recently Added"
            songs={recentlyAdded}
            onCreatePlaylistWithSong={handleCreatePlaylistWithSong}
          />
        );
      case MUSIC_VIEWS.SONGS:
        return (
          <SongsView
            title="Songs"
            songs={songs}
            onCreatePlaylistWithSong={handleCreatePlaylistWithSong}
          />
        );
      case MUSIC_VIEWS.ALBUMS:
        return <AlbumsView />;
      case MUSIC_VIEWS.ALBUM_DETAIL:
        return <AlbumDetail onCreatePlaylistWithSong={handleCreatePlaylistWithSong} />;
      case MUSIC_VIEWS.ARTISTS:
        return <ArtistsView />;
      case MUSIC_VIEWS.ARTIST_DETAIL:
        return <ArtistDetail onCreatePlaylistWithSong={handleCreatePlaylistWithSong} />;
      case MUSIC_VIEWS.GENRES:
        return <GenresView />;
      case MUSIC_VIEWS.GENRE_DETAIL:
        return (
          <div className="space-y-1">
            <div className="px-4 sm:px-6 pt-4">
              <button
                type="button"
                onClick={() => setActiveView(MUSIC_VIEWS.GENRES)}
                className="text-[12.5px] font-medium text-[#fa243c] hover:underline"
              >
                ← Genres
              </button>
            </div>
            <SongsView
              title={selectedGenre || "Genre"}
              songs={genreSongs}
              onCreatePlaylistWithSong={handleCreatePlaylistWithSong}
            />
          </div>
        );
      case MUSIC_VIEWS.FAVORITES:
        return (
          <SongsView
            title="Favorites"
            songs={favoriteSongs}
            emptyTitle="No Favorite Songs Yet"
            emptyDescription="Click the heart icon on any song to save it to your Favorites."
            onCreatePlaylistWithSong={handleCreatePlaylistWithSong}
          />
        );
      case MUSIC_VIEWS.PLAYLISTS:
        return <AllPlaylistsView />;
      case MUSIC_VIEWS.PLAYLIST_DETAIL:
        return <PlaylistDetailView />;
      case MUSIC_VIEWS.HOME:
      default:
        return <MusicHome />;
    }
  };

  return (
    <div className="relative flex-1 min-h-0 flex flex-col overflow-hidden bg-[var(--surface-primary)]">
      {/* Main Split Workspace */}
      <div className="flex-1 min-h-0 flex overflow-hidden relative">
        {!isMobile && !sidebarCollapsed && (
          <MusicSidebar searchInputRef={searchInputRef} />
        )}

        {isMobile && (
          <MusicSidebar
            isMobile
            searchInputRef={searchInputRef}
            mobileDrawerOpen={mobileDrawerOpen}
            onCloseMobileDrawer={() => setMobileDrawerOpen(false)}
          />
        )}

        {/* Center Content Column */}
        <div className="flex-1 min-w-0 min-h-0 flex flex-col overflow-hidden">
          <MusicTopChrome
            isMobile={isMobile}
            sidebarCollapsed={sidebarCollapsed}
            onToggleSidebar={toggleSidebar}
            onOpenMobileDrawer={() => setMobileDrawerOpen(true)}
            onCloseMobileWindow={() => closeWindow("music")}
          />

          <div
            ref={mainBodyRef}
            className="flex-1 min-h-0 overflow-y-auto os-scroll"
          >
            {renderMainContent()}
          </div>
        </div>

        {/* Slide-over Queue or Lyrics */}
        {isQueueOpen && (
          <div className="absolute inset-y-0 right-0 z-20 sm:static sm:z-auto w-full sm:w-auto bg-[var(--surface-primary)] sm:bg-transparent">
            <PlaybackQueue onClose={() => setQueueOpen(false)} />
          </div>
        )}
        {isLyricsOpen && (
          <div className="absolute inset-y-0 right-0 z-20 sm:static sm:z-auto w-full sm:w-auto bg-[var(--surface-primary)] sm:bg-transparent">
            <LyricsView onClose={() => setLyricsOpen(false)} />
          </div>
        )}
      </div>

      {/* Persistent Bottom Transport Bar */}
      <PlaybackControls isMobile={isMobile} />

      {/* Full-Screen Now Playing Overlay */}
      {isNowPlayingOpen && (
        <NowPlaying onClose={() => setNowPlayingOpen(false)} />
      )}

      {/* New Playlist Modal */}
      {newPlaylistModalOpen && (
        <NewPlaylistModal
          initialSongId={seedSongForPlaylist}
          onClose={() => {
            setNewPlaylistModalOpen(false);
            setSeedSongForPlaylist(null);
          }}
        />
      )}
    </div>
  );
}

export default function MusicWindow() {
  const musicWin = useDesktopStore((s) => s.windows.music);
  const [isMobile, setIsMobile] = useState(() =>
    typeof window !== "undefined" ? window.innerWidth < 640 : false
  );

  useEffect(() => {
    const onResize = () => setIsMobile(window.innerWidth < 640);
    window.addEventListener("resize", onResize);
    return () => window.removeEventListener("resize", onResize);
  }, []);

  if (isMobile) {
    if (!musicWin?.isOpen || musicWin?.isMinimized) return null;
    return (
      <section
        role="dialog"
        aria-label="Music"
        style={{ zIndex: musicWin.zIndex }}
        className="os-surface fixed inset-0 top-[30px] bottom-[72px] mx-1.5 rounded-[20px] overflow-hidden border border-white/25 shadow-2xl flex flex-col"
      >
        <MusicShellContent isMobile />
      </section>
    );
  }

  return (
    <WindowFrame
      windowId="music"
      title="Music"
      icon={<MusicAppIcon size="sm" />}
      hideTitleBar
      widthClass="w-[calc(100vw-24px)] sm:w-[min(94vw,1060px)]"
      heightClass="h-[calc(100dvh-118px)] sm:h-[min(84dvh,700px)]"
      initialPosition={{ top: 44, left: 68 }}
    >
      <MusicShellContent />
    </WindowFrame>
  );
}
