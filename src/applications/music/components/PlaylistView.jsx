import { useState } from "react";
import {
  ArrowDown,
  ArrowLeft,
  ArrowUp,
  Check,
  GripVertical,
  Heart,
  ListMusic,
  Pause,
  Pencil,
  Play,
  Plus,
  Shuffle,
  Trash2,
  X,
} from "lucide-react";
import { useAudioPlayback } from "../hooks/useAudioPlayback.js";
import { useMusicLibrary } from "../hooks/useMusicLibrary.js";
import { usePlaylists } from "../hooks/usePlaylists.js";
import { useMusicStore } from "../store/musicStore.js";
import {
  MUSIC_VIEWS,
  formatDuration,
  formatTotalDuration,
} from "../types/music.types.js";
import { ArtworkCover, PlaylistArtwork } from "./ArtworkCover.jsx";

export function NewPlaylistModal({ initialSongId = null, onClose }) {
  const [name, setName] = useState("");
  const [description, setDescription] = useState("");
  const createPlaylist = useMusicStore((s) => s.createPlaylist);
  const openPlaylist = useMusicStore((s) => s.openPlaylist);

  const handleSubmit = (e) => {
    e.preventDefault();
    const pl = createPlaylist(name || "New Playlist", initialSongId ? [initialSongId] : [], description);
    openPlaylist(pl.id);
    onClose?.();
  };

  return (
    <div
      className="fixed inset-0 z-[9400] flex items-center justify-center p-4 bg-black/40 backdrop-blur-xs"
      onClick={onClose}
    >
      <form
        onSubmit={handleSubmit}
        onClick={(e) => e.stopPropagation()}
        className="tahoe-glass-elevated w-full max-w-sm rounded-[20px] p-5 space-y-4 shadow-2xl"
      >
        <div className="flex items-center justify-between">
          <h3 className="text-[16px] font-bold">New Playlist</h3>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close modal"
            className="p-1 rounded-full hover:bg-black/10 dark:hover:bg-white/10"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        <div className="space-y-3">
          <div>
            <label htmlFor="pl-name-input" className="block text-[11.5px] font-medium opacity-70 mb-1">
              Playlist Name
            </label>
            <input
              id="pl-name-input"
              type="text"
              autoFocus
              value={name}
              onChange={(e) => setName(e.target.value)}
              placeholder="e.g. Late Night Focus"
              className="w-full h-9 px-3 rounded-[10px] bg-black/[0.06] dark:bg-white/[0.08] border border-[var(--os-separator)] text-[13px] outline-none focus:ring-2 focus:ring-[#fa243c]/60"
            />
          </div>
          <div>
            <label htmlFor="pl-desc-input" className="block text-[11.5px] font-medium opacity-70 mb-1">
              Description (optional)
            </label>
            <input
              id="pl-desc-input"
              type="text"
              value={description}
              onChange={(e) => setDescription(e.target.value)}
              placeholder="Vibe or notes..."
              className="w-full h-9 px-3 rounded-[10px] bg-black/[0.06] dark:bg-white/[0.08] border border-[var(--os-separator)] text-[13px] outline-none focus:ring-2 focus:ring-[#fa243c]/60"
            />
          </div>
        </div>

        <div className="flex items-center justify-end gap-2 pt-1">
          <button
            type="button"
            onClick={onClose}
            className="px-3.5 py-1.5 rounded-full text-[12.5px] font-medium hover:bg-black/8 dark:hover:bg-white/10"
          >
            Cancel
          </button>
          <button
            type="submit"
            className="px-4 py-1.5 rounded-full bg-[#fa243c] hover:bg-[#ff364d] text-white text-[12.5px] font-semibold"
          >
            Create Playlist
          </button>
        </div>
      </form>
    </div>
  );
}

export function AllPlaylistsView() {
  const { playlists, playPlaylist, deletePlaylist } = usePlaylists();
  const openPlaylist = useMusicStore((s) => s.openPlaylist);
  const setNewPlaylistModalOpen = useMusicStore((s) => s.setNewPlaylistModalOpen);

  return (
    <div className="p-4 sm:p-6 space-y-5 pb-10">
      <div className="flex items-center justify-between gap-3">
        <div>
          <h1 className="text-[24px] sm:text-[26px] font-bold tracking-tight">Playlists</h1>
          <p className="text-[12px] opacity-60 mt-0.5">
            {playlists.length} {playlists.length === 1 ? "playlist" : "playlists"} saved locally
          </p>
        </div>
        <button
          type="button"
          onClick={() => setNewPlaylistModalOpen(true)}
          className="px-3.5 py-1.5 rounded-full bg-[#fa243c] hover:bg-[#ff364d] text-white text-[12.5px] font-semibold inline-flex items-center gap-1.5"
        >
          <Plus className="w-3.5 h-3.5" />
          <span>New Playlist</span>
        </button>
      </div>

      {playlists.length === 0 ? (
        <div className="py-16 flex flex-col items-center justify-center text-center">
          <div className="w-14 h-14 rounded-2xl bg-[#fa243c]/12 text-[#fa243c] flex items-center justify-center mb-3">
            <ListMusic className="w-7 h-7" />
          </div>
          <div className="text-[15px] font-semibold">No Playlists Yet</div>
          <p className="text-[12.5px] opacity-60 mt-1 max-w-sm">
            Create custom playlists from your library. They stay saved in your browser.
          </p>
          <button
            type="button"
            onClick={() => setNewPlaylistModalOpen(true)}
            className="mt-4 px-4 py-1.5 rounded-full bg-[#fa243c] text-white text-[12.5px] font-semibold"
          >
            Create Your First Playlist
          </button>
        </div>
      ) : (
        <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-4 gap-5">
          {playlists.map((pl) => (
            <div key={pl.id} className="group flex flex-col gap-2 min-w-0">
              <div className="relative aspect-square rounded-[14px] overflow-hidden shadow-md border border-black/8 dark:border-white/10">
                <button
                  type="button"
                  onClick={() => openPlaylist(pl.id)}
                  aria-label={`Open playlist ${pl.name}`}
                  className="w-full h-full block"
                >
                  <PlaylistArtwork
                    tracks={pl.tracks}
                    title={pl.name}
                    className="w-full h-full rounded-[14px]"
                  />
                </button>
                {pl.tracks.length > 0 && (
                  <button
                    type="button"
                    onClick={() => playPlaylist(pl)}
                    aria-label={`Play ${pl.name}`}
                    className="opacity-0 group-hover:opacity-100 focus-visible:opacity-100 transition-all absolute bottom-2.5 right-2.5 w-9 h-9 rounded-full bg-[#fa243c] text-white shadow-lg flex items-center justify-center hover:scale-105"
                  >
                    <Play className="w-4 h-4 fill-current ml-0.5" />
                  </button>
                )}
              </div>

              <div className="flex items-start justify-between gap-1 min-w-0">
                <button
                  type="button"
                  onClick={() => openPlaylist(pl.id)}
                  className="min-w-0 text-left flex-1"
                >
                  <div className="text-[13px] font-semibold truncate hover:underline">
                    {pl.name}
                  </div>
                  <div className="text-[11.5px] opacity-60">
                    {pl.trackCount} {pl.trackCount === 1 ? "song" : "songs"}
                  </div>
                </button>
                <button
                  type="button"
                  onClick={() => deletePlaylist(pl.id)}
                  aria-label={`Delete playlist ${pl.name}`}
                  className="opacity-0 group-hover:opacity-75 hover:!opacity-100 p-1 rounded hover:text-[#ff3b30]"
                >
                  <Trash2 className="w-3.5 h-3.5" />
                </button>
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}

export function PlaylistDetailView() {
  const selectedPlaylistId = useMusicStore((s) => s.selectedPlaylistId);
  const setActiveView = useMusicStore((s) => s.setActiveView);
  const favorites = useMusicStore((s) => s.favorites);
  const toggleFavorite = useMusicStore((s) => s.toggleFavorite);

  const { songs } = useMusicLibrary();
  const {
    playlists,
    renamePlaylist,
    deletePlaylist,
    addSongToPlaylist,
    removeSongFromPlaylist,
    reorderPlaylistSongs,
    playPlaylist,
  } = usePlaylists();
  const { currentTrack, isPlaying, playTrack, togglePlayPause } = useAudioPlayback();

  const [editingName, setEditingName] = useState(false);
  const [draftName, setDraftName] = useState("");
  const [showAddSongs, setShowAddSongs] = useState(false);
  const [dragIndex, setDragIndex] = useState(null);

  const playlist = playlists.find((p) => p.id === selectedPlaylistId) || null;

  if (!playlist) {
    return (
      <div className="p-6">
        <button
          type="button"
          onClick={() => setActiveView(MUSIC_VIEWS.PLAYLISTS)}
          className="inline-flex items-center gap-1.5 text-[12.5px] font-medium text-[#fa243c]"
        >
          <ArrowLeft className="w-4 h-4" />
          <span>Back to Playlists</span>
        </button>
        <p className="mt-4 text-[13px] opacity-65">Playlist not found.</p>
      </div>
    );
  }

  const availableSongsToAdd = songs.filter((s) => !playlist.songIds.includes(s.id));

  return (
    <div className="p-4 sm:p-6 space-y-6 pb-10">
      <button
        type="button"
        onClick={() => setActiveView(MUSIC_VIEWS.PLAYLISTS)}
        className="inline-flex items-center gap-1.5 text-[12.5px] font-medium text-[#fa243c] hover:underline"
      >
        <ArrowLeft className="w-4 h-4" />
        <span>All Playlists</span>
      </button>

      {/* Playlist Header */}
      <div className="flex flex-col sm:flex-row items-center sm:items-end gap-5 pb-5 border-b border-[var(--os-separator)]">
        <PlaylistArtwork
          tracks={playlist.tracks}
          title={playlist.name}
          className="w-36 h-36 sm:w-44 sm:h-44 rounded-[16px] shadow-2xl border border-black/10 dark:border-white/15"
        />

        <div className="text-center sm:text-left min-w-0 flex-1">
          <div className="text-[11px] font-semibold uppercase tracking-widest opacity-55">
            Playlist
          </div>

          {editingName ? (
            <form
              onSubmit={(e) => {
                e.preventDefault();
                renamePlaylist(playlist.id, draftName);
                setEditingName(false);
              }}
              className="flex items-center gap-2 mt-1 justify-center sm:justify-start"
            >
              <input
                type="text"
                autoFocus
                value={draftName}
                onChange={(e) => setDraftName(e.target.value)}
                className="h-9 px-3 rounded-[9px] bg-black/[0.06] dark:bg-white/[0.1] border border-[var(--os-separator)] text-[18px] font-bold outline-none focus:ring-2 focus:ring-[#fa243c]"
              />
              <button
                type="submit"
                aria-label="Save playlist name"
                className="p-2 rounded-full bg-[#fa243c] text-white"
              >
                <Check className="w-4 h-4" />
              </button>
            </form>
          ) : (
            <div className="flex items-center justify-center sm:justify-start gap-2 mt-0.5">
              <h1 className="text-[22px] sm:text-[28px] font-bold tracking-tight truncate">
                {playlist.name}
              </h1>
              <button
                type="button"
                onClick={() => {
                  setDraftName(playlist.name);
                  setEditingName(true);
                }}
                aria-label="Rename playlist"
                className="p-1.5 rounded-full opacity-55 hover:opacity-100 hover:bg-black/8 dark:hover:bg-white/10"
              >
                <Pencil className="w-3.5 h-3.5" />
              </button>
            </div>
          )}

          {playlist.description && (
            <p className="text-[12.5px] opacity-70 mt-1">{playlist.description}</p>
          )}

          <div className="text-[12px] opacity-60 mt-1">
            {playlist.trackCount} {playlist.trackCount === 1 ? "song" : "songs"} ·{" "}
            {formatTotalDuration(playlist.totalDuration)}
          </div>

          <div className="flex flex-wrap items-center justify-center sm:justify-start gap-2 mt-4">
            <button
              type="button"
              disabled={playlist.tracks.length === 0}
              onClick={() => playPlaylist(playlist, { shuffle: false })}
              className="px-4 py-1.5 rounded-full bg-[#fa243c] hover:bg-[#ff364d] text-white text-[12px] font-semibold inline-flex items-center gap-1.5 disabled:opacity-45"
            >
              <Play className="w-3.5 h-3.5 fill-current" />
              <span>Play</span>
            </button>
            <button
              type="button"
              disabled={playlist.tracks.length === 0}
              onClick={() => playPlaylist(playlist, { shuffle: true })}
              className="px-4 py-1.5 rounded-full bg-black/[0.06] dark:bg-white/[0.1] hover:bg-black/[0.12] dark:hover:bg-white/[0.16] text-[12px] font-semibold inline-flex items-center gap-1.5 disabled:opacity-45"
            >
              <Shuffle className="w-3.5 h-3.5" />
              <span>Shuffle</span>
            </button>
            <button
              type="button"
              onClick={() => setShowAddSongs((v) => !v)}
              className="px-3.5 py-1.5 rounded-full bg-black/[0.06] dark:bg-white/[0.1] hover:bg-black/[0.12] dark:hover:bg-white/[0.16] text-[12px] font-semibold inline-flex items-center gap-1.5"
            >
              <Plus className="w-3.5 h-3.5" />
              <span>Add Songs</span>
            </button>
            <button
              type="button"
              onClick={() => deletePlaylist(playlist.id)}
              className="px-3 py-1.5 rounded-full text-[#ff3b30] hover:bg-[#ff3b30]/12 text-[12px] font-medium inline-flex items-center gap-1"
            >
              <Trash2 className="w-3.5 h-3.5" />
              <span>Delete</span>
            </button>
          </div>
        </div>
      </div>

      {/* Add Songs Picker */}
      {showAddSongs && (
        <div className="rounded-[14px] border border-[var(--os-separator)] bg-black/[0.03] dark:bg-white/[0.04] p-3.5 space-y-2.5">
          <div className="flex items-center justify-between">
            <span className="text-[12.5px] font-semibold">Add Songs from Library</span>
            <button
              type="button"
              onClick={() => setShowAddSongs(false)}
              className="text-[11.5px] opacity-65 hover:opacity-100"
            >
              Done
            </button>
          </div>
          {availableSongsToAdd.length === 0 ? (
            <p className="text-[12px] opacity-60">All library songs are already in this playlist.</p>
          ) : (
            <div className="max-h-52 overflow-y-auto os-scroll divide-y divide-[var(--os-separator)]/50">
              {availableSongsToAdd.map((song) => (
                <div key={song.id} className="flex items-center justify-between gap-3 py-1.5">
                  <div className="flex items-center gap-2.5 min-w-0">
                    <ArtworkCover
                      src={song.cover}
                      title={song.title}
                      palette={song.palette}
                      className="w-8 h-8 rounded-[6px]"
                      iconClassName="w-3.5 h-3.5"
                    />
                    <div className="min-w-0">
                      <div className="text-[12.5px] font-medium truncate">{song.title}</div>
                      <div className="text-[11px] opacity-60 truncate">{song.artist}</div>
                    </div>
                  </div>
                  <button
                    type="button"
                    onClick={() => addSongToPlaylist(playlist.id, song.id)}
                    className="px-2.5 py-1 rounded-full bg-[#fa243c]/14 text-[#fa243c] hover:bg-[#fa243c] hover:text-white text-[11px] font-semibold shrink-0"
                  >
                    + Add
                  </button>
                </div>
              ))}
            </div>
          )}
        </div>
      )}

      {/* Track List with Reorder & Remove */}
      {playlist.tracks.length === 0 ? (
        <div className="py-12 text-center">
          <p className="text-[13.5px] font-medium opacity-70">This playlist is empty.</p>
          <button
            type="button"
            onClick={() => setShowAddSongs(true)}
            className="mt-3 px-4 py-1.5 rounded-full bg-[#fa243c] text-white text-[12px] font-semibold"
          >
            Add Songs
          </button>
        </div>
      ) : (
        <div className="divide-y divide-[var(--os-separator)]/60">
          {playlist.tracks.map((song, idx) => {
            const isCurrent = currentTrack?.id === song.id;
            const isFav = favorites.includes(song.id);

            return (
              <div
                key={`${song.id}-${idx}`}
                draggable
                onDragStart={() => setDragIndex(idx)}
                onDragOver={(e) => e.preventDefault()}
                onDrop={() => {
                  if (dragIndex !== null && dragIndex !== idx) {
                    reorderPlaylistSongs(playlist.id, dragIndex, idx);
                  }
                  setDragIndex(null);
                }}
                onClick={() =>
                  isCurrent
                    ? togglePlayPause()
                    : playTrack(song.id, playlist.tracks, {
                        type: "playlist",
                        id: playlist.id,
                        label: playlist.name,
                      })
                }
                className={`group flex items-center justify-between gap-3 px-2.5 py-2 rounded-[10px] cursor-pointer transition-colors ${
                  isCurrent
                    ? "bg-[#fa243c]/10"
                    : "hover:bg-black/[0.045] dark:hover:bg-white/[0.055]"
                }`}
              >
                <div className="flex items-center gap-2.5 min-w-0">
                  <span
                    aria-hidden="true"
                    className="opacity-30 group-hover:opacity-70 cursor-grab shrink-0"
                  >
                    <GripVertical className="w-3.5 h-3.5" />
                  </span>

                  <div className="relative shrink-0">
                    <ArtworkCover
                      src={song.cover}
                      title={song.title}
                      palette={song.palette}
                      className="w-10 h-10 rounded-[7px]"
                      iconClassName="w-4 h-4"
                    />
                    <span
                      className={`absolute inset-0 rounded-[7px] bg-black/45 flex items-center justify-center text-white transition-opacity ${
                        isCurrent ? "opacity-100" : "opacity-0 group-hover:opacity-100"
                      }`}
                    >
                      {isCurrent && isPlaying ? (
                        <Pause className="w-3.5 h-3.5 fill-current" />
                      ) : (
                        <Play className="w-3.5 h-3.5 fill-current ml-0.5" />
                      )}
                    </span>
                  </div>

                  <div className="min-w-0">
                    <div
                      className={`text-[13px] font-semibold truncate ${
                        isCurrent ? "text-[#fa243c]" : ""
                      }`}
                    >
                      {song.title}
                    </div>
                    <div className="text-[11.5px] opacity-60 truncate">
                      {song.artist} · {song.album}
                    </div>
                  </div>
                </div>

                <div className="flex items-center gap-1 shrink-0">
                  <button
                    type="button"
                    disabled={idx === 0}
                    onClick={(e) => {
                      e.stopPropagation();
                      reorderPlaylistSongs(playlist.id, idx, idx - 1);
                    }}
                    aria-label="Move up"
                    className="opacity-0 group-hover:opacity-70 hover:!opacity-100 disabled:opacity-15 p-1 rounded"
                  >
                    <ArrowUp className="w-3.5 h-3.5" />
                  </button>
                  <button
                    type="button"
                    disabled={idx === playlist.tracks.length - 1}
                    onClick={(e) => {
                      e.stopPropagation();
                      reorderPlaylistSongs(playlist.id, idx, idx + 1);
                    }}
                    aria-label="Move down"
                    className="opacity-0 group-hover:opacity-70 hover:!opacity-100 disabled:opacity-15 p-1 rounded"
                  >
                    <ArrowDown className="w-3.5 h-3.5" />
                  </button>
                  <button
                    type="button"
                    onClick={(e) => {
                      e.stopPropagation();
                      toggleFavorite(song.id);
                    }}
                    aria-label={isFav ? "Unfavorite" : "Favorite"}
                    className={`p-1.5 rounded-full ${
                      isFav ? "text-[#fa243c]" : "opacity-40 hover:opacity-100"
                    }`}
                  >
                    <Heart className={`w-3.5 h-3.5 ${isFav ? "fill-current" : ""}`} />
                  </button>
                  <span className="text-[11.5px] opacity-55 tabular-nums w-10 text-right hidden sm:inline">
                    {formatDuration(song.duration)}
                  </span>
                  <button
                    type="button"
                    onClick={(e) => {
                      e.stopPropagation();
                      removeSongFromPlaylist(playlist.id, song.id);
                    }}
                    aria-label={`Remove ${song.title} from playlist`}
                    className="p-1.5 rounded-full opacity-55 hover:opacity-100 hover:text-[#ff3b30]"
                  >
                    <X className="w-3.5 h-3.5" />
                  </button>
                </div>
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
}
