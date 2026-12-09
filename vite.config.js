import tailwindcss from "@tailwindcss/vite";
import react from "@vitejs/plugin-react";
import { defineConfig } from "vite";

import { resolve, dirname, extname } from "path";
import { createReadStream, existsSync, statSync } from "fs";
import { fileURLToPath } from "url";
import { attachSafariApiMiddleware } from "./server/safariApi.js";
import { scanAndBuildMusicLibrary } from "./scripts/musicLibraryScanner.js";

const MUSIC_MIME_TYPES = {
  ".json": "application/json; charset=utf-8",
  ".mp3": "audio/mpeg",
  ".wav": "audio/wav",
  ".m4a": "audio/mp4",
  ".aac": "audio/aac",
  ".ogg": "audio/ogg",
  ".flac": "audio/flac",
  ".webm": "audio/webm",
  ".jpg": "image/jpeg",
  ".jpeg": "image/jpeg",
  ".png": "image/png",
  ".webp": "image/webp",
  ".avif": "image/avif",
  ".svg": "image/svg+xml",
  ".lrc": "text/plain; charset=utf-8",
};

function safariBackendPlugin() {
  return {
    name: "safari-backend-api",
    configureServer(server) {
      attachSafariApiMiddleware(server.middlewares);
    },
    configurePreviewServer(server) {
      attachSafariApiMiddleware(server.middlewares);
    },
  };
}

function musicLibraryPlugin() {
  const root = dirname(fileURLToPath(import.meta.url));
  const musicDir = resolve(root, "public/music");

  const sync = () => {
    try {
      return scanAndBuildMusicLibrary(root, { write: true });
    } catch (err) {
      console.warn("[music-library] Sync warning:", err?.message || err);
      return { version: 1, songs: [] };
    }
  };

  const attachMusicMiddleware = (middlewares) => {
    middlewares.use("/music", (req, res, next) => {
      if (req.method !== "GET" && req.method !== "HEAD") {
        next();
        return;
      }

      const reqPath = decodeURIComponent((req.url || "/").split("?")[0]);
      if (reqPath === "/music-library.json") {
        const manifest = sync();
        const body = JSON.stringify(manifest, null, 2) + "\n";
        res.statusCode = 200;
        res.setHeader("Content-Type", "application/json; charset=utf-8");
        res.setHeader("Cache-Control", "no-store");
        if (req.method === "HEAD") {
          res.end();
        } else {
          res.end(body);
        }
        return;
      }

      const relPath = reqPath.replace(/^\/+/, "");
      const targetPath = resolve(musicDir, relPath);
      if (!targetPath.startsWith(musicDir + "/") || !existsSync(targetPath)) {
        next();
        return;
      }

      const stat = statSync(targetPath);
      if (!stat.isFile()) {
        next();
        return;
      }

      const ext = extname(targetPath).toLowerCase();
      const mime = MUSIC_MIME_TYPES[ext] || "application/octet-stream";
      res.setHeader("Content-Type", mime);
      res.setHeader("Accept-Ranges", "bytes");
      res.setHeader("Cache-Control", "no-cache");

      const range = req.headers.range;
      if (range) {
        const match = range.match(/bytes=(\d*)-(\d*)/);
        if (match) {
          const start = match[1] ? parseInt(match[1], 10) : 0;
          const end = match[2] ? Math.min(stat.size - 1, parseInt(match[2], 10)) : stat.size - 1;
          if (start <= end && start < stat.size) {
            res.statusCode = 206;
            res.setHeader("Content-Range", `bytes ${start}-${end}/${stat.size}`);
            res.setHeader("Content-Length", String(end - start + 1));
            if (req.method === "HEAD") {
              res.end();
            } else {
              createReadStream(targetPath, { start, end }).pipe(res);
            }
            return;
          }
        }
      }

      res.statusCode = 200;
      res.setHeader("Content-Length", String(stat.size));
      if (req.method === "HEAD") {
        res.end();
      } else {
        createReadStream(targetPath).pipe(res);
      }
    });
  };

  return {
    name: "music-library-discovery",
    buildStart() {
      sync();
    },
    configureServer(server) {
      sync();
      attachMusicMiddleware(server.middlewares);
      server.watcher.add(musicDir);
      const onFsChange = (filePath) => {
        if (
          filePath.startsWith(musicDir) &&
          !filePath.endsWith("music-library.json")
        ) {
          sync();
        }
      };
      server.watcher.on("add", onFsChange);
      server.watcher.on("unlink", onFsChange);
    },
    configurePreviewServer(server) {
      attachMusicMiddleware(server.middlewares);
    },
  };
}

// https://vite.dev/config/
export default defineConfig({
  plugins: [react(), tailwindcss(), safariBackendPlugin(), musicLibraryPlugin()],
  resolve: {
    alias: {
      "#components": resolve(dirname(fileURLToPath(import.meta.url)), "src/components"),
      "#constants": resolve(dirname(fileURLToPath(import.meta.url)), "src/constants"),
      "#hoc": resolve(dirname(fileURLToPath(import.meta.url)), "src/hoc"),
      "#store": resolve(dirname(fileURLToPath(import.meta.url)), "src/store"),
      "#windows": resolve(dirname(fileURLToPath(import.meta.url)), "src/utils"),
    },
  },
});
