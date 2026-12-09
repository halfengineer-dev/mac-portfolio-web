import fs from "node:fs";
import http from "node:http";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { loadDotEnvIfPresent } from "./cms/config.js";
import { createCmsRequestHandler } from "./cms/router.js";
import { attachSafariApiMiddleware } from "./safariApi.js";
import { streamFileResponse } from "./cms/storage.js";

loadDotEnvIfPresent();

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const ROOT = path.resolve(__dirname, "..");
const DIST_DIR = path.join(ROOT, "dist");
const PORT = Number(process.env.PORT) || 4173;
const HOST = process.env.HOST || "0.0.0.0";

const MIME_MAP = {
  ".html": "text/html; charset=utf-8",
  ".js": "application/javascript; charset=utf-8",
  ".css": "text/css; charset=utf-8",
  ".json": "application/json; charset=utf-8",
  ".svg": "image/svg+xml",
  ".png": "image/png",
  ".jpg": "image/jpeg",
  ".jpeg": "image/jpeg",
  ".webp": "image/webp",
  ".avif": "image/avif",
  ".mp4": "video/mp4",
  ".mp3": "audio/mpeg",
  ".wav": "audio/wav",
  ".m4a": "audio/mp4",
  ".ogg": "audio/ogg",
  ".pdf": "application/pdf",
  ".lrc": "text/plain; charset=utf-8",
  ".woff2": "font/woff2",
};

const middlewares = [];
const appProxy = {
  use(prefixOrFn, maybeFn) {
    if (typeof prefixOrFn === "function") {
      middlewares.push({ prefix: "", fn: prefixOrFn });
    } else {
      middlewares.push({ prefix: prefixOrFn, fn: maybeFn });
    }
  },
};

appProxy.use((req, res, next) => {
  const reqPath = (req.url || "/").split("?")[0];
  if (reqPath === "/api/health" && (req.method || "GET").toUpperCase() === "GET") {
    res.statusCode = 200;
    res.setHeader("Content-Type", "application/json; charset=utf-8");
    res.setHeader("Cache-Control", "no-store");
    res.end(JSON.stringify({ status: "ok" }));
    return;
  }
  next();
});
appProxy.use(createCmsRequestHandler());
attachSafariApiMiddleware(appProxy);

function serveStatic(req, res) {
  const urlObj = new URL(req.url || "/", "http://localhost");
  const cleanPath = decodeURIComponent(urlObj.pathname).replace(/^\/+/, "");
  const candidate = path.resolve(DIST_DIR, cleanPath);

  if (candidate.startsWith(DIST_DIR + path.sep) && fs.existsSync(candidate) && fs.statSync(candidate).isFile()) {
    const ext = path.extname(candidate).toLowerCase();
    if (ext === ".heic") {
      res.statusCode = 404;
      res.end("Not found");
      return;
    }
    streamFileResponse(req, res, candidate, MIME_MAP[ext] || "application/octet-stream", {
      cacheControl: cleanPath.startsWith("assets/") ? "public, max-age=31536000, immutable" : "public, max-age=300",
    });
    return;
  }

  // SPA fallback for / and /admin
  const indexHtml = path.join(DIST_DIR, "index.html");
  if (!fs.existsSync(indexHtml)) {
    res.statusCode = 503;
    res.end("Production build not found. Run `npm run build` first.");
    return;
  }
  streamFileResponse(req, res, indexHtml, "text/html; charset=utf-8", { cacheControl: "no-cache" });
}

const server = http.createServer((req, res) => {
  let idx = 0;
  const runNext = () => {
    if (idx >= middlewares.length) {
      serveStatic(req, res);
      return;
    }
    const { prefix, fn } = middlewares[idx++];
    const reqPath = (req.url || "/").split("?")[0];
    if (prefix && !reqPath.startsWith(prefix)) {
      runNext();
      return;
    }
    const origUrl = req.url;
    if (prefix) {
      req.url = req.url.slice(prefix.length) || "/";
    }
    fn(req, res, () => {
      req.url = origUrl;
      runNext();
    });
  };
  runNext();
});

server.listen(PORT, HOST, () => {
  console.log(`[Portfolio CMS] Production server listening on http://${HOST}:${PORT}`);
});
