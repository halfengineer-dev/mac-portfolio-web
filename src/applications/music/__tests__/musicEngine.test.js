/* global process, Buffer */
import assert from "node:assert/strict";
import fs from "node:fs";
import os from "node:os";
import path from "node:path";
import test from "node:test";

import { scanAndBuildMusicLibrary } from "../../../../scripts/musicLibraryScanner.js";
import {
  findActiveLyricIndex,
  getFallbackCoverPalette,
  normalizeSongEntry,
  parseLrc,
} from "../services/metadataService.js";
import {
  filterAndSortSongs,
  groupAlbums,
  groupArtists,
  groupGenres,
  parseMusicLibraryManifest,
} from "../services/musicLibrary.js";
import { useMusicStore } from "../store/musicStore.js";

test("normalizeSongEntry handles missing metadata, missing cover, and invalid values safely", () => {
  assert.equal(normalizeSongEntry(null), null);
  assert.equal(normalizeSongEntry([]), null);

  const minimal = normalizeSongEntry({ src: "/music/songs/my-track_01.mp3" }, 0);
  assert.equal(minimal.title, "My Track 01");
  assert.equal(minimal.artist, "Unknown Artist");
  assert.equal(minimal.album, "Unknown Album");
  assert.equal(minimal.genre, "Music");
  assert.equal(minimal.year, null);
  assert.equal(minimal.duration, null);
  assert.equal(minimal.cover, null);
  assert.equal(minimal.hasValidSrc, true);
  assert.ok(minimal.palette.gradient.includes("linear-gradient"));

  const missingSrc = normalizeSongEntry({ title: "Broken Track" }, 1);
  assert.equal(missingSrc.hasValidSrc, false);

  const p1 = getFallbackCoverPalette("seed-a");
  const p2 = getFallbackCoverPalette("seed-a");
  assert.equal(p1.gradient, p2.gradient);
});

test("parseLrc and findActiveLyricIndex synchronize timestamps accurately", () => {
  const sample = `
[ti:Midnight Horizon]
[ar:Sourav Dubey]
[offset:500]
[00:01.00] First line
[00:05.50][00:15.00] Repeated chorus
[00:10.00] Bridge line
`;
  const parsed = parseLrc(sample);
  assert.equal(parsed.metadata.ti, "Midnight Horizon");
  assert.equal(parsed.lines.length, 4);
  assert.equal(parsed.lines[0].time, 1.5);
  assert.equal(parsed.lines[0].text, "First line");
  assert.equal(parsed.lines[2].text, "Bridge line");
  assert.equal(parsed.lines[3].time, 15.5);

  assert.equal(findActiveLyricIndex(parsed.lines, 0.5), -1);
  assert.equal(findActiveLyricIndex(parsed.lines, 2.0), 0);
  assert.equal(findActiveLyricIndex(parsed.lines, 6.2), 1);
  assert.equal(findActiveLyricIndex(parsed.lines, 12.0), 2);
  assert.equal(findActiveLyricIndex(parsed.lines, 16.0), 3);
});

test("parseMusicLibraryManifest, grouping, filtering, and sorting work deterministically", () => {
  const manifest = {
    songs: [
      {
        id: "a",
        title: "Alpha",
        artist: "Sourav",
        album: "Tahoe",
        genre: "Ambient",
        year: 2026,
        duration: 120,
        src: "/music/songs/alpha.mp3",
        cover: "/music/covers/alpha.jpg",
      },
      {
        id: "a", // duplicate id should be deduplicated
        title: "Beta",
        artist: "Sourav",
        album: "Tahoe",
        genre: "Ambient",
        year: 2026,
        duration: 90,
        src: "/music/songs/beta.mp3",
      },
      {
        id: "c",
        title: "Gamma",
        artist: "Echo",
        album: "Focus",
        genre: "Lo-Fi",
        duration: 180,
        src: "/music/songs/gamma.mp3",
      },
      "invalid-entry",
    ],
  };

  const { songs, warnings } = parseMusicLibraryManifest(manifest);
  assert.equal(songs.length, 3);
  assert.equal(warnings.length, 1);
  assert.equal(songs[1].id, "a-2");

  const albums = groupAlbums(songs);
  assert.equal(albums.length, 2);
  const tahoe = albums.find((a) => a.title === "Tahoe");
  assert.equal(tahoe.tracks.length, 2);
  assert.equal(tahoe.totalDuration, 210);
  assert.equal(tahoe.cover, "/music/covers/alpha.jpg");

  const artists = groupArtists(songs);
  assert.equal(artists.length, 2);

  const genres = groupGenres(songs);
  assert.equal(genres.length, 2);

  const filtered = filterAndSortSongs(songs, { query: "echo", sortBy: "title", sortDir: "asc" });
  assert.equal(filtered.length, 1);
  assert.equal(filtered[0].title, "Gamma");

  const sortedDur = filterAndSortSongs(songs, { sortBy: "duration", sortDir: "asc" });
  assert.deepEqual(
    sortedDur.map((s) => s.title),
    ["Beta", "Alpha", "Gamma"]
  );
});

test("musicStore handles playlists, favorites, queue, shuffle, repeat, and 3-second previous rule", async () => {
  const { songs } = parseMusicLibraryManifest({
    songs: [
      { id: "s1", title: "One", artist: "A", album: "X", duration: 30, src: "/music/songs/1.mp3" },
      { id: "s2", title: "Two", artist: "A", album: "X", duration: 30, src: "/music/songs/2.mp3" },
      { id: "s3", title: "Three", artist: "B", album: "Y", duration: 30, src: "/music/songs/3.mp3" },
    ],
  });

  useMusicStore.setState({
    songs,
    songsById: Object.fromEntries(songs.map((s) => [s.id, s])),
    queueIds: ["s1", "s2", "s3"],
    queueIndex: 0,
    currentTrackId: "s1",
    currentTime: 0,
    shuffle: false,
    repeatMode: "off",
    favorites: [],
    playlists: [],
    playHistoryIds: [],
    shufflePlayedIds: ["s1"],
  });

  const store = useMusicStore.getState();

  // Favorites
  store.toggleFavorite("s1");
  assert.deepEqual(useMusicStore.getState().favorites, ["s1"]);
  store.toggleFavorite("s1");
  assert.deepEqual(useMusicStore.getState().favorites, []);

  // Playlists CRUD
  const pl = store.createPlaylist("Focus Mix", ["s1", "s2"]);
  assert.equal(useMusicStore.getState().playlists.length, 1);
  store.addSongToPlaylist(pl.id, "s3");
  store.reorderPlaylistSongs(pl.id, 0, 2);
  assert.deepEqual(useMusicStore.getState().playlists[0].songIds, ["s2", "s3", "s1"]);
  store.renamePlaylist(pl.id, "Deep Focus");
  assert.equal(useMusicStore.getState().playlists[0].name, "Deep Focus");
  store.removeSongFromPlaylist(pl.id, "s3");
  assert.deepEqual(useMusicStore.getState().playlists[0].songIds, ["s2", "s1"]);
  store.deletePlaylist(pl.id);
  assert.equal(useMusicStore.getState().playlists.length, 0);

  // Queue operations
  store.playNextInQueue("s3");
  assert.deepEqual(useMusicStore.getState().queueIds, ["s1", "s3", "s2", "s3"]);
  store.removeFromQueue(3);
  assert.deepEqual(useMusicStore.getState().queueIds, ["s1", "s3", "s2"]);
  store.reorderQueue(2, 1);
  assert.deepEqual(useMusicStore.getState().queueIds, ["s1", "s2", "s3"]);

  // Previous > 3 seconds restarts current track
  useMusicStore.setState({ currentTrackId: "s2", queueIndex: 1, currentTime: 8.5, isPlaying: true });
  await useMusicStore.getState().previousTrack();
  assert.equal(useMusicStore.getState().currentTrackId, "s2");
  assert.equal(useMusicStore.getState().currentTime, 0);

  // Previous <= 3 seconds moves to previous track
  useMusicStore.setState({ currentTrackId: "s2", queueIndex: 1, currentTime: 1.5, isPlaying: true });
  await useMusicStore.getState().previousTrack();
  assert.equal(useMusicStore.getState().currentTrackId, "s1");

  // Repeat One on autoAdvance stays on current track
  useMusicStore.setState({ repeatMode: "one", currentTrackId: "s1", queueIndex: 0, currentTime: 29 });
  await useMusicStore.getState().nextTrack(true);
  assert.equal(useMusicStore.getState().currentTrackId, "s1");
  assert.equal(useMusicStore.getState().currentTime, 0);

  // Shuffle visits all tracks before repeating
  useMusicStore.setState({
    shuffle: true,
    repeatMode: "off",
    currentTrackId: "s1",
    queueIndex: 0,
    shufflePlayedIds: ["s1"],
  });
  await useMusicStore.getState().nextTrack(false);
  const second = useMusicStore.getState().currentTrackId;
  assert.ok(second === "s2" || second === "s3");
  await useMusicStore.getState().nextTrack(false);
  const third = useMusicStore.getState().currentTrackId;
  assert.ok((third === "s2" || third === "s3") && third !== second);
});

test("scanAndBuildMusicLibrary discovers real project tracks and preserves manual overrides", () => {
  const realManifest = scanAndBuildMusicLibrary(process.cwd(), { write: false });
  assert.ok(realManifest.songs.length >= 4);
  assert.ok(realManifest.songs.some((s) => s.title === "Midnight Horizon" && s.lyrics));
  assert.ok(realManifest.songs.some((s) => s.title === "Orbital Drift" && s.cover === null));

  // Verify manual overrides in a temporary directory
  const tmpDir = fs.mkdtempSync(path.join(os.tmpdir(), "music-scan-"));
  try {
    const songsDir = path.join(tmpDir, "public", "music", "songs");
    fs.mkdirSync(songsDir, { recursive: true });
    // Minimal dummy file to represent a dropped audio track
    fs.writeFileSync(path.join(songsDir, "custom-demo.mp3"), Buffer.from("ID3\x03\x00\x00\x00\x00\x00\x00"));
    fs.writeFileSync(
      path.join(tmpDir, "public", "music", "music-library.json"),
      JSON.stringify({
        songs: [
          {
            id: "manual-1",
            src: "/music/songs/custom-demo.mp3",
            title: "Manual Override Title",
            artist: "Custom Artist",
            favorite: true,
          },
        ],
      })
    );

    const scanned = scanAndBuildMusicLibrary(tmpDir, { write: false });
    assert.equal(scanned.songs.length, 1);
    assert.equal(scanned.songs[0].id, "manual-1");
    assert.equal(scanned.songs[0].title, "Manual Override Title");
    assert.equal(scanned.songs[0].artist, "Custom Artist");
    assert.equal(scanned.songs[0].favorite, true);
  } finally {
    fs.rmSync(tmpDir, { recursive: true, force: true });
  }
});
