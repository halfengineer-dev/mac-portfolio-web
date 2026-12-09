import { scanAndBuildWallpaperLibrary } from "./wallpaperLibraryScanner.js";

const library = scanAndBuildWallpaperLibrary(process.cwd(), { write: true });
console.log(
  `[wallpapers:sync] Synced ${library.wallpapers.length} wallpaper(s) to public/wallpapers/wallpapers-library.json`
);
