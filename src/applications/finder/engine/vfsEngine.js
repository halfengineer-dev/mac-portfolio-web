import {
  BLOCKED_UPLOAD_EXTENSIONS,
  BUILTIN_TAGS,
  DEFAULT_FINDER_PREFERENCES,
  DEFAULT_SIDEBAR_FAVORITES,
  MAX_UPLOAD_FILE_BYTES,
  NON_VISITOR_SANDBOX_SYSTEM_IDS,
  SAFE_UPLOAD_EXTENSIONS,
  SAFE_UPLOAD_MIME_PREFIXES,
  SYSTEM_IDS,
} from "../types/finderTypes.js";

const TEXT_ENCODER = new TextEncoder();

export function createFinderId(prefix = "node") {
  if (typeof crypto !== "undefined" && typeof crypto.randomUUID === "function") {
    return `${prefix}-${crypto.randomUUID().slice(0, 12)}`;
  }
  return `${prefix}-${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 8)}`;
}

export function utf8ByteSize(text = "") {
  return TEXT_ENCODER.encode(String(text || "")).length;
}

export function extractExtension(filename = "") {
  const trimmed = String(filename || "").trim();
  if (!trimmed || trimmed.startsWith(".") && trimmed.indexOf(".", 1) === -1) {
    return "";
  }
  const idx = trimmed.lastIndexOf(".");
  if (idx <= 0 || idx === trimmed.length - 1) return "";
  return trimmed.slice(idx + 1).toLowerCase();
}

export function splitNameExtension(filename = "") {
  const ext = extractExtension(filename);
  if (!ext) return { stem: filename, ext: "" };
  return {
    stem: filename.slice(0, -(ext.length + 1)),
    ext,
  };
}

export function inferFileMetadata(filename, explicitFileType = null) {
  const ext = (explicitFileType || extractExtension(filename) || "").toLowerCase();
  if (ext === "md" || ext === "markdown") {
    return { extension: ext, fileType: "md", mimeType: "text/markdown", kind: "Markdown Document", icon: "/images/txt.png" };
  }
  if (ext === "txt" || ext === "log" || ext === "csv") {
    return { extension: ext, fileType: "txt", mimeType: ext === "csv" ? "text/csv" : "text/plain", kind: ext === "csv" ? "CSV Document" : "Plain Text Document", icon: "/images/txt.png" };
  }
  if (ext === "json") {
    return { extension: "json", fileType: "json", mimeType: "application/json", kind: "JSON Document", icon: "/images/txt.png" };
  }
  if (ext === "pdf") {
    return { extension: "pdf", fileType: "pdf", mimeType: "application/pdf", kind: "PDF Document", icon: "/images/pdf.png" };
  }
  if (["png", "jpg", "jpeg", "webp", "gif", "avif", "svg"].includes(ext)) {
    const mime =
      ext === "svg"
        ? "image/svg+xml"
        : ext === "jpg"
        ? "image/jpeg"
        : `image/${ext}`;
    return {
      extension: ext,
      fileType: "img",
      mimeType: mime,
      kind: `${ext.toUpperCase()} Image`,
      icon: "/images/image.png",
    };
  }
  if (ext === "video" || ["mp4", "mov"].includes(ext)) {
    return {
      extension: ext === "video" ? "mp4" : ext,
      fileType: "video",
      mimeType: ext === "mov" ? "video/quicktime" : "video/mp4",
      kind: `${(ext === "video" ? "mp4" : ext).toUpperCase()} Video`,
      icon: "/images/image.png",
    };
  }
  if (["mp3", "wav", "m4a", "ogg", "aac", "flac", "webm"].includes(ext)) {
    const isVideoWebm = ext === "webm" && explicitFileType === "video";
    return {
      extension: ext,
      fileType: isVideoWebm ? "video" : "audio",
      mimeType: isVideoWebm
        ? "video/webm"
        : ext === "mp3"
        ? "audio/mpeg"
        : ext === "m4a"
        ? "audio/mp4"
        : `audio/${ext}`,
      kind: `${ext.toUpperCase()} ${isVideoWebm ? "Video" : "Audio"}`,
      icon: isVideoWebm ? "/images/image.png" : "/images/gal4.png",
    };
  }
  if (ext === "url" || ext === "webloc") {
    return { extension: ext, fileType: "url", mimeType: "text/uri-list", kind: "Web Location", icon: "/images/safari.png" };
  }
  if (ext === "app") {
    return { extension: "app", fileType: "app", mimeType: "application/x-macos-app", kind: "Application", icon: "/images/finder.png" };
  }
  return {
    extension: ext,
    fileType: ext || "file",
    mimeType: "application/octet-stream",
    kind: ext ? `${ext.toUpperCase()} Document` : "Document",
    icon: "/images/plain.png",
  };
}

function hasControlChars(str) {
  for (let i = 0; i < str.length; i += 1) {
    const code = str.charCodeAt(i);
    if (code < 32 || code === 127) return true;
  }
  return false;
}

export function validateNodeName(rawName) {
  const name = String(rawName ?? "").trim();
  if (!name) {
    return { valid: false, error: "Name cannot be empty." };
  }
  if (name === "." || name === "..") {
    return { valid: false, error: "Name cannot be '.' or '..'." };
  }
  if (name.length > 255) {
    return { valid: false, error: "Name cannot exceed 255 characters." };
  }
  if (/[/\\:]/.test(name) || hasControlChars(name)) {
    return {
      valid: false,
      error: "Name cannot contain '/', '\\', ':', or control characters.",
    };
  }
  return { valid: true, sanitized: name };
}

export function validateUploadFile(fileMeta, { maxBytes = MAX_UPLOAD_FILE_BYTES } = {}) {
  const nameCheck = validateNodeName(fileMeta?.name || "");
  if (!nameCheck.valid) return nameCheck;

  const ext = extractExtension(nameCheck.sanitized);
  if (!ext || BLOCKED_UPLOAD_EXTENSIONS.has(ext) || !SAFE_UPLOAD_EXTENSIONS.has(ext)) {
    return {
      valid: false,
      error: `File type ".${ext || "unknown"}" is not permitted for upload.`,
    };
  }

  const size = Number(fileMeta?.size || 0);
  if (!Number.isFinite(size) || size <= 0) {
    return { valid: false, error: size === 0 ? `"${nameCheck.sanitized}" is empty (0 bytes).` : "Invalid file size." };
  }
  if (size > maxBytes) {
    const limitMb = Math.max(1, Math.round(maxBytes / (1024 * 1024)));
    return {
      valid: false,
      error: `"${nameCheck.sanitized}" exceeds the ${limitMb} MB per-file upload limit.`,
    };
  }

  const mime = String(fileMeta?.type || "").toLowerCase();
  if (mime) {
    const allowedMime = SAFE_UPLOAD_MIME_PREFIXES.some((prefix) =>
      prefix.endsWith("/") ? mime.startsWith(prefix) : mime === prefix
    );
    if (!allowedMime && mime !== "application/octet-stream") {
      return {
        valid: false,
        error: `MIME type "${mime}" is not supported.`,
      };
    }
  }

  return { valid: true, sanitized: nameCheck.sanitized, extension: ext };
}

export function sanitizeSvgContent(svgText) {
  const raw = String(svgText || "");
  if (/<script[\s>]/i.test(raw) || /on\w+\s*=/i.test(raw) || /javascript:/i.test(raw)) {
    return {
      safe: false,
      error: "SVG contains executable scripts or event handlers and was rejected.",
    };
  }
  return { safe: true };
}

export function getChildren(nodes, parentId, { includeHidden = false } = {}) {
  const list = [];
  for (const node of Object.values(nodes)) {
    if (node.parentId === parentId) {
      if (!includeHidden && (node.isHidden || node.name.startsWith("."))) continue;
      list.push(node);
    }
  }
  return list;
}

export function hasSiblingWithName(nodes, parentId, name, excludeId = null) {
  const target = String(name || "").trim().toLowerCase();
  for (const node of Object.values(nodes)) {
    if (node.parentId === parentId && node.id !== excludeId) {
      if (node.name.trim().toLowerCase() === target) {
        return node;
      }
    }
  }
  return null;
}

export function getUniqueName(nodes, parentId, desiredName, { suffixStyle = "space" } = {}) {
  if (!hasSiblingWithName(nodes, parentId, desiredName)) {
    return desiredName;
  }
  const existingNode = nodes && Object.values(nodes).find(
    (n) => n.parentId === parentId && n.name.toLowerCase() === desiredName.toLowerCase()
  );
  const isFolder = existingNode?.type === "folder";
  const { stem, ext } = isFolder ? { stem: desiredName, ext: "" } : splitNameExtension(desiredName);

  if (suffixStyle === "copy") {
    const firstCopy = ext ? `${stem} copy.${ext}` : `${stem} copy`;
    if (!hasSiblingWithName(nodes, parentId, firstCopy)) {
      return firstCopy;
    }
    let idx = 2;
    while (idx < 1000) {
      const candidate = ext ? `${stem} copy ${idx}.${ext}` : `${stem} copy ${idx}`;
      if (!hasSiblingWithName(nodes, parentId, candidate)) {
        return candidate;
      }
      idx += 1;
    }
  }

  let idx = 2;
  while (idx < 1000) {
    const candidate = ext ? `${stem} ${idx}.${ext}` : `${stem} ${idx}`;
    if (!hasSiblingWithName(nodes, parentId, candidate)) {
      return candidate;
    }
    idx += 1;
  }
  return `${stem}-${Date.now()}${ext ? `.${ext}` : ""}`;
}

export function isDescendant(nodes, ancestorId, candidateId) {
  if (!ancestorId || !candidateId) return false;
  if (ancestorId === candidateId) return true;
  let cursor = nodes[candidateId];
  const visited = new Set();
  while (cursor && cursor.parentId) {
    if (visited.has(cursor.id)) return false;
    visited.add(cursor.id);
    if (cursor.parentId === ancestorId) return true;
    cursor = nodes[cursor.parentId];
  }
  return false;
}

export function isInTrash(nodes, nodeId) {
  if (!nodeId) return false;
  if (nodeId === SYSTEM_IDS.TRASH) return true;
  return isDescendant(nodes, SYSTEM_IDS.TRASH, nodeId);
}

/**
 * Dual-mode helper:
 * In Visitor Sandbox Mode, visitors can simulate drops, folder creation, copy/paste,
 * and moves of visitor-owned items inside any portfolio/user folder (even read-only/locked
 * portfolio folders in IndexedDB), except core OS container roots (Macintosh HD, Users,
 * Applications, Trash). Persistent system/CMS items remain untouched.
 */
export function canFolderReceiveVisitorItems(nodes, folderId) {
  const folder = nodes?.[folderId];
  if (!folder || folder.type !== "folder") return false;
  if (isInTrash(nodes, folderId)) return false;
  if (folder.origin === "visitor") return true;
  if (folder.allowVisitorChildren) return true;
  if (NON_VISITOR_SANDBOX_SYSTEM_IDS.has(folder.id)) return false;
  return true;
}

/**
 * Resolves the effective permission mode of a Finder folder for UI & store dispatch:
 * - "admin-unlocked": Admin authenticated AND server confirmed this folder is unlocked
 * - "visitor-sandbox": Simulated IndexedDB sandbox (all changes stay local to browser)
 * - "system-locked": Structural OS root directory (Applications, Users, Macintosh HD, Trash)
 */
export function getFolderOperationMode(nodes, folderId, { isAdminAuthenticated = false, unlockedFolderIds = [] } = {}) {
  const folder = nodes?.[folderId];
  if (!folder || folder.type !== "folder") return "system-locked";
  if (isAdminAuthenticated && Array.isArray(unlockedFolderIds) && unlockedFolderIds.includes(folderId)) {
    return "admin-unlocked";
  }
  if (canFolderReceiveVisitorItems(nodes, folderId)) {
    return "visitor-sandbox";
  }
  return "system-locked";
}

export function canAcceptDropTarget(
  nodes,
  targetFolderId,
  { dragNodeIds = null, isExternalFiles = false, isAdminAuthenticated = false, unlockedFolderIds = [] } = {}
) {
  const target = nodes?.[targetFolderId];
  if (!target || target.type !== "folder") return { allowed: false, kind: "none" };

  if (targetFolderId === SYSTEM_IDS.TRASH) {
    if (isExternalFiles || !Array.isArray(dragNodeIds) || dragNodeIds.length === 0) {
      return { allowed: false, kind: "none" };
    }
    const dragged = dragNodeIds.map((id) => nodes[id]).filter(Boolean);
    const allTrashable =
      dragged.length > 0 &&
      (dragged.every((d) => d.origin === "visitor" && !d.isReadOnly) ||
        (isAdminAuthenticated &&
          dragged.every((d) => d.origin === "cms" && d.cmsMeta?.cmsId && unlockedFolderIds.includes(d.parentId))));
    return { allowed: allTrashable, kind: allTrashable ? "move" : "none" };
  }

  const mode = getFolderOperationMode(nodes, targetFolderId, {
    isAdminAuthenticated,
    unlockedFolderIds,
  });
  if (mode === "system-locked") return { allowed: false, kind: "none" };

  if (isExternalFiles) {
    return { allowed: true, kind: "upload", mode };
  }

  if (!Array.isArray(dragNodeIds) || dragNodeIds.length === 0) {
    return { allowed: false, kind: "none" };
  }

  const dragged = dragNodeIds.map((id) => nodes[id]).filter(Boolean);
  if (dragged.length === 0) return { allowed: false, kind: "none" };

  for (const d of dragged) {
    if (d.id === targetFolderId || isDescendant(nodes, d.id, targetFolderId)) {
      return { allowed: false, kind: "none" };
    }
  }
  if (dragged.every((d) => d.parentId === targetFolderId)) {
    return { allowed: false, kind: "none" };
  }

  const allCms = dragged.every((d) => d.origin === "cms" && Boolean(d.cmsMeta?.cmsId));
  const allVisitor = dragged.every((d) => d.origin === "visitor");
  if (!allCms && !allVisitor) return { allowed: false, kind: "none" };

  if (allCms) {
    const canMoveCms =
      mode === "admin-unlocked" &&
      dragged.every((d) => Array.isArray(unlockedFolderIds) && unlockedFolderIds.includes(d.parentId));
    return canMoveCms ? { allowed: true, kind: "move", mode } : { allowed: false, kind: "none" };
  }

  return { allowed: true, kind: "move", mode };
}

export function getNodeAncestors(nodes, nodeId) {
  const chain = [];
  let cursor = nodes[nodeId];
  const visited = new Set();
  while (cursor) {
    if (visited.has(cursor.id)) break;
    visited.add(cursor.id);
    chain.unshift(cursor);
    cursor = cursor.parentId ? nodes[cursor.parentId] : null;
  }
  return chain;
}

export function getVirtualPath(nodes, nodeId) {
  if (!nodeId || !nodes[nodeId]) return "/";
  const chain = getNodeAncestors(nodes, nodeId);
  if (chain.length === 0) return "/";
  if (chain[0]?.id === SYSTEM_IDS.ROOT) {
    const rest = chain.slice(1).map((n) => n.name);
    return rest.length === 0 ? "/" : `/${rest.join("/")}`;
  }
  return `/${chain.map((n) => n.name).join("/")}`;
}

export function getDisplayBreadcrumbParts(nodes, nodeId) {
  return getNodeAncestors(nodes, nodeId).map((n) => ({
    id: n.id,
    name: n.name,
    type: n.type,
  }));
}

export function computeFolderStats(nodes, folderId, { includeHidden = false } = {}) {
  let directCount = 0;
  let nestedCount = 0;
  let totalSize = 0;
  const stack = [folderId];
  const visited = new Set();

  while (stack.length > 0) {
    const currentId = stack.pop();
    if (visited.has(currentId)) continue;
    visited.add(currentId);

    for (const node of Object.values(nodes)) {
      if (node.parentId !== currentId) continue;
      if (!includeHidden && (node.isHidden || node.name.startsWith("."))) continue;
      if (currentId === folderId) directCount += 1;
      nestedCount += 1;
      if (node.type === "folder") {
        stack.push(node.id);
      } else {
        totalSize += Number(node.size || 0);
      }
    }
  }

  return { directCount, nestedCount, totalSize };
}

export function createEmptyVfsState() {
  return {
    version: 1,
    nodes: {},
    trashMeta: {},
    favorites: [...DEFAULT_SIDEBAR_FAVORITES],
    customTags: [],
    recents: [],
    visitorOverlays: {},
    preferences: {
      ...DEFAULT_FINDER_PREFERENCES,
      sidebarCollapsedSections: { ...DEFAULT_FINDER_PREFERENCES.sidebarCollapsedSections },
    },
  };
}

export function createFolder(state, parentId, rawName = "untitled folder", now = new Date().toISOString()) {
  const parent = state.nodes[parentId];
  if (!parent || parent.type !== "folder") {
    return { state, error: "Target location is not a valid folder." };
  }
  if (isInTrash(state.nodes, parentId)) {
    return { state, error: "Cannot create folders inside Trash." };
  }
  if (!canFolderReceiveVisitorItems(state.nodes, parentId)) {
    return {
      state,
      error: `Cannot create folders inside "${parent.name}".`,
    };
  }

  const trimmed = String(rawName ?? "").trim() || "untitled folder";
  const check = validateNodeName(trimmed);
  if (!check.valid) return { state, error: check.error };

  const uniqueName = getUniqueName(state.nodes, parentId, check.sanitized);
  const id = createFinderId("dir");
  const node = {
    id,
    parentId,
    name: uniqueName,
    type: "folder",
    kind: "Folder",
    mimeType: "inode/directory",
    extension: "",
    size: 0,
    createdAt: now,
    modifiedAt: now,
    isHidden: uniqueName.startsWith("."),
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
    icon: "/images/folder.png",
    subtitle: null,
    techStack: null,
    summary: null,
    origin: "visitor",
    isReadOnly: false,
    isProtectedFolder: false,
    allowVisitorChildren: true,
    cmsMeta: null,
    displayOrder: null,
  };

  return {
    node,
    state: {
      ...state,
      nodes: {
        ...state.nodes,
        [id]: node,
      },
    },
  };
}

export function createFile(
  state,
  parentId,
  {
    name = "untitled.txt",
    content = "",
    fileType = null,
    blobKey = null,
    size = null,
    mimeType = null,
    assetUrl = null,
  } = {},
  now = new Date().toISOString()
) {
  const parent = state.nodes[parentId];
  if (!parent || parent.type !== "folder") {
    return { state, error: "Target location is not a valid folder." };
  }
  if (isInTrash(state.nodes, parentId)) {
    return { state, error: "Cannot create files inside Trash." };
  }
  if (!canFolderReceiveVisitorItems(state.nodes, parentId)) {
    return {
      state,
      error: `Cannot create files inside "${parent.name}".`,
    };
  }

  const check = validateNodeName(name);
  if (!check.valid) return { state, error: check.error };

  const ext = extractExtension(check.sanitized);
  if (BLOCKED_UPLOAD_EXTENSIONS.has(ext)) {
    return { state, error: `Executable or script type ".${ext}" cannot be created.` };
  }

  const uniqueName = getUniqueName(state.nodes, parentId, check.sanitized);
  const meta = inferFileMetadata(uniqueName, fileType);
  const textContent = typeof content === "string" ? content : "";
  const computedSize = size !== null && Number.isFinite(Number(size))
    ? Number(size)
    : utf8ByteSize(textContent);

  const id = createFinderId("file");
  const node = {
    id,
    parentId,
    name: uniqueName,
    type: "file",
    kind: meta.kind,
    mimeType: mimeType || meta.mimeType,
    extension: meta.extension,
    fileType: meta.fileType,
    size: computedSize,
    createdAt: now,
    modifiedAt: now,
    isHidden: uniqueName.startsWith("."),
    isFavorite: false,
    tags: [],
    comments: "",
    hideExtension: false,
    content: textContent,
    blobKey,
    assetUrl,
    href: null,
    internalUrl: null,
    appTarget: null,
    icon: meta.icon,
    subtitle: null,
    techStack: null,
    summary: null,
    origin: "visitor",
    isReadOnly: false,
    isProtectedFolder: false,
    allowVisitorChildren: false,
    cmsMeta: null,
    displayOrder: null,
  };

  return {
    node,
    state: {
      ...state,
      nodes: {
        ...state.nodes,
        [id]: node,
      },
    },
  };
}

export function renameNode(state, nodeId, rawNewName, now = new Date().toISOString()) {
  const node = state.nodes[nodeId];
  if (!node) return { state, error: "Item not found." };
  if (node.isReadOnly || node.isProtectedFolder || node.origin !== "visitor") {
    return {
      state,
      error: `"${node.name}" is a protected portfolio item and cannot be renamed.`,
    };
  }
  if (isInTrash(state.nodes, nodeId)) {
    return { state, error: "Restore the item from Trash before renaming it." };
  }

  const check = validateNodeName(rawNewName);
  if (!check.valid) return { state, error: check.error };

  let finalName = check.sanitized;
  // Preserve extension if user edited stem while hideExtension is enabled or didn't type an extension on a file
  if (node.type === "file" && node.hideExtension && node.extension && !extractExtension(finalName)) {
    finalName = `${finalName}.${node.extension}`;
  }

  if (finalName === node.name) {
    return { state, node };
  }

  const collision = hasSiblingWithName(state.nodes, node.parentId, finalName, nodeId);
  if (collision) {
    return {
      state,
      error: `The name "${finalName}" is already taken in this folder. Please choose a different name.`,
    };
  }

  const meta = node.type === "file" ? inferFileMetadata(finalName) : null;
  const updated = {
    ...node,
    name: finalName,
    isHidden: finalName.startsWith("."),
    modifiedAt: now,
    ...(meta
      ? {
          extension: meta.extension,
          fileType: meta.fileType,
          mimeType: node.blobKey && node.mimeType ? node.mimeType : meta.mimeType,
          kind: meta.kind,
          icon: meta.icon,
        }
      : {}),
  };

  return {
    node: updated,
    state: {
      ...state,
      nodes: {
        ...state.nodes,
        [nodeId]: updated,
      },
    },
  };
}

export function updateFileContent(state, nodeId, newContent, now = new Date().toISOString()) {
  const node = state.nodes[nodeId];
  if (!node || node.type !== "file") {
    return { state, error: "File not found." };
  }
  if (node.isReadOnly || node.origin !== "visitor") {
    return {
      state,
      error: `"${node.name}" is a read-only portfolio document. Copy it to Documents to make edits.`,
    };
  }
  const text = String(newContent ?? "");
  const updated = {
    ...node,
    content: text,
    size: utf8ByteSize(text),
    modifiedAt: now,
  };
  return {
    node: updated,
    state: {
      ...state,
      nodes: {
        ...state.nodes,
        [nodeId]: updated,
      },
    },
  };
}

function normalizeTopLevelSelection(nodes, rawIds) {
  const idSet = new Set((rawIds || []).filter((id) => Boolean(nodes[id])));
  const topIds = [];
  for (const id of idSet) {
    let ancestorSelected = false;
    let cursor = nodes[id];
    const visited = new Set();
    while (cursor?.parentId) {
      if (visited.has(cursor.id)) break;
      visited.add(cursor.id);
      if (idSet.has(cursor.parentId)) {
        ancestorSelected = true;
        break;
      }
      cursor = nodes[cursor.parentId];
    }
    if (!ancestorSelected) {
      topIds.push(id);
    }
  }
  return topIds;
}

function cloneSubtreeInto(nodesMap, sourceId, targetParentId, assignedName, now, clonedIdsOut) {
  const src = nodesMap[sourceId];
  if (!src) return null;
  const newId = createFinderId(src.type === "folder" ? "dir" : "file");
  const clone = {
    ...src,
    id: newId,
    parentId: targetParentId,
    name: assignedName ?? src.name,
    createdAt: now,
    modifiedAt: now,
    origin: "visitor",
    isReadOnly: false,
    isProtectedFolder: false,
    allowVisitorChildren: src.type === "folder",
    cmsMeta: null,
    // Keep assetUrl if cloning a portfolio image/pdf reference so preview works, while making metadata visitor-owned
  };
  nodesMap[newId] = clone;
  clonedIdsOut.push(newId);

  if (src.type === "folder") {
    const children = Object.values(nodesMap).filter((n) => n.parentId === sourceId);
    for (const child of children) {
      cloneSubtreeInto(nodesMap, child.id, newId, child.name, now, clonedIdsOut);
    }
  }
  return clone;
}

function removeSubtree(nodesMap, rootId, collectedBlobKeys = []) {
  const toDelete = [];
  const stack = [rootId];
  const visited = new Set();
  while (stack.length > 0) {
    const id = stack.pop();
    if (visited.has(id) || !nodesMap[id]) continue;
    visited.add(id);
    toDelete.push(id);
    for (const child of Object.values(nodesMap)) {
      if (child.parentId === id) {
        stack.push(child.id);
      }
    }
  }
  for (const id of toDelete) {
    if (nodesMap[id]?.blobKey) {
      collectedBlobKeys.push(nodesMap[id].blobKey);
    }
    delete nodesMap[id];
  }
  return toDelete;
}

export function duplicateNodes(state, rawIds, now = new Date().toISOString()) {
  const topIds = normalizeTopLevelSelection(state.nodes, rawIds);
  if (topIds.length === 0) return { state, createdIds: [], error: "No items selected." };

  const nextNodes = { ...state.nodes };
  const createdIds = [];

  for (const id of topIds) {
    const src = nextNodes[id];
    if (!src || !src.parentId) continue;
    const parent = nextNodes[src.parentId];
    if (!parent || !canFolderReceiveVisitorItems(nextNodes, parent.id) || isInTrash(nextNodes, parent.id)) {
      return {
        state,
        createdIds: [],
        error: `Cannot duplicate "${src.name}" in "${parent?.name || ""}".`,
      };
    }
    const copyName = getUniqueName(nextNodes, src.parentId, src.name, { suffixStyle: "copy" });
    cloneSubtreeInto(nextNodes, src.id, src.parentId, copyName, now, createdIds);
  }

  return {
    createdIds,
    state: {
      ...state,
      nodes: nextNodes,
    },
  };
}

export function copyNodesToFolder(
  state,
  rawIds,
  targetFolderId,
  { conflictStrategy = "ask", now = new Date().toISOString() } = {}
) {
  const target = state.nodes[targetFolderId];
  if (!target || target.type !== "folder") {
    return { state, createdIds: [], error: "Destination is not a valid folder." };
  }
  if (isInTrash(state.nodes, targetFolderId)) {
    return { state, createdIds: [], error: "Cannot paste items into Trash." };
  }
  if (!canFolderReceiveVisitorItems(state.nodes, targetFolderId)) {
    return {
      state,
      createdIds: [],
      error: `Cannot paste items into "${target.name}".`,
    };
  }

  const topIds = normalizeTopLevelSelection(state.nodes, rawIds);
  if (topIds.length === 0) return { state, createdIds: [], error: "No items to copy." };

  for (const id of topIds) {
    if (isDescendant(state.nodes, id, targetFolderId)) {
      return {
        state,
        createdIds: [],
        error: `Cannot copy "${state.nodes[id].name}" inside itself.`,
      };
    }
  }

  const conflictingItems = [];
  for (const id of topIds) {
    const src = state.nodes[id];
    const existing = hasSiblingWithName(state.nodes, targetFolderId, src.name);
    if (existing) {
      conflictingItems.push({ sourceId: id, name: src.name, existingId: existing.id });
    }
  }

  if (conflictingItems.length > 0 && conflictStrategy === "ask") {
    return {
      state,
      createdIds: [],
      conflict: {
        mode: "copy",
        targetFolderId,
        sourceIds: topIds,
        conflictingItems,
      },
    };
  }

  const nextNodes = { ...state.nodes };
  const createdIds = [];
  const deletedBlobKeys = [];

  for (const id of topIds) {
    const src = state.nodes[id];
    const existing = hasSiblingWithName(nextNodes, targetFolderId, src.name);
    if (existing) {
      if (conflictStrategy === "skip") continue;
      if (conflictStrategy === "replace") {
        if (existing.isReadOnly || existing.isProtectedFolder || existing.origin !== "visitor") {
          return { state, createdIds: [], error: `Cannot replace protected item "${existing.name}".` };
        }
        removeSubtree(nextNodes, existing.id, deletedBlobKeys);
        cloneSubtreeInto(nextNodes, id, targetFolderId, src.name, now, createdIds);
      } else {
        // keepBoth
        const uniqueName = getUniqueName(nextNodes, targetFolderId, src.name, { suffixStyle: "copy" });
        cloneSubtreeInto(nextNodes, id, targetFolderId, uniqueName, now, createdIds);
      }
    } else {
      cloneSubtreeInto(nextNodes, id, targetFolderId, src.name, now, createdIds);
    }
  }

  return {
    createdIds,
    deletedBlobKeys,
    state: {
      ...state,
      nodes: nextNodes,
    },
  };
}

export function moveNodesToFolder(
  state,
  rawIds,
  targetFolderId,
  { conflictStrategy = "ask", now = new Date().toISOString() } = {}
) {
  if (targetFolderId === SYSTEM_IDS.TRASH) {
    return moveToTrash(state, rawIds, now);
  }

  const target = state.nodes[targetFolderId];
  if (!target || target.type !== "folder") {
    return { state, movedIds: [], error: "Destination is not a valid folder." };
  }
  if (isInTrash(state.nodes, targetFolderId)) {
    return { state, movedIds: [], error: "Cannot move items into a folder inside Trash." };
  }
  if (!canFolderReceiveVisitorItems(state.nodes, targetFolderId)) {
    return {
      state,
      movedIds: [],
      error: `Cannot move items into "${target.name}".`,
    };
  }

  const topIds = normalizeTopLevelSelection(state.nodes, rawIds);
  if (topIds.length === 0) return { state, movedIds: [], error: "No items to move." };

  for (const id of topIds) {
    const src = state.nodes[id];
    if (src.isReadOnly || src.isProtectedFolder || src.origin !== "visitor") {
      return {
        state,
        movedIds: [],
        error: `"${src.name}" is a protected portfolio item and cannot be moved.`,
      };
    }
    if (isDescendant(state.nodes, id, targetFolderId)) {
      return {
        state,
        movedIds: [],
        error: `Cannot move folder "${src.name}" into itself or one of its subfolders.`,
      };
    }
  }

  const effectiveIds = topIds.filter((id) => state.nodes[id].parentId !== targetFolderId);
  if (effectiveIds.length === 0) {
    return { state, movedIds: [] };
  }

  const conflictingItems = [];
  for (const id of effectiveIds) {
    const src = state.nodes[id];
    const existing = hasSiblingWithName(state.nodes, targetFolderId, src.name, id);
    if (existing) {
      conflictingItems.push({ sourceId: id, name: src.name, existingId: existing.id });
    }
  }

  if (conflictingItems.length > 0 && conflictStrategy === "ask") {
    return {
      state,
      movedIds: [],
      conflict: {
        mode: "move",
        targetFolderId,
        sourceIds: effectiveIds,
        conflictingItems,
      },
    };
  }

  const nextNodes = { ...state.nodes };
  const nextTrashMeta = { ...state.trashMeta };
  const movedIds = [];
  const deletedBlobKeys = [];

  for (const id of effectiveIds) {
    const src = nextNodes[id];
    if (!src) continue;
    const existing = hasSiblingWithName(nextNodes, targetFolderId, src.name, id);
    let nextName = src.name;
    if (existing) {
      if (conflictStrategy === "skip") continue;
      if (conflictStrategy === "replace") {
        if (existing.isReadOnly || existing.isProtectedFolder || existing.origin !== "visitor") {
          return { state, movedIds: [], error: `Cannot replace protected item "${existing.name}".` };
        }
        removeSubtree(nextNodes, existing.id, deletedBlobKeys);
      } else {
        nextName = getUniqueName(nextNodes, targetFolderId, src.name, { suffixStyle: "copy" });
      }
    }
    nextNodes[id] = {
      ...src,
      parentId: targetFolderId,
      name: nextName,
      modifiedAt: now,
    };
    delete nextTrashMeta[id];
    movedIds.push(id);
  }

  return {
    movedIds,
    deletedBlobKeys,
    state: {
      ...state,
      nodes: nextNodes,
      trashMeta: nextTrashMeta,
    },
  };
}

export function moveToTrash(state, rawIds, now = new Date().toISOString()) {
  const topIds = normalizeTopLevelSelection(state.nodes, rawIds);
  if (topIds.length === 0) return { state, trashedIds: [], error: "No items selected." };

  for (const id of topIds) {
    const node = state.nodes[id];
    if (!node) continue;
    if (node.isReadOnly || node.isProtectedFolder || node.origin !== "visitor") {
      return {
        state,
        trashedIds: [],
        error: `"${node.name}" is a system-managed portfolio item and cannot be deleted.`,
      };
    }
    if (isInTrash(state.nodes, id)) {
      return {
        state,
        trashedIds: [],
        error: `"${node.name}" is already in Trash.`,
      };
    }
  }

  const nextNodes = { ...state.nodes };
  const nextTrashMeta = { ...state.trashMeta };
  const trashedIds = [];

  for (const id of topIds) {
    const node = nextNodes[id];
    const originalParent = node.parentId ? nextNodes[node.parentId] : null;
    const originalPath = getVirtualPath(nextNodes, id);
    const trashName = getUniqueName(nextNodes, SYSTEM_IDS.TRASH, node.name, { suffixStyle: "space" });

    nextTrashMeta[id] = {
      originalParentId: node.parentId,
      originalName: node.name,
      originalPath,
      deletedFromName: originalParent?.name || "Documents",
      deletedAt: now,
    };

    nextNodes[id] = {
      ...node,
      parentId: SYSTEM_IDS.TRASH,
      name: trashName,
      modifiedAt: now,
    };
    trashedIds.push(id);
  }

  return {
    trashedIds,
    state: {
      ...state,
      nodes: nextNodes,
      trashMeta: nextTrashMeta,
    },
  };
}

export function restoreFromTrash(state, rawIds, now = new Date().toISOString()) {
  const topIds = normalizeTopLevelSelection(state.nodes, rawIds).filter(
    (id) => state.nodes[id]?.parentId === SYSTEM_IDS.TRASH
  );
  if (topIds.length === 0) {
    return { state, restoredIds: [], usedFallback: false, error: "Select items in Trash to restore." };
  }

  const nextNodes = { ...state.nodes };
  const nextTrashMeta = { ...state.trashMeta };
  const restoredIds = [];
  let usedFallback = false;

  for (const id of topIds) {
    const node = nextNodes[id];
    if (!node || node.isReadOnly || node.origin !== "visitor") continue;

    const meta = nextTrashMeta[id];
    let targetParentId = meta?.originalParentId;
    const candidateParent = targetParentId ? nextNodes[targetParentId] : null;

    if (
      !candidateParent ||
      candidateParent.type !== "folder" ||
      !canFolderReceiveVisitorItems(nextNodes, targetParentId) ||
      isInTrash(nextNodes, targetParentId)
    ) {
      targetParentId = SYSTEM_IDS.DOCUMENTS;
      usedFallback = true;
    }

    const desiredName = meta?.originalName || node.name;
    const restoredName = getUniqueName(nextNodes, targetParentId, desiredName, { suffixStyle: "copy" });
    nextNodes[id] = {
      ...node,
      parentId: targetParentId,
      name: restoredName,
      modifiedAt: now,
    };
    delete nextTrashMeta[id];
    restoredIds.push(id);
  }

  return {
    restoredIds,
    usedFallback,
    state: {
      ...state,
      nodes: nextNodes,
      trashMeta: nextTrashMeta,
    },
  };
}

export function permanentlyDeleteFromTrash(state, rawIds) {
  const topIds = normalizeTopLevelSelection(state.nodes, rawIds).filter((id) =>
    isInTrash(state.nodes, id) && id !== SYSTEM_IDS.TRASH
  );
  if (topIds.length === 0) {
    return { state, deletedIds: [], deletedBlobKeys: [], error: "No Trash items selected." };
  }

  for (const id of topIds) {
    const node = state.nodes[id];
    if (node.isReadOnly || node.origin !== "visitor") {
      return {
        state,
        deletedIds: [],
        deletedBlobKeys: [],
        error: `"${node.name}" is a protected portfolio archive item and cannot be deleted.`,
      };
    }
  }

  const nextNodes = { ...state.nodes };
  const nextTrashMeta = { ...state.trashMeta };
  const deletedIds = [];
  const deletedBlobKeys = [];

  for (const id of topIds) {
    const removed = removeSubtree(nextNodes, id, deletedBlobKeys);
    for (const remId of removed) {
      delete nextTrashMeta[remId];
      deletedIds.push(remId);
    }
  }

  return {
    deletedIds,
    deletedBlobKeys,
    state: {
      ...state,
      nodes: nextNodes,
      trashMeta: nextTrashMeta,
    },
  };
}

export function deleteVisitorNodeImmediately(state, nodeId) {
  const node = state.nodes?.[nodeId];
  if (!node || node.isReadOnly || node.isProtectedFolder || node.origin !== "visitor") {
    return { state, deletedIds: [], deletedBlobKeys: [] };
  }
  const nextNodes = { ...state.nodes };
  const nextTrashMeta = { ...state.trashMeta };
  const deletedBlobKeys = [];
  const deletedIds = removeSubtree(nextNodes, nodeId, deletedBlobKeys);
  for (const remId of deletedIds) {
    delete nextTrashMeta[remId];
  }
  return {
    deletedIds,
    deletedBlobKeys,
    state: {
      ...state,
      nodes: nextNodes,
      trashMeta: nextTrashMeta,
    },
  };
}

export function emptyTrash(state) {
  const visitorTrashIds = Object.values(state.nodes)
    .filter((n) => n.parentId === SYSTEM_IDS.TRASH && n.origin === "visitor" && !n.isReadOnly)
    .map((n) => n.id);

  if (visitorTrashIds.length === 0) {
    return { state, deletedIds: [], deletedBlobKeys: [] };
  }
  return permanentlyDeleteFromTrash(state, visitorTrashIds);
}

export function applyNodeTags(state, rawIds, nextTags, { mode = "set" } = {}) {
  const ids = (rawIds || []).filter((id) => Boolean(state.nodes[id]));
  if (ids.length === 0) return state;

  const nextNodes = { ...state.nodes };
  const nextOverlays = { ...state.visitorOverlays };

  for (const id of ids) {
    const node = nextNodes[id];
    const current = Array.isArray(node.tags) ? node.tags : [];
    let updatedTags;
    if (mode === "add") {
      updatedTags = Array.from(new Set([...current, ...nextTags]));
    } else if (mode === "remove") {
      const rem = new Set(nextTags);
      updatedTags = current.filter((t) => !rem.has(t));
    } else {
      updatedTags = Array.from(new Set(nextTags));
    }

    nextNodes[id] = { ...node, tags: updatedTags };
    if (node.origin !== "visitor") {
      nextOverlays[id] = { ...(nextOverlays[id] || {}), tags: updatedTags };
    }
  }

  return {
    ...state,
    nodes: nextNodes,
    visitorOverlays: nextOverlays,
  };
}

export function updateNodeComments(state, nodeId, comments) {
  const node = state.nodes[nodeId];
  if (!node) return state;
  const cleanComments = String(comments ?? "").slice(0, 2000);
  const nextNodes = {
    ...state.nodes,
    [nodeId]: { ...node, comments: cleanComments },
  };
  const nextOverlays = { ...state.visitorOverlays };
  if (node.origin !== "visitor") {
    nextOverlays[nodeId] = { ...(nextOverlays[nodeId] || {}), comments: cleanComments };
  }
  return {
    ...state,
    nodes: nextNodes,
    visitorOverlays: nextOverlays,
  };
}

export function updateNodeExtensionVisibility(state, nodeId, hideExtension) {
  const node = state.nodes[nodeId];
  if (!node || node.isReadOnly || node.origin !== "visitor") return state;
  return {
    ...state,
    nodes: {
      ...state.nodes,
      [nodeId]: { ...node, hideExtension: Boolean(hideExtension) },
    },
  };
}

export function createCustomTag(state, name, color = "#007aff") {
  const clean = String(name || "").trim();
  if (!clean) return { state, error: "Tag name cannot be empty." };
  const allTags = [...BUILTIN_TAGS, ...(state.customTags || [])];
  if (allTags.some((t) => t.name.toLowerCase() === clean.toLowerCase())) {
    return { state, error: `Tag "${clean}" already exists.` };
  }
  const tag = {
    id: `custom-${clean.toLowerCase().replace(/[^a-z0-9]+/g, "-")}-${Date.now().toString(36).slice(-4)}`,
    name: clean.slice(0, 32),
    color,
  };
  return {
    tag,
    state: {
      ...state,
      customTags: [...(state.customTags || []), tag],
    },
  };
}

export function resolveVirtualPath(state, rawPath, currentFolderId = SYSTEM_IDS.HOME) {
  const input = String(rawPath ?? "").trim();
  if (!input) {
    return { error: "Enter a folder path." };
  }
  if (hasControlChars(input) || input.includes("\\")) {
    return { error: "The folder can't be found." };
  }

  let cursorId;
  let segments;

  if (input === "~" || input.startsWith("~/")) {
    cursorId = SYSTEM_IDS.HOME;
    segments = input.slice(1).split("/").filter(Boolean);
  } else if (input.startsWith("/")) {
    cursorId = SYSTEM_IDS.ROOT;
    segments = input.split("/").filter(Boolean);
    // Allow optional leading "Macintosh HD"
    if (segments[0]?.toLowerCase() === "macintosh hd") {
      segments = segments.slice(1);
    }
  } else {
    cursorId = state.nodes[currentFolderId] ? currentFolderId : SYSTEM_IDS.HOME;
    segments = input.split("/").filter(Boolean);
  }

  for (const seg of segments) {
    if (seg === ".") continue;
    if (seg === "..") {
      const cur = state.nodes[cursorId];
      if (!cur || !cur.parentId) {
        return { error: "Cannot traverse above Macintosh HD." };
      }
      cursorId = cur.parentId;
      continue;
    }

    const children = getChildren(state.nodes, cursorId, { includeHidden: true });
    const match = children.find(
      (c) => c.type === "folder" && c.name.toLowerCase() === seg.toLowerCase()
    );
    if (!match) {
      return { error: `The folder "${input}" can't be found.` };
    }
    cursorId = match.id;
  }

  const resolved = state.nodes[cursorId];
  if (!resolved || resolved.type !== "folder") {
    return { error: `The folder "${input}" can't be found.` };
  }
  return { folderId: resolved.id, node: resolved };
}

export function matchesFilter(node, filterId, state) {
  if (!filterId || filterId === "all") return true;
  if (filterId === "folders") return node.type === "folder";
  if (filterId === "documents") {
    return node.type === "file" && ["txt", "md", "json", "pdf"].includes(node.fileType);
  }
  if (filterId === "images") return node.type === "file" && node.fileType === "img";
  if (filterId === "audio") return node.type === "file" && node.fileType === "audio";
  if (filterId === "pdf") return node.type === "file" && node.fileType === "pdf";
  if (filterId === "favorites") {
    return Boolean(node.isFavorite || (state?.favorites || []).includes(node.id));
  }
  if (filterId === "tagged") return Array.isArray(node.tags) && node.tags.length > 0;
  if (filterId === "recent") {
    const ageMs = Date.now() - new Date(node.modifiedAt || node.createdAt || 0).getTime();
    return ageMs <= 7 * 24 * 60 * 60 * 1000;
  }
  return true;
}

export function searchNodes(
  state,
  rawQuery,
  {
    scope = "all", // 'current' | 'subtree' | 'all'
    currentFolderId = SYSTEM_IDS.PROJECTS,
    filter = "all",
    includeHidden = false,
  } = {}
) {
  const query = String(rawQuery || "").trim().toLowerCase();
  const candidates = [];

  for (const node of Object.values(state.nodes)) {
    if (node.id === SYSTEM_IDS.ROOT || node.id === SYSTEM_IDS.USERS) continue;
    if (!includeHidden && (node.isHidden || node.name.startsWith("."))) continue;
    // Exclude Trash from global search unless currently inside Trash
    if (currentFolderId !== SYSTEM_IDS.TRASH && isInTrash(state.nodes, node.id)) continue;

    if (scope === "current" && node.parentId !== currentFolderId) continue;
    if (
      scope === "subtree" &&
      (node.id === currentFolderId || !isDescendant(state.nodes, currentFolderId, node.id))
    ) {
      continue;
    }

    if (!matchesFilter(node, filter, state)) continue;
    candidates.push(node);
  }

  if (!query) return candidates;

  const allTags = [...BUILTIN_TAGS, ...(state.customTags || [])];
  const tagNameMap = new Map(allTags.map((t) => [t.id, t.name.toLowerCase()]));

  const scored = [];
  for (const node of candidates) {
    const nameLower = node.name.toLowerCase();
    const extLower = (node.extension || "").toLowerCase();
    const kindLower = (node.kind || "").toLowerCase();
    const parentName = node.parentId ? (state.nodes[node.parentId]?.name || "").toLowerCase() : "";
    const tagNames = (node.tags || []).map((t) => tagNameMap.get(t) || t.toLowerCase()).join(" ");
    const textSnippet = [node.subtitle, node.summary, ...(node.techStack || []), node.content]
      .filter(Boolean)
      .join(" ")
      .toLowerCase();

    let score = 0;
    if (nameLower === query) score += 100;
    else if (nameLower.startsWith(query)) score += 70;
    else if (nameLower.includes(query)) score += 45;

    if (extLower && (extLower === query || `.${extLower}` === query)) score += 30;
    if (kindLower.includes(query)) score += 20;
    if (tagNames.includes(query)) score += 25;
    if (parentName.includes(query)) score += 12;
    if (textSnippet.includes(query)) score += 15;

    if (score > 0) {
      scored.push({ node, score });
    }
  }

  scored.sort((a, b) => b.score - a.score || a.node.name.localeCompare(b.node.name));
  return scored.map((entry) => entry.node);
}

const collator = new Intl.Collator(undefined, { numeric: true, sensitivity: "base" });

export function sortNodes(items, sortBy = "name", sortDir = "asc") {
  const dir = sortDir === "desc" ? -1 : 1;
  return [...items].sort((a, b) => {
    // In Name sort, keep folders cleanly grouped before files or sort naturally
    if (sortBy === "name") {
      if (a.type !== b.type) {
        return a.type === "folder" ? -1 : 1;
      }
      return collator.compare(a.name, b.name) * dir;
    }
    if (sortBy === "size") {
      const sa = a.type === "folder" ? -1 : Number(a.size || 0);
      const sb = b.type === "folder" ? -1 : Number(b.size || 0);
      return (sa - sb) * dir || collator.compare(a.name, b.name);
    }
    if (sortBy === "modifiedAt" || sortBy === "createdAt") {
      const ta = new Date(a[sortBy] || 0).getTime();
      const tb = new Date(b[sortBy] || 0).getTime();
      return (ta - tb) * dir || collator.compare(a.name, b.name);
    }
    if (sortBy === "kind") {
      return collator.compare(a.kind || "", b.kind || "") * dir || collator.compare(a.name, b.name);
    }
    if (sortBy === "tags") {
      const ta = (a.tags || []).join(",");
      const tb = (b.tags || []).join(",");
      return collator.compare(ta, tb) * dir || collator.compare(a.name, b.name);
    }
    return collator.compare(a.name, b.name) * dir;
  });
}

function getDateBucketLabel(iso) {
  const ts = new Date(iso || 0).getTime();
  if (!ts) return "Unknown Date";
  const now = new Date();
  const todayStart = new Date(now.getFullYear(), now.getMonth(), now.getDate()).getTime();
  const dayMs = 24 * 60 * 60 * 1000;
  if (ts >= todayStart) return "Today";
  if (ts >= todayStart - dayMs) return "Yesterday";
  if (ts >= todayStart - 7 * dayMs) return "Previous 7 Days";
  if (ts >= todayStart - 30 * dayMs) return "Previous 30 Days";
  return "Earlier";
}

export function groupNodes(items, groupBy = "none", customTags = []) {
  if (!groupBy || groupBy === "none") {
    return [{ key: "all", label: null, items }];
  }

  const allTags = [...BUILTIN_TAGS, ...customTags];
  const tagMap = new Map(allTags.map((t) => [t.id, t.name]));
  const buckets = new Map();

  for (const item of items) {
    let key = "Other";
    if (groupBy === "kind") {
      key = item.type === "folder" ? "Folders" : item.kind || "Documents";
    } else if (groupBy === "modifiedAt") {
      key = getDateBucketLabel(item.modifiedAt);
    } else if (groupBy === "createdAt") {
      key = getDateBucketLabel(item.createdAt);
    } else if (groupBy === "tags") {
      const firstTag = item.tags?.[0];
      key = firstTag ? tagMap.get(firstTag) || firstTag : "Untagged";
    }
    if (!buckets.has(key)) buckets.set(key, []);
    buckets.get(key).push(item);
  }

  return Array.from(buckets.entries()).map(([key, groupedItems]) => ({
    key,
    label: key,
    items: groupedItems,
  }));
}

export function formatFileSize(bytes = 0) {
  const n = Number(bytes || 0);
  if (n < 1024) return `${n} B`;
  if (n < 1024 * 1024) return `${(n / 1024).toFixed(1)} KB`;
  if (n < 1024 * 1024 * 1024) return `${(n / (1024 * 1024)).toFixed(1)} MB`;
  return `${(n / (1024 * 1024 * 1024)).toFixed(2)} GB`;
}

export function formatDisplayName(node) {
  if (!node) return "";
  if (node.type === "file" && node.hideExtension && node.extension) {
    return splitNameExtension(node.name).stem;
  }
  return node.name;
}
