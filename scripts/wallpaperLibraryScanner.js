import fs from "node:fs";
import path from "node:path";
import { execFileSync } from "node:child_process";

const SUPPORTED_IMAGE_EXTS = new Set([".jpg", ".jpeg", ".png", ".webp", ".avif", ".svg"]);

export function slugify(str) {
  return String(str || "")
    .toLowerCase()
    .replace(/\.[^/.]+$/, "")
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-+|-+$/g, "");
}

function titleFromName(name) {
  const base = path.basename(name, path.extname(name));
  return base
    .replace(/[-_]+/g, " ")
    .replace(/\s+/g, " ")
    .trim()
    .replace(/\b\w/g, (c) => c.toUpperCase());
}

const TIME_HINTS = [
  { pattern: /late[-_\s]?night|midnight/i, startHour: 0, label: "Late Night", appearance: "dark" },
  { pattern: /dawn|sunrise/i, startHour: 5, label: "Dawn", appearance: "light" },
  { pattern: /morning/i, startHour: 7, label: "Morning", appearance: "light" },
  { pattern: /midday|noon/i, startHour: 12, label: "Midday", appearance: "light" },
  { pattern: /\bday\b|light/i, startHour: 9, label: "Day", appearance: "light" },
  { pattern: /afternoon/i, startHour: 15, label: "Afternoon", appearance: "light" },
  { pattern: /evening|sunset|dusk/i, startHour: 17, label: "Evening", appearance: "dark" },
  { pattern: /night|dark/i, startHour: 20, label: "Night", appearance: "dark" },
];

function formatHour(hour) {
  const totalMins = Math.round(((hour % 24) + 24) % 24 * 60) % (24 * 60);
  const hh = Math.floor(totalMins / 60);
  const mm = totalMins % 60;
  return `${String(hh).padStart(2, "0")}:${String(mm).padStart(2, "0")}`;
}

function tryExtractHeic(projectRoot, heicPath, targetDir, slug, displayName) {
  const extractor = path.join(projectRoot, "scripts", "extractHeicWallpaper.py");
  if (!fs.existsSync(extractor)) return false;

  const manifestPath = path.join(targetDir, "manifest.json");
  if (fs.existsSync(manifestPath)) {
    const heicStat = fs.statSync(heicPath);
    const manStat = fs.statSync(manifestPath);
    if (manStat.mtimeMs >= heicStat.mtimeMs) {
      return true;
    }
  }

  try {
    execFileSync(
      "python3",
      [extractor, heicPath, targetDir, "--id", slug, "--name", displayName],
      { stdio: ["ignore", "pipe", "pipe"], timeout: 120000 }
    );
    return fs.existsSync(manifestPath);
  } catch {
    return false;
  }
}

function normalizeManifestEntry(manifest, dirName, dirPath) {
  if (!manifest || typeof manifest !== "object" || !Array.isArray(manifest.scenes)) {
    return null;
  }

  const validScenes = manifest.scenes
    .filter((scene) => {
      if (!scene || typeof scene !== "object" || !scene.src) return false;
      const fileCandidate = path.join(dirPath, path.basename(scene.filename || scene.src));
      return fs.existsSync(fileCandidate);
    })
    .map((scene) => ({
      ...scene,
      startHour: Number.isFinite(Number(scene.startHour)) ? Number(scene.startHour) : 0,
      endHour: Number.isFinite(Number(scene.endHour)) ? Number(scene.endHour) : 24,
      appearance: scene.appearance === "light" ? "light" : "dark",
    }))
    .sort((a, b) => a.startHour - b.startHour);

  if (validScenes.length === 0) return null;

  const isMultiScene = validScenes.length > 1;
  const lightScene =
    validScenes.find((s) => s.id === manifest.lightSceneId) ||
    validScenes.find((s) => s.appearance === "light") ||
    validScenes[0];
  const darkScene =
    validScenes.find((s) => s.id === manifest.darkSceneId) ||
    validScenes.find((s) => s.appearance === "dark") ||
    validScenes[validScenes.length - 1];

  return {
    id: manifest.id || slugify(dirName),
    name: manifest.name || titleFromName(dirName),
    category: manifest.category || (isMultiScene ? "Dynamic Desktop" : "Custom Wallpapers"),
    type: isMultiScene ? "dynamic-heic" : "image",
    src: lightScene.src,
    previewSrc: manifest.previewSrc || lightScene.src,
    description:
      manifest.description ||
      (isMultiScene
        ? `${validScenes.length}-scene macOS Dynamic Desktop (${manifest.resolution?.width || ""}×${manifest.resolution?.height || ""})`
        : "Static wallpaper"),
    sourceFile: manifest.sourceFile || null,
    metadataType: manifest.metadataType || null,
    frameCount: validScenes.length,
    resolution: manifest.resolution || null,
    lightSceneId: lightScene.id,
    darkSceneId: darkScene.id,
    scenes: validScenes,
    custom: !["am-pm", "riverside", "hogwarts-creatures", "fuji", "golden-gate-2026"].includes(
      manifest.id || dirName
    ),
  };
}

function buildAdHocFolderWallpaper(dirName, dirPath) {
  const files = fs
    .readdirSync(dirPath)
    .filter((f) => !f.startsWith(".") && SUPPORTED_IMAGE_EXTS.has(path.extname(f).toLowerCase()))
    .sort((a, b) => a.localeCompare(b));

  if (files.length === 0) return null;

  const slug = slugify(dirName);
  const name = titleFromName(dirName);

  if (files.length === 1) {
    const src = `/wallpapers/${dirName}/${files[0]}`;
    return {
      id: `custom-${slug}`,
      name,
      category: "Custom Wallpapers",
      type: "image",
      src,
      previewSrc: src,
      description: "Custom wallpaper from wallpapers folder",
      custom: true,
    };
  }

  const mapped = files.map((file, idx) => {
    const hint = TIME_HINTS.find((h) => h.pattern.test(file));
    const startHour = hint ? hint.startHour : Math.round((idx / files.length) * 24);
    return {
      id: slugify(file) || `scene-${idx + 1}`,
      label: hint ? hint.label : titleFromName(file),
      filename: file,
      src: `/wallpapers/${dirName}/${file}`,
      startHour,
      appearance: hint ? hint.appearance : startHour >= 6 && startHour < 18 ? "light" : "dark",
    };
  });

  mapped.sort((a, b) => a.startHour - b.startHour);
  const scenes = mapped.map((sc, idx) => {
    const next = mapped[(idx + 1) % mapped.length];
    const endHour = next.startHour > sc.startHour ? next.startHour : 24;
    return {
      ...sc,
      endHour,
      timeRange: `${formatHour(sc.startHour)} – ${formatHour(endHour)}`,
    };
  });

  const lightScene = scenes.find((s) => s.appearance === "light") || scenes[0];
  const darkScene = scenes.find((s) => s.appearance === "dark") || scenes[scenes.length - 1];

  return {
    id: `custom-${slug}`,
    name,
    category: "Custom Wallpapers",
    type: "dynamic-heic",
    src: lightScene.src,
    previewSrc: lightScene.src,
    description: `${scenes.length}-scene custom dynamic wallpaper`,
    frameCount: scenes.length,
    lightSceneId: lightScene.id,
    darkSceneId: darkScene.id,
    scenes,
    custom: true,
  };
}

const BUILTIN_HEIC_MAP = {
  "AM_PM by hanavbara.heic": { id: "am-pm", name: "AM_PM by hanavbara" },
  "Riverside by ArseniXC.heic": { id: "riverside", name: "Riverside by ArseniXC" },
  "Hogwarts & Creatures_fixed.heic": { id: "hogwarts-creatures", name: "Hogwarts & Creatures" },
  "Fuji.heic": { id: "fuji", name: "Fuji" },
  "Golden Gate 2026.heic": { id: "golden-gate-2026", name: "Golden Gate 2026" },
};

function syncOptionalSourceFolders(projectRoot, publicWallpapersDir) {
  const animationsDir = path.join(projectRoot, "src", "animations");
  if (fs.existsSync(animationsDir) && fs.statSync(animationsDir).isDirectory()) {
    for (const entry of fs.readdirSync(animationsDir)) {
      if (entry.startsWith(".") || path.extname(entry).toLowerCase() !== ".heic") continue;
      const srcPath = path.join(animationsDir, entry);
      if (!fs.statSync(srcPath).isFile()) continue;
      const mapped = BUILTIN_HEIC_MAP[entry];
      const slug = mapped ? mapped.id : `custom-${slugify(entry)}`;
      const displayName = mapped ? mapped.name : titleFromName(entry);
      const targetDir = path.join(publicWallpapersDir, slug);
      tryExtractHeic(projectRoot, srcPath, targetDir, slug, displayName);
    }
  }

  const rootWallpapersDir = path.join(projectRoot, "wallpapers");
  if (!fs.existsSync(rootWallpapersDir) || !fs.statSync(rootWallpapersDir).isDirectory()) {
    return;
  }

  const entries = fs.readdirSync(rootWallpapersDir);
  for (const entry of entries) {
    if (entry.startsWith(".")) continue;
    const srcPath = path.join(rootWallpapersDir, entry);
    const stat = fs.statSync(srcPath);
    if (!stat.isFile()) continue;

    const ext = path.extname(entry).toLowerCase();
    if (ext === ".heic") {
      const slug = `custom-${slugify(entry)}`;
      const targetDir = path.join(publicWallpapersDir, slug);
      tryExtractHeic(projectRoot, srcPath, targetDir, slug, titleFromName(entry));
    } else if (SUPPORTED_IMAGE_EXTS.has(ext)) {
      const destPath = path.join(publicWallpapersDir, entry);
      if (!fs.existsSync(destPath) || fs.statSync(destPath).mtimeMs < stat.mtimeMs) {
        fs.copyFileSync(srcPath, destPath);
      }
    }
  }
}

/**
 * Scans `public/wallpapers/` (and optional root `wallpapers/` & `src/animations/*.heic`)
 * for dynamic wallpaper bundles, custom images, and `.heic` files, writing `wallpapers-library.json`.
 */
export function scanAndBuildWallpaperLibrary(projectRoot = process.cwd(), options = {}) {
  const { write = false } = options;
  const wallpapersDir = path.join(projectRoot, "public", "wallpapers");
  const manifestPath = path.join(wallpapersDir, "wallpapers-library.json");

  fs.mkdirSync(wallpapersDir, { recursive: true });
  syncOptionalSourceFolders(projectRoot, wallpapersDir);

  let existingLibrary = { wallpapers: [] };
  if (fs.existsSync(manifestPath)) {
    try {
      const parsed = JSON.parse(fs.readFileSync(manifestPath, "utf8"));
      if (parsed && Array.isArray(parsed.wallpapers)) {
        existingLibrary = parsed;
      }
    } catch {
      // Ignore malformed manifest
    }
  }

  const entries = fs
    .readdirSync(wallpapersDir)
    .filter((name) => !name.startsWith(".") && name !== "wallpapers-library.json" && name !== "README.md")
    .sort((a, b) => a.localeCompare(b));

  // First extract any .heic dropped directly into public/wallpapers/
  for (const entry of entries) {
    const fullPath = path.join(wallpapersDir, entry);
    if (fs.statSync(fullPath).isFile() && path.extname(entry).toLowerCase() === ".heic") {
      const slug = `custom-${slugify(entry)}`;
      const targetDir = path.join(wallpapersDir, slug);
      tryExtractHeic(projectRoot, fullPath, targetDir, slug, titleFromName(entry));
    }
  }

  // Re-read after potential extractions
  const refreshedEntries = fs
    .readdirSync(wallpapersDir)
    .filter((name) => !name.startsWith(".") && name !== "wallpapers-library.json" && name !== "README.md")
    .sort((a, b) => a.localeCompare(b));

  const wallpapers = [];
  const seenIds = new Set();

  const pushUnique = (item) => {
    if (!item || !item.id) return;
    let id = item.id;
    let suffix = 2;
    while (seenIds.has(id)) {
      id = `${item.id}-${suffix}`;
      suffix += 1;
    }
    seenIds.add(id);
    wallpapers.push({ ...item, id });
  };

  // Subfolders (prioritize am-pm first)
  const dirEntries = refreshedEntries
    .filter((name) => fs.statSync(path.join(wallpapersDir, name)).isDirectory())
    .sort((a, b) => {
      if (a === "am-pm") return -1;
      if (b === "am-pm") return 1;
      return a.localeCompare(b);
    });

  for (const dirName of dirEntries) {
    const dirPath = path.join(wallpapersDir, dirName);
    const subManifestPath = path.join(dirPath, "manifest.json");
    if (fs.existsSync(subManifestPath)) {
      try {
        const parsed = JSON.parse(fs.readFileSync(subManifestPath, "utf8"));
        const normalized = normalizeManifestEntry(parsed, dirName, dirPath);
        if (normalized) {
          pushUnique(normalized);
          continue;
        }
      } catch {
        // Fallback to ad-hoc image scan if manifest.json is malformed
      }
    }
    const adHoc = buildAdHocFolderWallpaper(dirName, dirPath);
    if (adHoc) pushUnique(adHoc);
  }

  // Loose static image files in public/wallpapers/
  for (const file of refreshedEntries) {
    const fullPath = path.join(wallpapersDir, file);
    const stat = fs.statSync(fullPath);
    if (!stat.isFile()) continue;
    const ext = path.extname(file).toLowerCase();
    if (!SUPPORTED_IMAGE_EXTS.has(ext)) continue;

    const stem = path.basename(file, ext);
    const id = `custom-${slugify(stem) || "wallpaper"}`;
    const src = `/wallpapers/${file}`;
    pushUnique({
      id,
      name: titleFromName(file),
      category: "Custom Wallpapers",
      type: "image",
      src,
      previewSrc: src,
      description: "Custom wallpaper added to wallpapers folder",
      custom: true,
      addedAt: stat.mtime.toISOString(),
    });
  }

  const nextLibrary = {
    version: 1,
    generatedAt: new Date().toISOString(),
    wallpapers,
  };

  if (write) {
    const prevStr = JSON.stringify(existingLibrary.wallpapers || []);
    const nextStr = JSON.stringify(nextLibrary.wallpapers);
    if (prevStr !== nextStr || !fs.existsSync(manifestPath)) {
      fs.writeFileSync(manifestPath, JSON.stringify(nextLibrary, null, 2) + "\n", "utf8");
    }
  }

  return nextLibrary;
}
