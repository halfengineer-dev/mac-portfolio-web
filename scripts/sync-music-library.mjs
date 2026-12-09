import { scanAndBuildMusicLibrary } from "./musicLibraryScanner.js";

const manifest = scanAndBuildMusicLibrary(process.cwd(), { write: true });
console.log(
  `[music:sync] Synced ${manifest.songs.length} track(s) to public/music/music-library.json`
);
