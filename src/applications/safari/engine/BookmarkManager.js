import {
  createBookmarkRecord,
  createReadingListRecord,
  generateSafariId,
} from "../types/safariTypes.js";

export function isUrlBookmarked(bookmarks, url) {
  if (!url) return false;
  return bookmarks.some((b) => b.url === url);
}

export function addBookmarkItem(bookmarks, { title, url, favicon, folderId = "favorites" }) {
  const existing = bookmarks.find((b) => b.url === url && b.folderId === folderId);
  if (existing) return bookmarks;
  return [createBookmarkRecord({ title, url, favicon, folderId }), ...bookmarks];
}

export function updateBookmarkItem(bookmarks, id, patch) {
  return bookmarks.map((b) => (b.id === id ? { ...b, ...patch } : b));
}

export function removeBookmarkItem(bookmarks, id) {
  return bookmarks.filter((b) => b.id !== id);
}

export function removeBookmarkByUrl(bookmarks, url) {
  return bookmarks.filter((b) => b.url !== url);
}

export function reorderBookmarks(bookmarks, fromId, toId) {
  const fromIdx = bookmarks.findIndex((b) => b.id === fromId);
  const toIdx = bookmarks.findIndex((b) => b.id === toId);
  if (fromIdx === -1 || toIdx === -1 || fromIdx === toIdx) return bookmarks;
  const copy = [...bookmarks];
  const [moved] = copy.splice(fromIdx, 1);
  copy.splice(toIdx, 0, moved);
  return copy;
}

export function createBookmarkFolder(folders, name) {
  const clean = String(name || "").trim();
  if (!clean) return folders;
  return [...folders, { id: generateSafariId("folder"), name: clean }];
}

export function addReadingListEntry(readingList, { title, url, favicon }) {
  if (!url) return readingList;
  const exists = readingList.some((item) => item.url === url);
  if (exists) return readingList;
  return [createReadingListRecord({ title, url, favicon }), ...readingList];
}

export function toggleReadingListRead(readingList, id) {
  return readingList.map((item) =>
    item.id === id ? { ...item, isRead: !item.isRead } : item
  );
}

export function markReadingListError(readingList, url, inaccessible = true) {
  return readingList.map((item) =>
    item.url === url ? { ...item, inaccessible } : item
  );
}

export function removeReadingListEntry(readingList, id) {
  return readingList.filter((item) => item.id !== id);
}
