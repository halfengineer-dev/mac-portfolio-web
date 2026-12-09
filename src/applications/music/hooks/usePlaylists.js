import { useMemo } from "react";
import { useMusicStore } from "../store/musicStore.js";

export function usePlaylists() {
  const playlists = useMusicStore((s) => s.playlists);
  const songsById = useMusicStore((s) => s.songsById);
  const createPlaylist = useMusicStore((s) => s.createPlaylist);
  const renamePlaylist = useMusicStore((s) => s.renamePlaylist);
  const deletePlaylist = useMusicStore((s) => s.deletePlaylist);
  const addSongToPlaylist = useMusicStore((s) => s.addSongToPlaylist);
  const removeSongFromPlaylist = useMusicStore((s) => s.removeSongFromPlaylist);
  const reorderPlaylistSongs = useMusicStore((s) => s.reorderPlaylistSongs);
  const playCollection = useMusicStore((s) => s.playCollection);

  const resolvedPlaylists = useMemo(
    () =>
      playlists.map((pl) => {
        const tracks = pl.songIds.map((id) => songsById[id]).filter(Boolean);
        const totalDuration = tracks.reduce((acc, t) => acc + (t.duration || 0), 0);
        return {
          ...pl,
          tracks,
          trackCount: tracks.length,
          totalDuration,
        };
      }),
    [playlists, songsById]
  );

  return {
    playlists: resolvedPlaylists,
    createPlaylist,
    renamePlaylist,
    deletePlaylist,
    addSongToPlaylist,
    removeSongFromPlaylist,
    reorderPlaylistSongs,
    playPlaylist: (playlist, opts = {}) =>
      playCollection(playlist.tracks, {
        ...opts,
        contextMeta: { type: "playlist", id: playlist.id, label: playlist.name },
      }),
  };
}
