import React, { useRef, useState } from "react";
import {
  ArrowDown,
  ArrowUp,
  ListMusic,
  Loader2,
  Music,
  Pause,
  Play,
  Plus,
  Save,
  Trash2,
  Upload,
} from "lucide-react";
import { adminApi } from "../../services/cmsClient";
import type { MusicPlaylist, MusicTrack } from "../../types/cms";
import {
  AdminCard,
  ConfirmModal,
  FieldLabel,
  StatusBadge,
  ToggleSwitch,
  dangerBtnClass,
  inputClass,
  primaryBtnClass,
  secondaryBtnClass,
} from "../components/AdminPrimitives";

export default function MusicSection({
  songs,
  playlists,
  onSaved,
  onToast,
}: {
  songs: MusicTrack[];
  playlists: MusicPlaylist[];
  onSaved: () => Promise<void>;
  onToast: (type: "success" | "error" | "info", msg: string) => void;
}) {
  const [audioFile, setAudioFile] = useState<File | null>(null);
  const [coverFile, setCoverFile] = useState<File | null>(null);
  const [title, setTitle] = useState("");
  const [artist, setArtist] = useState("");
  const [album, setAlbum] = useState("");
  const [genre, setGenre] = useState("");
  const [uploading, setUploading] = useState(false);
  const [progress, setProgress] = useState(0);

  const [editingTrack, setEditingTrack] = useState<MusicTrack | null>(null);
  const [editingPlaylist, setEditingPlaylist] = useState<Partial<MusicPlaylist> | null>(null);
  const [playingId, setPlayingId] = useState<string | null>(null);
  const [deleteTarget, setDeleteTarget] = useState<{ kind: "track" | "playlist"; id: string; label: string } | null>(null);
  const [saving, setSaving] = useState(false);
  const audioRef = useRef<HTMLAudioElement | null>(null);

  const togglePreview = (track: MusicTrack) => {
    const el = audioRef.current;
    if (!el) return;
    if (playingId === track.id) {
      el.pause();
      setPlayingId(null);
      return;
    }
    el.src = encodeURI(track.src);
    el.play().catch(() => onToast("error", "Browser could not play this audio file."));
    setPlayingId(track.id);
  };

  const handleUpload = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!audioFile) {
      onToast("error", "Please select an audio file (MP3, M4A, AAC, OGG, or WAV).");
      return;
    }
    setUploading(true);
    setProgress(0);
    try {
      const fd = new FormData();
      fd.append("audio", audioFile);
      if (coverFile) fd.append("cover", coverFile);
      if (title.trim()) fd.append("title", title.trim());
      if (artist.trim()) fd.append("artist", artist.trim());
      if (album.trim()) fd.append("album", album.trim());
      if (genre.trim()) fd.append("genre", genre.trim());
      await adminApi.uploadMusicTrack(fd, setProgress);
      setAudioFile(null);
      setCoverFile(null);
      setTitle("");
      setArtist("");
      setAlbum("");
      setGenre("");
      await onSaved();
      onToast("success", "Audio track uploaded to Music Library.");
    } catch (err) {
      onToast("error", err instanceof Error ? err.message : "Upload failed.");
    } finally {
      setUploading(false);
      setProgress(0);
    }
  };

  const handleSaveTrack = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!editingTrack) return;
    setSaving(true);
    try {
      await adminApi.updateMusicTrack(editingTrack.id, editingTrack);
      setEditingTrack(null);
      await onSaved();
      onToast("success", "Track metadata updated.");
    } catch (err) {
      onToast("error", err instanceof Error ? err.message : "Update failed.");
    } finally {
      setSaving(false);
    }
  };

  const handleSavePlaylist = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!editingPlaylist?.name?.trim()) return;
    setSaving(true);
    try {
      await adminApi.savePlaylist(editingPlaylist);
      setEditingPlaylist(null);
      await onSaved();
      onToast("success", "Playlist saved.");
    } catch (err) {
      onToast("error", err instanceof Error ? err.message : "Failed to save playlist.");
    } finally {
      setSaving(false);
    }
  };

  const moveTrack = async (idx: number, dir: -1 | 1) => {
    const nextIdx = idx + dir;
    if (nextIdx < 0 || nextIdx >= songs.length) return;
    const ids = songs.map((s) => s.id);
    const [m] = ids.splice(idx, 1);
    ids.splice(nextIdx, 0, m);
    await adminApi.reorderMusicTracks(ids);
    await onSaved();
  };

  const handleConfirmDelete = async () => {
    if (!deleteTarget) return;
    setSaving(true);
    try {
      if (deleteTarget.kind === "track") await adminApi.deleteMusicTrack(deleteTarget.id);
      else await adminApi.deletePlaylist(deleteTarget.id);
      setDeleteTarget(null);
      await onSaved();
      onToast("success", `Deleted "${deleteTarget.label}".`);
    } catch (err) {
      onToast("error", err instanceof Error ? err.message : "Delete failed.");
    } finally {
      setSaving(false);
    }
  };

  return (
    <div className="space-y-6">
      <audio ref={audioRef} onEnded={() => setPlayingId(null)} className="hidden" />

      {/* Upload New Song */}
      <form onSubmit={handleUpload}>
        <AdminCard
          title="Upload Music Track"
          subtitle="Supports MP3, M4A/AAC, OGG, WAV, FLAC (max 50 MB) with optional cover artwork"
        >
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            <FieldLabel label="Audio File" required>
              <input
                type="file"
                accept=".mp3,.m4a,.aac,.ogg,.wav,.flac,.webm,audio/*"
                onChange={(e) => setAudioFile(e.target.files?.[0] || null)}
                className={inputClass}
              />
            </FieldLabel>
            <FieldLabel label="Cover Artwork (optional)">
              <input
                type="file"
                accept="image/jpeg,image/png,image/webp,image/avif"
                onChange={(e) => setCoverFile(e.target.files?.[0] || null)}
                className={inputClass}
              />
            </FieldLabel>
            <FieldLabel label="Song Title" hint="Auto-detected from ID3 tags if blank">
              <input type="text" value={title} onChange={(e) => setTitle(e.target.value)} className={inputClass} />
            </FieldLabel>
            <FieldLabel label="Artist">
              <input type="text" value={artist} onChange={(e) => setArtist(e.target.value)} className={inputClass} />
            </FieldLabel>
            <FieldLabel label="Album">
              <input type="text" value={album} onChange={(e) => setAlbum(e.target.value)} className={inputClass} />
            </FieldLabel>
            <FieldLabel label="Genre">
              <input type="text" value={genre} onChange={(e) => setGenre(e.target.value)} className={inputClass} />
            </FieldLabel>
          </div>
          <div className="mt-4 flex justify-end">
            <button type="submit" disabled={!audioFile || uploading} className={primaryBtnClass}>
              {uploading ? <Loader2 className="w-3.5 h-3.5 animate-spin" /> : <Upload className="w-3.5 h-3.5" />}
              <span>{uploading ? `Uploading ${progress}%...` : "Upload Song"}</span>
            </button>
          </div>
        </AdminCard>
      </form>

      {/* Tracks List */}
      <AdminCard title="Music Library Tracks" subtitle="Preview playback, edit metadata, reorder, or toggle visibility">
        <div className="divide-y divide-[var(--os-separator)] border border-[var(--os-separator)] rounded-[12px] overflow-hidden">
          {songs.map((track, idx) => (
            <div
              key={track.id}
              className="p-3.5 flex flex-col sm:flex-row sm:items-center justify-between gap-3 bg-[var(--surface-primary)]"
            >
              <div className="flex items-center gap-3 min-w-0">
                <button
                  type="button"
                  onClick={() => togglePreview(track)}
                  className="w-9 h-9 rounded-full bg-[var(--accent-primary)]/12 text-[var(--accent-primary)] flex items-center justify-center shrink-0 cursor-pointer"
                  aria-label={playingId === track.id ? "Pause preview" : "Play preview"}
                >
                  {playingId === track.id ? <Pause className="w-4 h-4" /> : <Play className="w-4 h-4" />}
                </button>
                {track.cover ? (
                  <img src={track.cover} alt="" className="w-10 h-10 rounded-[8px] object-cover shrink-0" />
                ) : (
                  <div className="w-10 h-10 rounded-[8px] bg-black/10 flex items-center justify-center shrink-0">
                    <Music className="w-4 h-4 opacity-50" />
                  </div>
                )}
                <div className="min-w-0">
                  <div className="flex items-center gap-2">
                    <span className="text-[13.5px] font-semibold truncate">{track.title}</span>
                    {!track.visible && <StatusBadge>Hidden</StatusBadge>}
                  </div>
                  <div className="text-[11.5px] text-[var(--text-secondary)] truncate">
                    {track.artist} · {track.album} · {track.genre}
                    {track.duration ? ` · ${Math.round(track.duration)}s` : ""}
                  </div>
                </div>
              </div>
              <div className="flex items-center gap-1.5 shrink-0">
                <button type="button" disabled={idx === 0} onClick={() => moveTrack(idx, -1)} className={secondaryBtnClass}>
                  <ArrowUp className="w-3.5 h-3.5" />
                </button>
                <button type="button" disabled={idx === songs.length - 1} onClick={() => moveTrack(idx, 1)} className={secondaryBtnClass}>
                  <ArrowDown className="w-3.5 h-3.5" />
                </button>
                <button type="button" onClick={() => setEditingTrack(track)} className={secondaryBtnClass}>
                  Edit
                </button>
                <button
                  type="button"
                  onClick={() => setDeleteTarget({ kind: "track", id: track.id, label: track.title })}
                  className={dangerBtnClass}
                >
                  <Trash2 className="w-3.5 h-3.5" />
                </button>
              </div>
            </div>
          ))}
        </div>
      </AdminCard>

      {editingTrack && (
        <form onSubmit={handleSaveTrack}>
          <AdminCard
            title={`Edit Track — ${editingTrack.title}`}
            actions={
              <button type="button" onClick={() => setEditingTrack(null)} className={secondaryBtnClass}>
                Cancel
              </button>
            }
          >
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              <FieldLabel label="Title">
                <input
                  type="text"
                  value={editingTrack.title}
                  onChange={(e) => setEditingTrack({ ...editingTrack, title: e.target.value })}
                  className={inputClass}
                />
              </FieldLabel>
              <FieldLabel label="Artist">
                <input
                  type="text"
                  value={editingTrack.artist}
                  onChange={(e) => setEditingTrack({ ...editingTrack, artist: e.target.value })}
                  className={inputClass}
                />
              </FieldLabel>
              <FieldLabel label="Album">
                <input
                  type="text"
                  value={editingTrack.album}
                  onChange={(e) => setEditingTrack({ ...editingTrack, album: e.target.value })}
                  className={inputClass}
                />
              </FieldLabel>
              <FieldLabel label="Genre">
                <input
                  type="text"
                  value={editingTrack.genre}
                  onChange={(e) => setEditingTrack({ ...editingTrack, genre: e.target.value })}
                  className={inputClass}
                />
              </FieldLabel>
            </div>
            <div className="mt-4 space-y-2">
              <ToggleSwitch
                checked={editingTrack.visible}
                onChange={(visible) => setEditingTrack({ ...editingTrack, visible })}
                label="Visible in Music App"
              />
              <ToggleSwitch
                checked={editingTrack.defaultFavorite}
                onChange={(defaultFavorite) => setEditingTrack({ ...editingTrack, defaultFavorite })}
                label="Default Favorite"
              />
            </div>
            <div className="mt-4 flex justify-end">
              <button type="submit" disabled={saving} className={primaryBtnClass}>
                <Save className="w-3.5 h-3.5" /> Save Track
              </button>
            </div>
          </AdminCard>
        </form>
      )}

      {/* Playlists CRUD */}
      <AdminCard
        title="Curated Playlists"
        subtitle="Create, reorder, and set a default curated playlist for visitors"
        actions={
          <button
            type="button"
            onClick={() =>
              setEditingPlaylist({
                name: "",
                description: "",
                songIds: [],
                isDefault: false,
                visible: true,
              })
            }
            className={primaryBtnClass}
          >
            <Plus className="w-3.5 h-3.5" />
            <span>New Playlist</span>
          </button>
        }
      >
        <div className="space-y-2.5">
          {playlists.map((pl) => (
            <div
              key={pl.id}
              className="p-3.5 rounded-[12px] border border-[var(--os-separator)] flex items-center justify-between gap-3"
            >
              <div className="flex items-center gap-3 min-w-0">
                <ListMusic className="w-5 h-5 text-[var(--accent-primary)] shrink-0" />
                <div className="min-w-0">
                  <div className="flex items-center gap-2">
                    <span className="text-[13.5px] font-semibold">{pl.name}</span>
                    {pl.isDefault && <StatusBadge tone="success">Default</StatusBadge>}
                  </div>
                  <div className="text-[11.5px] text-[var(--text-secondary)]">
                    {pl.songIds.length} track{pl.songIds.length === 1 ? "" : "s"} · {pl.description}
                  </div>
                </div>
              </div>
              <div className="flex items-center gap-1.5">
                <button type="button" onClick={() => setEditingPlaylist(pl)} className={secondaryBtnClass}>
                  Edit
                </button>
                <button
                  type="button"
                  onClick={() => setDeleteTarget({ kind: "playlist", id: pl.id, label: pl.name })}
                  className={dangerBtnClass}
                >
                  <Trash2 className="w-3.5 h-3.5" />
                </button>
              </div>
            </div>
          ))}
        </div>
      </AdminCard>

      {editingPlaylist && (
        <form onSubmit={handleSavePlaylist}>
          <AdminCard
            title={editingPlaylist.id ? `Edit Playlist — ${editingPlaylist.name}` : "Create Playlist"}
            actions={
              <button type="button" onClick={() => setEditingPlaylist(null)} className={secondaryBtnClass}>
                Cancel
              </button>
            }
          >
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              <FieldLabel label="Playlist Name" required>
                <input
                  type="text"
                  required
                  value={editingPlaylist.name || ""}
                  onChange={(e) => setEditingPlaylist({ ...editingPlaylist, name: e.target.value })}
                  className={inputClass}
                />
              </FieldLabel>
              <FieldLabel label="Description">
                <input
                  type="text"
                  value={editingPlaylist.description || ""}
                  onChange={(e) => setEditingPlaylist({ ...editingPlaylist, description: e.target.value })}
                  className={inputClass}
                />
              </FieldLabel>
            </div>
            <div className="mt-4">
              <div className="text-[12px] font-medium mb-2">Included Tracks</div>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                {songs.map((s) => {
                  const included = (editingPlaylist.songIds || []).includes(s.id);
                  return (
                    <label
                      key={s.id}
                      className="flex items-center gap-2 p-2 rounded-[9px] border border-[var(--os-separator)] cursor-pointer text-[12.5px]"
                    >
                      <input
                        type="checkbox"
                        checked={included}
                        onChange={(e) => {
                          const cur = editingPlaylist.songIds || [];
                          setEditingPlaylist({
                            ...editingPlaylist,
                            songIds: e.target.checked
                              ? [...cur, s.id]
                              : cur.filter((id) => id !== s.id),
                          });
                        }}
                        className="accent-[var(--accent-primary)]"
                      />
                      <span className="truncate font-medium">{s.title}</span>
                      <span className="text-[11px] text-[var(--text-tertiary)] truncate">{s.artist}</span>
                    </label>
                  );
                })}
              </div>
            </div>
            <div className="mt-4">
              <ToggleSwitch
                checked={Boolean(editingPlaylist.isDefault)}
                onChange={(isDefault) => setEditingPlaylist({ ...editingPlaylist, isDefault })}
                label="Set as Default Portfolio Playlist"
              />
            </div>
            <div className="mt-4 flex justify-end">
              <button type="submit" disabled={saving} className={primaryBtnClass}>
                <Save className="w-3.5 h-3.5" /> Save Playlist
              </button>
            </div>
          </AdminCard>
        </form>
      )}

      <ConfirmModal
        open={Boolean(deleteTarget)}
        title="Confirm Deletion"
        description={`Delete "${deleteTarget?.label}" permanently?`}
        confirmLabel="Delete"
        danger
        loading={saving}
        onCancel={() => setDeleteTarget(null)}
        onConfirm={handleConfirmDelete}
      />
    </div>
  );
}
