# Wallpapers Library Directory

Drop custom wallpapers into this folder (`public/wallpapers/`) and they will automatically appear in **System Settings → Wallpaper** without editing any React or JavaScript code.

## Supported Formats

- **Static images** (`.jpg`, `.jpeg`, `.png`, `.webp`, `.avif`, `.svg`):
  Place any image file directly in `public/wallpapers/` (for example `public/wallpapers/Mountain Dawn.webp`).
- **Dynamic wallpaper folders**:
  Place a subfolder containing a `manifest.json` and its scene images (such as `am-pm/`, `riverside/`, or `hogwarts-creatures/`), or a subfolder with multiple time-named images (`morning.webp`, `day.webp`, `evening.webp`, `night.webp`).
- **macOS Dynamic `.heic` files**:
  Running `npm run wallpapers:sync` (or `npm run dev` / `npm run build`) automatically extracts `.heic` frames into optimized WebP assets inside `public/wallpapers/<name>/` so the browser never downloads `.heic` files directly.
