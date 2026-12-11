import { locations } from "../../../constants/index.js";
import { SYSTEM_IDS } from "../types/finderTypes.js";
import { inferFileMetadata, utf8ByteSize } from "./vfsEngine.js";

const DEFAULT_SYSTEM_TIMESTAMP = "2026-12-01T10:00:00.000Z";

const APPLICATION_SHORTCUTS = [
  { id: "vfs-app-finder", name: "Finder.app", appTarget: "finder", icon: "/images/finder.png", summary: "macOS Tahoe File Manager" },
  { id: "vfs-app-safari", name: "Safari.app", appTarget: "safari", icon: "/images/safari.png", summary: "Web Browser & Engineering Articles" },
  { id: "vfs-app-terminal", name: "Terminal.app", appTarget: "terminal", icon: "/images/terminal.png", summary: "Interactive Zsh Shell & Portfolio CLI" },
  { id: "vfs-app-calendar", name: "Calendar.app", appTarget: "calendar", icon: "/images/clock.png", summary: "Events, Schedules & Reminders" },
  { id: "vfs-app-weather", name: "Weather.app", appTarget: "weather", icon: "/images/weather-night.png", summary: "Live Forecasts & World Cities" },
  { id: "vfs-app-music", name: "Music.app", appTarget: "music", icon: "/images/gal4.png", summary: "Local Audio Library & Lyrics" },
  { id: "vfs-app-photos", name: "Photos.app", appTarget: "photos", icon: "/images/photos.png", summary: "Work Gallery & UI Snapshots" },
  { id: "vfs-app-contacts", name: "Contacts.app", appTarget: "contact", icon: "/images/contact.png", summary: "Contact & Social Profiles" },
  { id: "vfs-app-settings", name: "System Settings.app", appTarget: "systemSettings", icon: "/images/settings-dock.png", summary: "Appearance, Wallpaper & Preferences" },
  { id: "vfs-app-jikeleza", name: "Jikeleza.app", appTarget: "jikeleza", icon: "/images/apps/jikeleza/app-icon.png", summary: "Interactive Mobile App Emulator" },
  { id: "vfs-app-ekpehal", name: "Ek Pehal.app", appTarget: "swairaj", icon: "/images/apps/swairaj/app-icon.png", summary: "Civic Engagement Mobile Preview" },
  { id: "vfs-app-faceonn", name: "Faceonn.app", appTarget: "faceonn", icon: "/images/apps/faceonn/app-icon.png", summary: "HD Video Conferencing Web App (faceonn.com)" },
];

function makeSystemFolder({
  id,
  parentId,
  name,
  icon = "/images/folder.png",
  allowVisitorChildren = false,
  isProtectedFolder = true,
  isReadOnly = true,
  isLocked = false,
  origin = "system",
  summary = null,
  techStack = null,
  cmsMeta = null,
  displayOrder = null,
  updatedAt = DEFAULT_SYSTEM_TIMESTAMP,
}) {
  return {
    id,
    parentId,
    name,
    type: "folder",
    kind: "Folder",
    mimeType: "inode/directory",
    extension: "",
    size: 0,
    createdAt: DEFAULT_SYSTEM_TIMESTAMP,
    modifiedAt: updatedAt || DEFAULT_SYSTEM_TIMESTAMP,
    isHidden: false,
    isFavorite: false,
    tags: [],
    comments: "",
    hideExtension: false,
    content: "",
    blobKey: null,
    assetUrl: null,
    href: null,
    internalUrl: null,
    appTarget: null,
    icon,
    subtitle: null,
    techStack,
    summary,
    origin,
    isReadOnly,
    isProtectedFolder,
    isLocked,
    allowVisitorChildren,
    cmsMeta,
    displayOrder,
  };
}

function makeSystemFile({
  id,
  parentId,
  item,
  origin = "cms",
  updatedAt = DEFAULT_SYSTEM_TIMESTAMP,
}) {
  const rawContent =
    typeof item.content === "string" && item.content.length > 0
      ? item.content
      : Array.isArray(item.description)
      ? item.description.join("\n\n")
      : "";
  const meta = inferFileMetadata(item.name, item.fileType);
  const resolvedFileType = item.fileType || meta.fileType;
  const assetUrl =
    item.imageUrl ||
    (["pdf", "video", "audio"].includes(resolvedFileType) ? item.href || (resolvedFileType === "pdf" ? "/files/resume.pdf" : null) : null);

  return {
    id,
    parentId,
    name: item.name,
    type: "file",
    kind: meta.kind,
    mimeType: item.mimeType || meta.mimeType,
    extension: meta.extension,
    fileType: resolvedFileType,
    size: item.fileSize || utf8ByteSize(rawContent) || (resolvedFileType === "pdf" ? (item.name === "documents.pdf" ? 4629057 : 107872) : 2048),
    createdAt: item.createdAt || DEFAULT_SYSTEM_TIMESTAMP,
    modifiedAt: item.updatedAt || updatedAt || DEFAULT_SYSTEM_TIMESTAMP,
    isHidden: false,
    isFavorite: false,
    tags: [],
    comments: "",
    hideExtension: false,
    content: rawContent,
    blobKey: null,
    assetUrl,
    href: item.href || null,
    internalUrl: item.internalUrl || null,
    appTarget: null,
    icon: item.icon || meta.icon,
    subtitle: item.subtitle || null,
    techStack: item.techStack || null,
    summary: item.summary || null,
    origin,
    isReadOnly: true,
    isProtectedFolder: false,
    allowVisitorChildren: false,
    sourceType: item.sourceType || "system",
    mediaAssetId: item.mediaAssetId || null,
    storageProvider: item.storageProvider || "local",
    cmsMeta: {
      cmsId: item.id,
      slug: item.slug || null,
      legacyId: item.id,
      description: item.description || null,
    },
    displayOrder: item.displayOrder ?? null,
  };
}

/**
 * Builds the deterministic system + CMS portfolio node map.
 * Never mutates visitor nodes.
 */
export function buildSystemAndCmsNodes(cmsData = null, { unlockedLockedDocs = null } = {}) {
  const nodes = {};

  // Core macOS directory hierarchy
  nodes[SYSTEM_IDS.ROOT] = makeSystemFolder({
    id: SYSTEM_IDS.ROOT,
    parentId: null,
    name: "Macintosh HD",
    icon: "/images/finder.png",
  });

  nodes[SYSTEM_IDS.APPLICATIONS] = makeSystemFolder({
    id: SYSTEM_IDS.APPLICATIONS,
    parentId: SYSTEM_IDS.ROOT,
    name: "Applications",
    icon: "/images/appstore-dock.png",
  });

  for (const app of APPLICATION_SHORTCUTS) {
    nodes[app.id] = {
      id: app.id,
      parentId: SYSTEM_IDS.APPLICATIONS,
      name: app.name,
      type: "file",
      kind: "Application",
      mimeType: "application/x-macos-app",
      extension: "app",
      fileType: "app",
      size: 4200000,
      createdAt: DEFAULT_SYSTEM_TIMESTAMP,
      modifiedAt: DEFAULT_SYSTEM_TIMESTAMP,
      isHidden: false,
      isFavorite: false,
      tags: [],
      comments: "",
      hideExtension: true,
      content: "",
      blobKey: null,
      assetUrl: null,
      href: null,
      internalUrl: null,
      appTarget: app.appTarget,
      icon: app.icon,
      subtitle: app.summary,
      techStack: null,
      summary: app.summary,
      origin: "system",
      isReadOnly: true,
      isProtectedFolder: false,
      allowVisitorChildren: false,
      cmsMeta: null,
      displayOrder: null,
    };
  }

  nodes[SYSTEM_IDS.USERS] = makeSystemFolder({
    id: SYSTEM_IDS.USERS,
    parentId: SYSTEM_IDS.ROOT,
    name: "Users",
  });

  nodes[SYSTEM_IDS.HOME] = makeSystemFolder({
    id: SYSTEM_IDS.HOME,
    parentId: SYSTEM_IDS.USERS,
    name: "Sourav",
    allowVisitorChildren: true,
  });

  nodes[SYSTEM_IDS.DESKTOP] = makeSystemFolder({
    id: SYSTEM_IDS.DESKTOP,
    parentId: SYSTEM_IDS.HOME,
    name: "Desktop",
    allowVisitorChildren: true,
  });

  nodes[SYSTEM_IDS.DOCUMENTS] = makeSystemFolder({
    id: SYSTEM_IDS.DOCUMENTS,
    parentId: SYSTEM_IDS.HOME,
    name: "Documents",
    allowVisitorChildren: true,
  });

  nodes[SYSTEM_IDS.DOWNLOADS] = makeSystemFolder({
    id: SYSTEM_IDS.DOWNLOADS,
    parentId: SYSTEM_IDS.HOME,
    name: "Downloads",
    allowVisitorChildren: true,
  });

  nodes[SYSTEM_IDS.TRASH] = makeSystemFolder({
    id: SYSTEM_IDS.TRASH,
    parentId: SYSTEM_IDS.ROOT,
    name: "Trash",
    icon: "/images/trash.png",
    allowVisitorChildren: false,
  });

  // Portfolio-managed locations from CMS or fallback constants
  const cmsLocations =
    cmsData?.finder?.locations && Object.keys(cmsData.finder.locations).length > 0
      ? cmsData.finder.locations
      : locations;

  const projectSummariesBySlug = new Map();
  if (Array.isArray(cmsData?.projects)) {
    for (const p of cmsData.projects) {
      if (p.slug) projectSummariesBySlug.set(p.slug, p);
      if (p.id) projectSummariesBySlug.set(String(p.id), p);
      if (p.name) projectSummariesBySlug.set(p.name.toLowerCase(), p);
    }
  }

  const locationRootMap = {
    work: { id: SYSTEM_IDS.PROJECTS, name: "Projects" },
    about: { id: SYSTEM_IDS.ABOUT, name: "About Me" },
    resume: { id: SYSTEM_IDS.RESUME, name: "Resume" },
    locked: { id: SYSTEM_IDS.LOCKED, name: "Locked Folder" },
    trash: { id: SYSTEM_IDS.TRASH, name: "Trash" },
  };

  const ingestChildren = (children = [], parentId, locationType, locIdx = 0) => {
    for (let idx = 0; idx < children.length; idx += 1) {
      const child = children[idx];
      if (!child) continue;
      if (child.kind === "folder") {
        const projMeta =
          projectSummariesBySlug.get(child.projectId) ||
          projectSummariesBySlug.get(child.slug) ||
          projectSummariesBySlug.get(String(child.name || "").toLowerCase());
        const folderId = `cms-dir-${locationType}-${child.id ?? idx}`;
        nodes[folderId] = makeSystemFolder({
          id: folderId,
          parentId,
          name: child.name,
          icon: child.icon || "/images/folder.png",
          allowVisitorChildren: false,
          isProtectedFolder: true,
          isReadOnly: true,
          isLocked: Boolean(child.isLocked),
          origin: "cms",
          summary: child.summary || projMeta?.shortDescription || projMeta?.summary || null,
          techStack: child.techStack || projMeta?.technologies || projMeta?.techStack || null,
          cmsMeta: {
            cmsId: child.id,
            slug: child.slug || null,
            legacyId: child.id,
            locationType,
            projectId: child.projectId || null,
            allowAdminEdit: child.allowAdminEdit !== false,
          },
          displayOrder: child.displayOrder ?? locIdx * 100 + idx,
        });
        if (Array.isArray(child.children)) {
          ingestChildren(child.children, folderId, locationType, idx);
        }
      } else {
        const fileId = `cms-file-${locationType}-${parentId}-${child.id ?? idx}`;
        const activeResume = cmsData?.activeResume;
        const enriched =
          locationType === "resume" && child.fileType === "pdf" && activeResume
            ? {
                ...child,
                name: activeResume.displayName || child.name,
                href: activeResume.publicUrl || child.href,
                fileSize: activeResume.fileSize || undefined,
              }
            : child;
        nodes[fileId] = makeSystemFile({
          id: fileId,
          parentId,
          item: enriched,
          origin: "cms",
        });
      }
    }
  };

  let customLocOrder = 0;
  for (const [locKey, locObj] of Object.entries(cmsLocations)) {
    if (!locObj) continue;
    const mapped = locationRootMap[locObj.type || locKey];
    if (mapped) {
      const targetId = mapped.id;
      const isLockedLoc = targetId === SYSTEM_IDS.LOCKED || Boolean(locObj.isLocked);
      nodes[targetId] = makeSystemFolder({
        id: targetId,
        parentId: targetId === SYSTEM_IDS.TRASH ? SYSTEM_IDS.ROOT : SYSTEM_IDS.HOME,
        name: targetId === SYSTEM_IDS.TRASH ? "Trash" : locObj.name || mapped.name,
        icon: targetId === SYSTEM_IDS.TRASH ? "/images/trash.png" : "/images/folder.png",
        allowVisitorChildren: false,
        isProtectedFolder: true,
        isReadOnly: true,
        isLocked: isLockedLoc,
        origin: "cms",
        cmsMeta: {
          cmsId: locObj.id,
          locationType: locObj.type || locKey,
          allowAdminEdit: locObj.allowAdminEdit !== false,
          lockedCount: isLockedLoc ? (locObj.lockedCount ?? (locObj.children?.length || 0)) : undefined,
        },
        displayOrder: customLocOrder++,
      });
      if (isLockedLoc) {
        if (Array.isArray(unlockedLockedDocs)) {
          ingestChildren(unlockedLockedDocs, targetId, "locked", customLocOrder);
        } else if (cmsData?.isPreview && Array.isArray(locObj.children)) {
          ingestChildren(locObj.children, targetId, "locked", customLocOrder);
        }
      } else {
        ingestChildren(locObj.children || [], targetId, locObj.type || locKey, customLocOrder);
      }
    } else {
      // Custom top-level folder created via Admin CMS
      const customId = `cms-loc-${locObj.id || locKey}`;
      nodes[customId] = makeSystemFolder({
        id: customId,
        parentId: SYSTEM_IDS.HOME,
        name: locObj.name || locKey,
        icon: "/images/folder.png",
        allowVisitorChildren: false,
        isProtectedFolder: true,
        isReadOnly: true,
        isLocked: Boolean(locObj.isLocked),
        origin: "cms",
        cmsMeta: {
          cmsId: locObj.id,
          locationType: locObj.type || locKey,
          isCustomLocation: true,
          allowAdminEdit: locObj.allowAdminEdit !== false,
        },
        displayOrder: customLocOrder++,
      });
      ingestChildren(locObj.children || [], customId, locObj.type || locKey, customLocOrder);
    }
  }

  // Ensure Locked Folder always exists even if older CMS payload lacked it
  if (!nodes[SYSTEM_IDS.LOCKED]) {
    nodes[SYSTEM_IDS.LOCKED] = makeSystemFolder({
      id: SYSTEM_IDS.LOCKED,
      parentId: SYSTEM_IDS.HOME,
      name: "Locked Folder",
      icon: "/images/folder.png",
      allowVisitorChildren: false,
      isProtectedFolder: true,
      isReadOnly: true,
      isLocked: true,
      origin: "cms",
      cmsMeta: { cmsId: "folder-locked", locationType: "locked", lockedCount: 1 },
      displayOrder: customLocOrder++,
    });
    if (Array.isArray(unlockedLockedDocs)) {
      ingestChildren(unlockedLockedDocs, SYSTEM_IDS.LOCKED, "locked", customLocOrder);
    }
  }

  return nodes;
}

/**
 * Seeds initial visitor-editable starter files inside Documents on a brand-new profile.
 */
export function buildInitialVisitorStarterNodes(now = new Date().toISOString()) {
  const welcomeId = "visitor-starter-welcome";
  const todoId = "visitor-starter-scratchpad";

  return {
    [welcomeId]: {
      id: welcomeId,
      parentId: SYSTEM_IDS.DOCUMENTS,
      name: "Welcome to Finder.md",
      type: "file",
      kind: "Markdown Document",
      mimeType: "text/markdown",
      extension: "md",
      fileType: "md",
      size: 0,
      createdAt: now,
      modifiedAt: now,
      isHidden: false,
      isFavorite: false,
      tags: ["blue"],
      comments: "Editable visitor welcome guide",
      hideExtension: false,
      content: [
        "# Welcome to Sourav's Interactive Finder",
        "",
        "This browser-isolated virtual filesystem lets you explore portfolio files and manage your own workspace.",
        "",
        "## Try These Features",
        "- Create folders (`Shift + Cmd + N`) or new `.txt` / `.md` / `.json` documents",
        "- Switch between **Icons**, **List**, **Columns**, and **Gallery** views",
        "- Press **Space** on any item for **Quick Look**",
        "- Press **Cmd + I** for **Get Info**, or **Shift + Cmd + G** for **Go to Folder**",
        "- Drag and drop files from your computer into **Documents**, **Desktop**, or **Downloads**",
        "",
        "> Note: Official portfolio documents in **Projects**, **About Me**, and **Resume** are read-only, while your files in **Documents**, **Desktop**, and **Downloads** persist locally in IndexedDB.",
      ].join("\n"),
      blobKey: null,
      assetUrl: null,
      href: null,
      internalUrl: null,
      appTarget: null,
      icon: "/images/txt.png",
      subtitle: "Interactive Virtual Filesystem Guide",
      techStack: null,
      summary: null,
      origin: "visitor",
      isReadOnly: false,
      isProtectedFolder: false,
      allowVisitorChildren: false,
      cmsMeta: null,
      displayOrder: null,
    },
    [todoId]: {
      id: todoId,
      parentId: SYSTEM_IDS.DOCUMENTS,
      name: "Scratchpad.txt",
      type: "file",
      kind: "Plain Text Document",
      mimeType: "text/plain",
      extension: "txt",
      fileType: "txt",
      size: 112,
      createdAt: now,
      modifiedAt: now,
      isHidden: false,
      isFavorite: false,
      tags: [],
      comments: "",
      hideExtension: false,
      content: "Visitor Scratchpad\n\nDouble-click to open in TextEdit and edit, rename, tag, duplicate, or move to Trash!",
      blobKey: null,
      assetUrl: null,
      href: null,
      internalUrl: null,
      appTarget: null,
      icon: "/images/txt.png",
      subtitle: "Editable Notes",
      techStack: null,
      summary: null,
      origin: "visitor",
      isReadOnly: false,
      isProtectedFolder: false,
      allowVisitorChildren: false,
      cmsMeta: null,
      displayOrder: null,
    },
  };
}

/**
 * Merges live system/CMS nodes with persisted visitor nodes and visitor tag/comment overlays.
 */
export function mergeSystemAndVisitorState(persistedState, cmsData = null, { unlockedLockedDocs = null } = {}) {
  const sysNodes = buildSystemAndCmsNodes(cmsData, { unlockedLockedDocs });
  const visitorNodes = {};

  if (persistedState?.nodes) {
    for (const [id, node] of Object.entries(persistedState.nodes)) {
      if (node && node.origin === "visitor" && !sysNodes[id]) {
        visitorNodes[id] = { ...node };
      }
    }
  }

  const overlays = persistedState?.visitorOverlays || {};
  for (const [sysId, overlay] of Object.entries(overlays)) {
    if (sysNodes[sysId] && overlay) {
      if (Array.isArray(overlay.tags)) sysNodes[sysId].tags = [...overlay.tags];
      if (typeof overlay.comments === "string") sysNodes[sysId].comments = overlay.comments;
    }
  }

  // Repair any orphaned visitor nodes whose parent disappeared (fallback to Documents)
  const mergedNodes = { ...sysNodes, ...visitorNodes };
  for (const [id, node] of Object.entries(mergedNodes)) {
    if (node.origin === "visitor") {
      if (!node.parentId || !mergedNodes[node.parentId] || mergedNodes[node.parentId].type !== "folder") {
        mergedNodes[id] = { ...node, parentId: SYSTEM_IDS.DOCUMENTS };
      }
    }
  }

  // Fix starter sizes accurately
  for (const [id, node] of Object.entries(mergedNodes)) {
    if (node.origin === "visitor" && node.type === "file" && !node.blobKey && typeof node.content === "string") {
      mergedNodes[id] = { ...node, size: utf8ByteSize(node.content) };
    }
    if (node.origin === "visitor" && !node.sourceType) {
      mergedNodes[id] = { ...mergedNodes[id], sourceType: "visitor" };
    }
  }

  return {
    ...persistedState,
    nodes: mergedNodes,
  };
}

/**
 * Maps legacy `finderLocation` + `finderFolderId` (e.g. "work" + 5) to a VFS folder ID.
 */
export function resolveLegacyFinderTarget(nodes, finderLocation = "work", finderFolderId = null) {
  // Direct VFS node ID passed through
  if (finderFolderId && nodes[finderFolderId]?.type === "folder") {
    return finderFolderId;
  }

  const locMap = {
    work: SYSTEM_IDS.PROJECTS,
    projects: SYSTEM_IDS.PROJECTS,
    about: SYSTEM_IDS.ABOUT,
    resume: SYSTEM_IDS.RESUME,
    locked: SYSTEM_IDS.LOCKED,
    "locked-folder": SYSTEM_IDS.LOCKED,
    "locked folder": SYSTEM_IDS.LOCKED,
    trash: SYSTEM_IDS.TRASH,
    desktop: SYSTEM_IDS.DESKTOP,
    documents: SYSTEM_IDS.DOCUMENTS,
    downloads: SYSTEM_IDS.DOWNLOADS,
    applications: SYSTEM_IDS.APPLICATIONS,
    home: SYSTEM_IDS.HOME,
    root: SYSTEM_IDS.ROOT,
  };

  const baseId = locMap[String(finderLocation || "work").toLowerCase()] || SYSTEM_IDS.PROJECTS;
  if (finderFolderId === null || finderFolderId === undefined) {
    return baseId;
  }

  // Match by legacyId, cmsId, projectId, slug, or name
  const strTarget = String(finderFolderId).toLowerCase();
  const children = Object.values(nodes).filter((n) => n.parentId === baseId && n.type === "folder");

  const matched = children.find(
    (c) =>
      String(c.cmsMeta?.legacyId ?? "").toLowerCase() === strTarget ||
      String(c.cmsMeta?.cmsId ?? "").toLowerCase() === strTarget ||
      String(c.cmsMeta?.projectId ?? "").toLowerCase() === strTarget ||
      String(c.cmsMeta?.slug ?? "").toLowerCase() === strTarget ||
      c.name.toLowerCase() === strTarget
  );

  if (matched) return matched.id;

  // Fallback for hardcoded legacy numeric IDs & slug keys
  const legacyNameById = {
    "5": "jikeleza",
    "6": "ek pehal",
    "8": "faceonn",
    "ek-pehal": "ek pehal",
  };
  if (legacyNameById[strTarget]) {
    const byLegacyName = children.find((c) =>
      c.name.toLowerCase().includes(legacyNameById[strTarget])
    );
    if (byLegacyName) return byLegacyName.id;
  }

  return baseId;
}
