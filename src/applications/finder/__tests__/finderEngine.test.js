import assert from "node:assert/strict";
import test from "node:test";
import {
  buildInitialVisitorStarterNodes,
  buildSystemAndCmsNodes,
  mergeSystemAndVisitorState,
  resolveLegacyFinderTarget,
} from "../engine/cmsSync.js";
import {
  createMemoryFinderStorage,
  validateAndMigratePersistedState,
} from "../engine/finderStorage.js";
import {
  applyNodeTags,
  canAcceptDropTarget,
  canFolderReceiveVisitorItems,
  copyNodesToFolder,
  createCustomTag,
  createEmptyVfsState,
  createFile,
  createFolder,
  duplicateNodes,
  emptyTrash,
  getChildren,
  getFolderOperationMode,
  getVirtualPath,
  groupNodes,
  moveNodesToFolder,
  moveToTrash,
  permanentlyDeleteFromTrash,
  renameNode,
  resolveVirtualPath,
  restoreFromTrash,
  sanitizeSvgContent,
  searchNodes,
  sortNodes,
  updateFileContent,
  validateUploadFile,
} from "../engine/vfsEngine.js";
import { buildZipArchive } from "../engine/zipExport.js";
import { setFinderStorageBackend, useFinderStore } from "../store/finderStore.js";
import { SYSTEM_IDS } from "../types/finderTypes.js";

function buildTestVfsState() {
  const base = createEmptyVfsState();
  const sysNodes = buildSystemAndCmsNodes(null);
  const starters = buildInitialVisitorStarterNodes("2026-12-10T10:00:00.000Z");
  return {
    ...base,
    nodes: { ...sysNodes, ...starters },
  };
}

test("VFS: create nested folders, create files, and prevent duplicate or invalid names", () => {
  let state = buildTestVfsState();

  const f1 = createFolder(state, SYSTEM_IDS.DOCUMENTS, "Work Notes");
  assert.ok(f1.node);
  assert.equal(f1.node.name, "Work Notes");
  state = f1.state;

  const sub = createFolder(state, f1.node.id, "2026");
  assert.ok(sub.node);
  assert.equal(sub.node.parentId, f1.node.id);
  state = sub.state;

  const doc = createFile(state, sub.node.id, {
    name: "roadmap.md",
    content: "# Roadmap\n- Phase 1",
    fileType: "md",
  });
  assert.ok(doc.node);
  assert.equal(doc.node.fileType, "md");
  state = doc.state;

  // Auto-disambiguate default/createFolder collisions
  const f1Dup = createFolder(state, SYSTEM_IDS.DOCUMENTS, "Work Notes");
  assert.equal(f1Dup.node.name, "Work Notes 2");

  // Reject invalid names
  const bad1 = renameNode(state, doc.node.id, "bad/name.md");
  assert.ok(bad1.error);
  const bad2 = renameNode(state, doc.node.id, "..");
  assert.ok(bad2.error);
  const bad3 = renameNode(state, doc.node.id, "   ");
  assert.ok(bad3.error);

  // Reject duplicate rename (case-insensitive)
  const doc2 = createFile(state, sub.node.id, { name: "notes.txt", content: "hello" });
  state = doc2.state;
  const dupRename = renameNode(state, doc2.node.id, "ROADMAP.MD");
  assert.ok(dupRename.error);

  // Valid rename preserves content
  const okRename = renameNode(state, doc.node.id, "plan.md");
  assert.ok(!okRename.error);
  assert.equal(okRename.node.name, "plan.md");
  assert.equal(okRename.node.content, "# Roadmap\n- Phase 1");
});

test("VFS: duplicate, copy, move, circular move prevention, and conflict resolution", () => {
  let state = buildTestVfsState();
  const dirA = createFolder(state, SYSTEM_IDS.DOCUMENTS, "FolderA");
  state = dirA.state;
  const dirB = createFolder(state, dirA.node.id, "SubB");
  state = dirB.state;
  const file1 = createFile(state, dirB.node.id, { name: "alpha.txt", content: "A" });
  state = file1.state;

  // Circular move prevention: FolderA into SubB
  const circular = moveNodesToFolder(state, [dirA.node.id], dirB.node.id);
  assert.ok(circular.error);

  // Self move prevention
  const selfMove = moveNodesToFolder(state, [dirA.node.id], dirA.node.id);
  assert.ok(selfMove.error);

  // Duplicate FolderA recursively
  const dup = duplicateNodes(state, [dirA.node.id]);
  assert.ok(!dup.error);
  assert.equal(dup.createdIds.length, 3); // FolderA copy, SubB, alpha.txt
  state = dup.state;

  // Copy file into Desktop, then copy again to trigger conflict dialog
  const cp1 = copyNodesToFolder(state, [file1.node.id], SYSTEM_IDS.DESKTOP);
  assert.ok(!cp1.error && !cp1.conflict);
  state = cp1.state;

  const cpAsk = copyNodesToFolder(state, [file1.node.id], SYSTEM_IDS.DESKTOP, {
    conflictStrategy: "ask",
  });
  assert.ok(cpAsk.conflict);
  assert.equal(cpAsk.conflict.conflictingItems[0].name, "alpha.txt");

  const cpKeepBoth = copyNodesToFolder(state, [file1.node.id], SYSTEM_IDS.DESKTOP, {
    conflictStrategy: "keepBoth",
  });
  assert.ok(!cpKeepBoth.error);
  const desktopNames = getChildren(cpKeepBoth.state.nodes, SYSTEM_IDS.DESKTOP).map((n) => n.name);
  assert.ok(desktopNames.includes("alpha.txt"));
  assert.ok(desktopNames.includes("alpha copy.txt"));
});

test("VFS: Trash, Restore to original parent, Fallback restore, Permanent delete, Empty Trash", () => {
  let state = buildTestVfsState();
  const folder = createFolder(state, SYSTEM_IDS.DOCUMENTS, "TempDir");
  state = folder.state;
  const file = createFile(state, folder.node.id, { name: "temp.txt", content: "bye" });
  state = file.state;

  // Trash file
  const tr1 = moveToTrash(state, [file.node.id]);
  assert.ok(!tr1.error);
  state = tr1.state;
  assert.equal(state.nodes[file.node.id].parentId, SYSTEM_IDS.TRASH);
  assert.equal(state.trashMeta[file.node.id].originalParentId, folder.node.id);

  // Restore to original parent
  const rst1 = restoreFromTrash(state, [file.node.id]);
  assert.ok(!rst1.error);
  assert.equal(rst1.usedFallback, false);
  state = rst1.state;
  assert.equal(state.nodes[file.node.id].parentId, folder.node.id);

  // Trash file, then trash & permanently delete its original parent folder
  state = moveToTrash(state, [file.node.id]).state;
  state = moveToTrash(state, [folder.node.id]).state;
  state = permanentlyDeleteFromTrash(state, [folder.node.id]).state;
  assert.equal(state.nodes[folder.node.id], undefined);

  // Restoring file should safely fall back to Documents
  const rstFallback = restoreFromTrash(state, [file.node.id]);
  assert.equal(rstFallback.usedFallback, true);
  assert.equal(rstFallback.state.nodes[file.node.id].parentId, SYSTEM_IDS.DOCUMENTS);
  state = rstFallback.state;

  // Empty Trash deletes visitor items but preserves system archive items
  const trashFile = createFile(state, SYSTEM_IDS.DESKTOP, { name: "erase.txt", content: "x" });
  state = moveToTrash(trashFile.state, [trashFile.node.id]).state;
  const emptied = emptyTrash(state);
  state = emptied.state;
  assert.equal(state.nodes[trashFile.node.id], undefined);
  const remainingTrash = getChildren(state.nodes, SYSTEM_IDS.TRASH);
  assert.ok(remainingTrash.some((n) => n.name === "early-prototype.png"));
});

test("Security: Portfolio system/CMS documents are protected while visitor sandbox simulation stays isolated", () => {
  let state = buildTestVfsState();

  // Attempt to rename, edit, move, or delete About Me / Resume / Projects system files
  const aboutTxt = Object.values(state.nodes).find((n) => n.name === "about-sourav.txt");
  assert.ok(aboutTxt);
  assert.ok(renameNode(state, aboutTxt.id, "hacked.txt").error);
  assert.ok(updateFileContent(state, aboutTxt.id, "hacked").error);
  assert.ok(moveNodesToFolder(state, [aboutTxt.id], SYSTEM_IDS.DOCUMENTS).error);
  assert.ok(moveToTrash(state, [aboutTxt.id]).error);

  // Structural OS roots remain closed to visitor file creation
  assert.ok(createFolder(state, SYSTEM_IDS.APPLICATIONS, "Injected").error);
  assert.ok(createFile(state, SYSTEM_IDS.ROOT, { name: "evil.txt", content: "x" }).error);

  // Visitors CAN create simulated local folders/files in portfolio folders (Projects/About) without altering CMS files
  const simFolder = createFolder(state, SYSTEM_IDS.PROJECTS, "Visitor Sandbox Folder");
  assert.ok(!simFolder.error);
  assert.equal(simFolder.node.origin, "visitor");
  const simFile = createFile(simFolder.state, SYSTEM_IDS.ABOUT, { name: "visitor-note.txt", content: "local" });
  assert.ok(!simFile.error);
  assert.equal(simFile.node.origin, "visitor");

  // Copying a read-only portfolio file into Documents creates a visitor-owned editable copy
  const copied = copyNodesToFolder(state, [aboutTxt.id], SYSTEM_IDS.DOCUMENTS);
  assert.ok(!copied.error);
  const copyId = copied.createdIds[0];
  assert.equal(copied.state.nodes[copyId].origin, "visitor");
  assert.equal(copied.state.nodes[copyId].isReadOnly, false);
  const editedCopy = updateFileContent(copied.state, copyId, "My personal notes");
  assert.ok(!editedCopy.error);
  assert.equal(editedCopy.state.nodes[aboutTxt.id].content.includes("Sourav Dubey"), true);

  // Reject unsafe executable / HTML / script uploads & unsafe SVGs
  assert.equal(validateUploadFile({ name: "malware.sh", size: 100, type: "text/x-sh" }).valid, false);
  assert.equal(validateUploadFile({ name: "payload.html", size: 100, type: "text/html" }).valid, false);
  assert.equal(validateUploadFile({ name: "app.exe", size: 100, type: "application/octet-stream" }).valid, false);
  assert.equal(validateUploadFile({ name: "notes.md", size: 500, type: "text/markdown" }).valid, true);
  assert.equal(
    sanitizeSvgContent('<svg><script>alert(1)</script></svg>').safe,
    false
  );
  assert.equal(
    sanitizeSvgContent('<svg viewBox="0 0 10 10"><circle cx="5" cy="5" r="4"/></svg>').safe,
    true
  );

  // Path traversal rejection in Go to Folder
  assert.ok(resolveVirtualPath(state, "/../../etc/passwd").error);
  const resolved = resolveVirtualPath(state, "~/Projects/Jikeleza");
  assert.ok(!resolved.error);
  assert.equal(resolved.node.name, "Jikeleza");
});

test("Search, Sorting, Grouping, Tags, and ZIP export", () => {
  let state = buildTestVfsState();
  const f1 = createFile(state, SYSTEM_IDS.DOCUMENTS, {
    name: "blockchain-notes.md",
    content: "Solidity multi-sig notes",
    fileType: "md",
  });
  state = f1.state;
  const tagRes = createCustomTag(state, "Web3", "#af52de");
  assert.ok(tagRes.tag);
  state = applyNodeTags(tagRes.state, [f1.node.id], ["blue", tagRes.tag.id], { mode: "set" });

  // Search by content & tag
  const byContent = searchNodes(state, "multi-sig", { scope: "all" });
  assert.ok(byContent.some((n) => n.id === f1.node.id));
  const byTag = searchNodes(state, "Web3", { scope: "all" });
  assert.ok(byTag.some((n) => n.id === f1.node.id));

  // Sorting & Grouping
  const docsChildren = getChildren(state.nodes, SYSTEM_IDS.DOCUMENTS);
  const sorted = sortNodes(docsChildren, "size", "desc");
  assert.ok(sorted.length >= 3);
  const grouped = groupNodes(docsChildren, "kind", state.customTags);
  assert.ok(grouped.some((g) => g.label === "Markdown Document"));

  // ZIP export produces valid PKZIP header
  const zipBytes = buildZipArchive([
    { path: "Docs/blockchain-notes.md", data: new TextEncoder().encode("Solidity multi-sig notes") },
  ]);
  assert.equal(zipBytes[0], 0x50); // 'P'
  assert.equal(zipBytes[1], 0x4b); // 'K'
  assert.equal(zipBytes[2], 0x03);
  assert.equal(zipBytes[3], 0x04);
});

test("CMS Sync & Legacy target resolution preserve visitor workspace", () => {
  const state = buildTestVfsState();
  const visitorFile = createFile(state, SYSTEM_IDS.DOCUMENTS, {
    name: "my-private-note.txt",
    content: "Keep me across CMS publish!",
  }).state;

  const mockCms = {
    finder: {
      locations: {
        work: {
          id: "folder-work",
          type: "work",
          name: "Projects",
          children: [
            {
              id: "folder-proj-jikeleza",
              name: "Jikeleza",
              kind: "folder",
              slug: "jikeleza",
              children: [
                {
                  id: "doc-jikeleza-new",
                  name: "ReleaseNotes.md",
                  kind: "file",
                  fileType: "md",
                  content: "# Release v2.0",
                },
              ],
            },
          ],
        },
        about: {
          id: "folder-about",
          type: "about",
          name: "About Me",
          children: [],
        },
      },
    },
  };

  const merged = mergeSystemAndVisitorState(visitorFile, mockCms);
  // Visitor file survived CMS sync
  assert.ok(
    Object.values(merged.nodes).some(
      (n) => n.name === "my-private-note.txt" && n.origin === "visitor"
    )
  );
  // New published CMS document appeared
  assert.ok(
    Object.values(merged.nodes).some(
      (n) => n.name === "ReleaseNotes.md" && n.origin === "cms"
    )
  );
  // Legacy numeric ID 5 maps to Jikeleza
  const jikelezaId = resolveLegacyFinderTarget(merged.nodes, "work", 5);
  assert.equal(merged.nodes[jikelezaId].name, "Jikeleza");
});

test("Persistence, Quota Handling, Corrupt Recovery, and Multi-Window/Tab Store Isolation", async () => {
  const storage = createMemoryFinderStorage();
  setFinderStorageBackend(storage);

  // Reset store and hydrate
  useFinderStore.setState({ hydrated: false, hydrating: false });
  await useFinderStore.getState().hydrate({ storage });

  // Create visitor folder & file in Window 1
  useFinderStore.getState().ensureWindowSession("finder", SYSTEM_IDS.DOCUMENTS);
  useFinderStore.getState().navigateTo("finder", SYSTEM_IDS.DOCUMENTS);
  const created = await useFinderStore.getState().createNewFolder("finder", "Persisted Folder");
  assert.ok(created.node);

  // Window 2 has independent location & history
  useFinderStore.getState().ensureWindowSession("finder-win-2", SYSTEM_IDS.PROJECTS);
  assert.equal(useFinderStore.getState().getActiveTab("finder").locationId, SYSTEM_IDS.DOCUMENTS);
  assert.equal(useFinderStore.getState().getActiveTab("finder-win-2").locationId, SYSTEM_IDS.PROJECTS);

  // Tab navigation history
  useFinderStore.getState().navigateTo("finder", created.node.id);
  assert.equal(useFinderStore.getState().getActiveTab("finder").locationId, created.node.id);
  useFinderStore.getState().goBack("finder");
  assert.equal(useFinderStore.getState().getActiveTab("finder").locationId, SYSTEM_IDS.DOCUMENTS);
  useFinderStore.getState().goForward("finder");
  assert.equal(useFinderStore.getState().getActiveTab("finder").locationId, created.node.id);

  // Simulate refresh by clearing in-memory nodes and re-hydrating from storage
  useFinderStore.setState({ nodes: {}, hydrated: false, hydrating: false });
  await useFinderStore.getState().hydrate({ storage });
  assert.ok(useFinderStore.getState().nodes[created.node.id]);
  assert.equal(useFinderStore.getState().nodes[created.node.id].name, "Persisted Folder");

  // Simulate quota exceeded gracefully
  storage.setSimulateQuotaError(true);
  const quotaAttempt = await useFinderStore.getState().createNewFolder("finder", "Overflow");
  assert.ok(quotaAttempt.node || useFinderStore.getState().lastError);
  assert.match(useFinderStore.getState().lastError || "", /quota/i);
  storage.setSimulateQuotaError(false);

  // Corrupt persisted metadata recovery
  const recovered = validateAndMigratePersistedState({
    version: 1,
    nodes: {
      bad1: null,
      bad2: { origin: "system", name: "spoof" },
      good1: { origin: "visitor", name: "Recovered.txt", parentId: "missing-parent", type: "file" },
    },
  });
  assert.equal(recovered.nodes.bad1, undefined);
  assert.equal(recovered.nodes.bad2, undefined);
  assert.ok(recovered.nodes.good1);
  const repaired = mergeSystemAndVisitorState(recovered, null);
  assert.equal(repaired.nodes.good1.parentId, SYSTEM_IDS.DOCUMENTS);
  assert.ok(getVirtualPath(repaired.nodes, "good1").includes("/Users/Sourav/Documents/Recovered.txt"));
});

test("FinderStore: Tabs, Quick Look, Get Info, Favorites, Upload Validation & ZIP Export", async () => {
  const storage = createMemoryFinderStorage();
  setFinderStorageBackend(storage);
  useFinderStore.setState({ hydrated: false, hydrating: false });
  await useFinderStore.getState().hydrate({ storage });

  const store = useFinderStore.getState();
  store.ensureWindowSession("finder", SYSTEM_IDS.DOCUMENTS);
  store.navigateTo("finder", SYSTEM_IDS.DOCUMENTS);

  // Tabs with independent locations
  const tab1Id = useFinderStore.getState().getActiveTab("finder").id;
  const tab2Id = store.createTab("finder", SYSTEM_IDS.DESKTOP);
  assert.equal(useFinderStore.getState().getActiveTab("finder").id, tab2Id);
  assert.equal(useFinderStore.getState().getActiveTab("finder").locationId, SYSTEM_IDS.DESKTOP);

  store.switchTab("finder", tab1Id);
  assert.equal(useFinderStore.getState().getActiveTab("finder").locationId, SYSTEM_IDS.DOCUMENTS);
  assert.equal(store.closeTab("finder", tab2Id), true);

  // Create file, open Quick Look, step, zoom, close
  const fileRes = await store.createNewFile("finder", {
    name: "notes.md",
    fileType: "md",
    content: "# Hello\nWorld",
    parentId: SYSTEM_IDS.DOCUMENTS,
  });
  assert.ok(fileRes.node);
  store.openQuickLook("finder", fileRes.node.id, [fileRes.node.id]);
  assert.equal(useFinderStore.getState().quickLook.open, true);
  store.setQuickLookZoom(1.4);
  assert.equal(useFinderStore.getState().quickLook.zoom, 1.4);
  store.closeQuickLook();
  assert.equal(useFinderStore.getState().quickLook.open, false);

  // Get Info & comments & hideExtension
  store.openGetInfo(fileRes.node.id);
  assert.equal(useFinderStore.getState().infoPanels.length, 1);
  await store.setNodeComments(fileRes.node.id, "Important note");
  await store.setNodeHideExtension(fileRes.node.id, true);
  assert.equal(useFinderStore.getState().nodes[fileRes.node.id].comments, "Important note");
  assert.equal(useFinderStore.getState().nodes[fileRes.node.id].hideExtension, true);
  store.closeGetInfo(useFinderStore.getState().infoPanels[0].id);
  assert.equal(useFinderStore.getState().infoPanels.length, 0);

  // Favorites add, reorder, remove
  const folderRes = await store.createNewFolder("finder", "FavTest");
  await store.addFavorite(folderRes.node.id);
  assert.ok(useFinderStore.getState().favorites.includes(folderRes.node.id));
  const favLen = useFinderStore.getState().favorites.length;
  await store.reorderFavorites(favLen - 1, 0);
  assert.equal(useFinderStore.getState().favorites[0], folderRes.node.id);
  await store.removeFavorite(folderRes.node.id);
  assert.ok(!useFinderStore.getState().favorites.includes(folderRes.node.id));

  // Upload validation & safe upload
  const fakeBadFile = {
    name: "evil.sh",
    size: 16,
    type: "text/x-sh",
    async text() {
      return "rm -rf /";
    },
  };
  const fakeGoodFile = {
    name: "hello.txt",
    size: 11,
    type: "text/plain",
    async text() {
      return "hello world";
    },
  };
  const uploadRes = await store.uploadFiles("finder", [fakeBadFile, fakeGoodFile], SYSTEM_IDS.DOCUMENTS);
  assert.equal(uploadRes.uploaded.length, 1);
  assert.equal(uploadRes.errors.length, 1);
  assert.equal(uploadRes.uploaded[0].name, "hello.txt");

  // Single file & ZIP export
  const singlePayload = await store.exportNodesPayload([uploadRes.uploaded[0].id]);
  assert.equal(singlePayload.isZip, false);
  assert.equal(singlePayload.filename, "hello.txt");

  const multiPayload = await store.exportNodesPayload([fileRes.node.id, uploadRes.uploaded[0].id]);
  assert.equal(multiPayload.isZip, true);
  assert.equal(multiPayload.filename, "Finder-Archive.zip");
  assert.equal(multiPayload.bytes[0], 0x50);
  assert.equal(multiPayload.bytes[1], 0x4b);
});

test("Locked Folder: hides documents.pdf until unlocked with 2Quick4u!, then re-locks cleanly", async () => {
  const storage = createMemoryFinderStorage();
  setFinderStorageBackend(storage);
  useFinderStore.setState({
    hydrated: false,
    hydrating: false,
    lockedFolder: {
      unlocked: false,
      unlocking: false,
      error: null,
      unlockToken: null,
      expiresAt: null,
      documents: null,
    },
  });
  await useFinderStore.getState().hydrate({ storage });

  const initialNodes = useFinderStore.getState().nodes;
  assert.ok(initialNodes[SYSTEM_IDS.LOCKED]);
  assert.equal(initialNodes[SYSTEM_IDS.LOCKED].isLocked, true);
  assert.equal(resolveLegacyFinderTarget(initialNodes, "locked", null), SYSTEM_IDS.LOCKED);

  // Before unlock, documents.pdf is NOT exposed in VFS nodes or search
  assert.equal(
    Object.values(initialNodes).some((n) => n.name === "documents.pdf"),
    false
  );
  assert.equal(
    searchNodes(useFinderStore.getState(), "documents.pdf", { scope: "all" }).length,
    0
  );

  // Wrong password fails
  const badUnlock = await useFinderStore.getState().unlockLockedFolder("wrong-pw");
  assert.equal(badUnlock.ok, false);
  assert.equal(useFinderStore.getState().lockedFolder.unlocked, false);

  // Correct password 2Quick4u! unlocks documents.pdf
  const okUnlock = await useFinderStore.getState().unlockLockedFolder("2Quick4u!");
  assert.equal(okUnlock.ok, true);
  assert.equal(useFinderStore.getState().lockedFolder.unlocked, true);

  const unlockedNodes = useFinderStore.getState().nodes;
  const lockedChildren = getChildren(unlockedNodes, SYSTEM_IDS.LOCKED);
  const docsPdf = lockedChildren.find((n) => n.name === "documents.pdf");
  assert.ok(docsPdf);
  assert.equal(docsPdf.fileType, "pdf");
  assert.equal(docsPdf.assetUrl, "/files/documents.pdf");

  // Re-locking removes locked children immediately
  await useFinderStore.getState().lockLockedFolder();
  assert.equal(useFinderStore.getState().lockedFolder.unlocked, false);
  assert.equal(getChildren(useFinderStore.getState().nodes, SYSTEM_IDS.LOCKED).length, 0);
  assert.equal(
    Object.values(useFinderStore.getState().nodes).some((n) => n.name === "documents.pdf"),
    false
  );
});

test("Visitor Sandbox Mode: drop into locked/portfolio folders stays strictly local with zero API calls", async () => {
  const storageA = createMemoryFinderStorage();
  const storageB = createMemoryFinderStorage();
  setFinderStorageBackend(storageA);

  let fetchCalls = 0;
  const prevFetch = globalThis.fetch;
  globalThis.fetch = async () => {
    fetchCalls += 1;
    throw new Error("Visitor sandbox must never invoke backend APIs");
  };

  try {
    useFinderStore.setState({
      hydrated: false,
      hydrating: false,
      adminSession: {
        checked: true,
        loading: false,
        authenticated: false,
        user: null,
        explicitUnlockedCmsIds: [],
        effectiveUnlockedCmsIds: [],
        unlockedVfsIds: ["sys-projects"], // Spoofed frontend unlock flag must NOT grant admin writes
        explicitUnlockedVfsIds: [],
      },
    });
    await useFinderStore.getState().hydrate({ storage: storageA });
    const store = useFinderStore.getState();
    store.ensureWindowSession("finder", SYSTEM_IDS.PROJECTS);

    // Operation mode must remain visitor-sandbox even with spoofed unlockedVfsIds when !authenticated
    assert.equal(
      getFolderOperationMode(store.nodes, SYSTEM_IDS.PROJECTS, {
        isAdminAuthenticated: false,
        unlockedFolderIds: ["sys-projects"],
      }),
      "visitor-sandbox"
    );

    // 1. Visitor drops file into Locked Folder & Projects folder (no read-only error!)
    const fileA = {
      name: "visitor-idea.md",
      size: 24,
      type: "text/markdown",
      async text() {
        return "# Visitor Scratchpad";
      },
    };
    const fileB = {
      name: "secret-note.txt",
      size: 16,
      type: "text/plain",
      async text() {
        return "local-only note";
      },
    };

    const upProjects = await store.uploadFiles("finder", [fileA], SYSTEM_IDS.PROJECTS);
    assert.equal(upProjects.errors.length, 0);
    assert.equal(upProjects.mode, "visitor");
    assert.equal(upProjects.uploaded[0].origin, "visitor");

    const upLocked = await store.uploadFiles("finder", [fileB], SYSTEM_IDS.LOCKED);
    assert.equal(upLocked.errors.length, 0);
    assert.equal(upLocked.mode, "visitor");
    assert.equal(fetchCalls, 0);

    // 2. Visitor moves visitor file from Projects to About Me, renames it, duplicates it, then trashes it
    const moved = await store.moveItems("finder", [upProjects.uploaded[0].id], SYSTEM_IDS.ABOUT);
    assert.equal(moved.movedIds.length, 1);
    assert.equal(useFinderStore.getState().nodes[upProjects.uploaded[0].id].parentId, SYSTEM_IDS.ABOUT);

    const renamed = await store.commitRename(upProjects.uploaded[0].id, "renamed-idea.md");
    assert.equal(renamed.node.name, "renamed-idea.md");

    // 3. Duplicate filename triggers Visitor Conflict Dialog -> Replace replaces visitor file cleanly
    const dupRes = await store.uploadFiles("finder", [
      {
        name: "renamed-idea.md",
        size: 14,
        type: "text/markdown",
        async text() {
          return "updated body";
        },
      },
    ], SYSTEM_IDS.ABOUT);
    assert.equal(dupRes.uploaded.length, 0);
    assert.ok(useFinderStore.getState().conflictDialog);
    await useFinderStore.getState().resolveConflict("replace");
    const aboutChildren = getChildren(useFinderStore.getState().nodes, SYSTEM_IDS.ABOUT);
    const replacedNode = aboutChildren.find((n) => n.name === "renamed-idea.md");
    assert.ok(replacedNode);
    assert.equal(replacedNode.content, "updated body");

    // 4. Visitor refreshes (rehydrate from storageA) -> visitor files persist locally
    useFinderStore.setState({ nodes: {}, hydrated: false, hydrating: false });
    await useFinderStore.getState().hydrate({ storage: storageA });
    assert.ok(
      getChildren(useFinderStore.getState().nodes, SYSTEM_IDS.ABOUT).some((n) => n.name === "renamed-idea.md")
    );

    // 5. Another visitor (storageB) has zero access to Visitor A's sandbox data
    useFinderStore.setState({ nodes: {}, hydrated: false, hydrating: false });
    await useFinderStore.getState().hydrate({ storage: storageB });
    assert.equal(
      getChildren(useFinderStore.getState().nodes, SYSTEM_IDS.ABOUT).some((n) => n.name === "renamed-idea.md"),
      false
    );
    assert.equal(fetchCalls, 0);

    // 6. Drop-target validation blocks self/descendant/mixed/locked CMS moves cleanly
    const docId = Object.values(useFinderStore.getState().nodes).find((n) => n.name === "about-sourav.txt")?.id;
    assert.equal(
      canAcceptDropTarget(useFinderStore.getState().nodes, SYSTEM_IDS.DOCUMENTS, {
        dragNodeIds: [docId],
        isAdminAuthenticated: false,
      }).allowed,
      false
    );
    assert.equal(
      canAcceptDropTarget(useFinderStore.getState().nodes, SYSTEM_IDS.TRASH, {
        isExternalFiles: true,
      }).allowed,
      false
    );
    assert.equal(canFolderReceiveVisitorItems(useFinderStore.getState().nodes, SYSTEM_IDS.LOCKED), true);
  } finally {
    globalThis.fetch = prevFetch;
  }
});
