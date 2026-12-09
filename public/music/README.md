# Music Library Directory

Add unlimited audio tracks to this directory without editing any React or JavaScript code.

## Folder Layout

- `songs/` — Place `.mp3`, `.wav`, `.m4a`, `.aac`, `.ogg`, `.flac`, or `.webm` files here.
- `covers/` — Optional album artwork matching the song filename, song title, or album name (`.jpg`, `.jpeg`, `.png`, `.webp`).
- `artists/` — Optional artist portraits matching the artist slug (e.g. `sourav-dubey.jpg`).
- `lyrics/` — Optional synchronized `.lrc` lyrics files matching the song filename or title.
- `music-library.json` — Centralized library manifest.

## Automatic Sync & Manual Overrides

- Running `npm run dev` or `npm run build` (or `npm run music:sync`) automatically scans `songs/`, extracts ID3 metadata and audio duration, links matching covers/artists/lyrics, and updates `music-library.json`.
- Any fields you manually edit in `music-library.json` (title, artist, album, genre, year, duration, cover, lyrics, favorite) take precedence over extracted metadata.
- If artwork or metadata is missing, the Music app generates a clean fallback cover and sensible defaults automatically.
