import { useEffect, useRef, useState } from "react";
import {
  ChevronRight,
  Disc,
  Heart,
  ListEnd,
  ListPlus,
  Play,
  Plus,
  Trash2,
  User,
} from "lucide-react";
import { slugify } from "../types/music.types.js";
import { useMusicStore } from "../store/musicStore.js";

export default function SongActionMenu({
  song,
  anchorRect,
  playlistId = null,
  onClose,
  onCreatePlaylistWithSong,
}) {
  const menuRef = useRef(null);
  const [showPlaylistSub, setShowPlaylistSub] = useState(false);

  const playlists = useMusicStore((s) => s.playlists);
  const favorites = useMusicStore((s) => s.favorites);
  const playTrack = useMusicStore((s) => s.playTrack);
  const playNextInQueue = useMusicStore((s) => s.playNextInQueue);
  const addToQueue = useMusicStore((s) => s.addToQueue);
  const toggleFavorite = useMusicStore((s) => s.toggleFavorite);
  const addSongToPlaylist = useMusicStore((s) => s.addSongToPlaylist);
  const removeSongFromPlaylist = useMusicStore((s) => s.removeSongFromPlaylist);
  const openAlbum = useMusicStore((s) => s.openAlbum);
  const openArtist = useMusicStore((s) => s.openArtist);

  useEffect(() => {
    const onDown = (e) => {
      if (menuRef.current && !menuRef.current.contains(e.target)) {
        onClose?.();
      }
    };
    const onKey = (e) => {
      if (e.key === "Escape") onClose?.();
    };
    window.addEventListener("pointerdown", onDown);
    window.addEventListener("keydown", onKey);
    return () => {
      window.removeEventListener("pointerdown", onDown);
      window.removeEventListener("keydown", onKey);
    };
  }, [onClose]);

  if (!song || !anchorRect) return null;

  const isFav = favorites.includes(song.id);
  const albumKey = `${slugify(song.album)}::${slugify(song.artist)}`;

  const left =
    typeof window !== "undefined"
      ? Math.max(12, Math.min(window.innerWidth - 224, anchorRect.right - 208))
      : anchorRect.left;
  const top =
    typeof window !== "undefined"
      ? Math.max(44, Math.min(window.innerHeight - 310, anchorRect.bottom + 6))
      : anchorRect.bottom + 6;

  return (
    <div
      ref={menuRef}
      role="menu"
      aria-label={`Actions for ${song.title}`}
      style={{ left, top }}
      onClick={(e) => e.stopPropagation()}
      className="tahoe-glass-elevated fixed z-[9300] w-52 rounded-[14px] p-1.5 text-[12.5px] select-none shadow-2xl"
    >
      <button
        type="button"
        role="menuitem"
        onClick={() => {
          playTrack(song.id);
          onClose?.();
        }}
        className="w-full flex items-center gap-2.5 px-2.5 py-1.5 rounded-[8px] hover:bg-[#fa243c] hover:text-white transition-colors text-left font-medium"
      >
        <Play className="w-3.5 h-3.5" />
        <span>Play Now</span>
      </button>

      <button
        type="button"
        role="menuitem"
        onClick={() => {
          playNextInQueue(song.id);
          onClose?.();
        }}
        className="w-full flex items-center gap-2.5 px-2.5 py-1.5 rounded-[8px] hover:bg-[#fa243c] hover:text-white transition-colors text-left"
      >
        <ListPlus className="w-3.5 h-3.5" />
        <span>Play Next</span>
      </button>

      <button
        type="button"
        role="menuitem"
        onClick={() => {
          addToQueue(song.id);
          onClose?.();
        }}
        className="w-full flex items-center gap-2.5 px-2.5 py-1.5 rounded-[8px] hover:bg-[#fa243c] hover:text-white transition-colors text-left"
      >
        <ListEnd className="w-3.5 h-3.5" />
        <span>Add to Queue</span>
      </button>

      <div className="my-1 mx-2 h-[1px] bg-[var(--os-separator)]" />

      <button
        type="button"
        role="menuitem"
        onClick={() => {
          toggleFavorite(song.id);
          onClose?.();
        }}
        className="w-full flex items-center gap-2.5 px-2.5 py-1.5 rounded-[8px] hover:bg-[#fa243c] hover:text-white transition-colors text-left"
      >
        <Heart className={`w-3.5 h-3.5 ${isFav ? "fill-current text-[#fa243c]" : ""}`} />
        <span>{isFav ? "Remove from Favorites" : "Favorite"}</span>
      </button>

      {/* Add to Playlist submenu */}
      <div className="relative">
        <button
          type="button"
          role="menuitem"
          onClick={() => setShowPlaylistSub((v) => !v)}
          className="w-full flex items-center justify-between px-2.5 py-1.5 rounded-[8px] hover:bg-[#fa243c] hover:text-white transition-colors text-left"
        >
          <span className="flex items-center gap-2.5">
            <Plus className="w-3.5 h-3.5" />
            <span>Add to Playlist</span>
          </span>
          <ChevronRight className="w-3.5 h-3.5 opacity-70" />
        </button>

        {showPlaylistSub && (
          <div className="mt-1 ml-2 pl-2 border-l border-[var(--os-separator)] space-y-0.5 max-h-40 overflow-y-auto os-scroll">
            <button
              type="button"
              onClick={() => {
                onCreatePlaylistWithSong?.(song.id);
                onClose?.();
              }}
              className="w-full text-left px-2 py-1 rounded-[7px] text-[12px] font-medium text-[#fa243c] hover:bg-[#fa243c]/12"
            >
              + New Playlist...
            </button>
            {playlists.map((pl) => {
              const alreadyIn = pl.songIds.includes(song.id);
              return (
                <button
                  key={pl.id}
                  type="button"
                  disabled={alreadyIn}
                  onClick={() => {
                    addSongToPlaylist(pl.id, song.id);
                    onClose?.();
                  }}
                  className="w-full text-left px-2 py-1 rounded-[7px] text-[12px] truncate hover:bg-black/8 dark:hover:bg-white/10 disabled:opacity-45"
                >
                  {pl.name} {alreadyIn ? "✓" : ""}
                </button>
              );
            })}
          </div>
        )}
      </div>

      {playlistId && (
        <button
          type="button"
          role="menuitem"
          onClick={() => {
            removeSongFromPlaylist(playlistId, song.id);
            onClose?.();
          }}
          className="w-full flex items-center gap-2.5 px-2.5 py-1.5 rounded-[8px] hover:bg-[#ff3b30] hover:text-white transition-colors text-left text-[#ff3b30]"
        >
          <Trash2 className="w-3.5 h-3.5" />
          <span>Remove from Playlist</span>
        </button>
      )}

      <div className="my-1 mx-2 h-[1px] bg-[var(--os-separator)]" />

      <button
        type="button"
        role="menuitem"
        onClick={() => {
          openAlbum(albumKey);
          onClose?.();
        }}
        className="w-full flex items-center gap-2.5 px-2.5 py-1.5 rounded-[8px] hover:bg-[#fa243c] hover:text-white transition-colors text-left"
      >
        <Disc className="w-3.5 h-3.5" />
        <span>Go to Album</span>
      </button>

      <button
        type="button"
        role="menuitem"
        onClick={() => {
          openArtist(song.artist);
          onClose?.();
        }}
        className="w-full flex items-center gap-2.5 px-2.5 py-1.5 rounded-[8px] hover:bg-[#fa243c] hover:text-white transition-colors text-left"
      >
        <User className="w-3.5 h-3.5" />
        <span>Go to Artist</span>
      </button>
    </div>
  );
}
