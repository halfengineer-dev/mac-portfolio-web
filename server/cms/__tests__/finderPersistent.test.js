import assert from "node:assert/strict";
import fs from "node:fs";
import os from "node:os";
import path from "node:path";
import test from "node:test";
import { authenticateAdminRequest } from "../authService.js";
import { getCmsConfig } from "../config.js";
import { detectBinaryFileType, hashPassword } from "../security.js";
import {
  assertAdminFolderUnlocked,
  deleteFinderItem,
  getAdminFinderPermissions,
  lockFolderForAdminSession,
  moveFinderItems,
  renameFinderItem,
  unlockFolderForAdminSession,
  uploadFinderDocument,
} from "../service.js";
import { saveUploadedFile } from "../storage.js";

/**
 * Lightweight in-memory PostgreSQL adapter supporting the SQL queries used by
 * the Admin Finder permission, upload, move, rename, delete, version & audit helpers.
 */
function createMockCmsDb({ simulateDocInsertFailure = false } = {}) {
  const tables = {
    finder_folders: [
      {
        id: "folder-projects",
        slug: "projects",
        parent_id: null,
        name: "Projects",
        location_type: "work",
        icon: "/images/folder.png",
        display_order: 0,
        visible: true,
        is_system: true,
        is_locked: false,
        allow_admin_edit: true,
        project_id: null,
      },
      {
        id: "folder-proj-child",
        slug: "jikeleza",
        parent_id: "folder-projects",
        name: "Jikeleza",
        location_type: "work",
        icon: "/images/folder.png",
        display_order: 1,
        visible: true,
        is_system: false,
        is_locked: false,
        allow_admin_edit: true,
        project_id: null,
      },
      {
        id: "folder-child-locked",
        slug: "private-specs",
        parent_id: "folder-projects",
        name: "Private Specs",
        location_type: "locked",
        icon: "/images/folder.png",
        display_order: 2,
        visible: true,
        is_system: false,
        is_locked: true,
        allow_admin_edit: true,
        project_id: null,
      },
      {
        id: "folder-about",
        slug: "about",
        parent_id: null,
        name: "About Me",
        location_type: "about",
        icon: "/images/folder.png",
        display_order: 3,
        visible: true,
        is_system: true,
        is_locked: false,
        allow_admin_edit: true,
        project_id: null,
      },
      {
        id: "folder-locked",
        slug: "locked",
        parent_id: null,
        name: "Locked Folder",
        location_type: "locked",
        icon: "/images/folder.png",
        display_order: 4,
        visible: true,
        is_system: true,
        is_locked: true,
        allow_admin_edit: true,
        project_id: null,
      },
    ],
    finder_documents: [],
    media_assets: [],
    admin_folder_unlocks: [],
    content_versions: [],
    audit_logs: [],
    cms_kv: [
      {
        key: "locked_folder_config",
        value_json: {
          enabled: true,
          passwordHash: hashPassword("2Quick4u!", { minLength: 4 }),
          passwordVersion: 1,
          hint: "",
        },
      },
      {
        key: "preview_secret",
        value_json: { secret: "test-preview-secret-key" },
      },
    ],
  };

  let txSnapshot = null;

  async function runQuery(sql, params = []) {
    const q = sql.replace(/\s+/g, " ").trim();

    if (q === "BEGIN") {
      txSnapshot = structuredClone(tables);
      return { rows: [] };
    }
    if (q === "COMMIT") {
      txSnapshot = null;
      return { rows: [] };
    }
    if (q === "ROLLBACK") {
      if (txSnapshot) {
        for (const k of Object.keys(tables)) {
          tables[k] = txSnapshot[k];
        }
        txSnapshot = null;
      }
      return { rows: [] };
    }

    // cms_kv
    if (q.startsWith("SELECT value_json FROM cms_kv WHERE key = $1")) {
      const row = tables.cms_kv.find((r) => r.key === params[0]);
      return { rows: row ? [{ value_json: row.value_json }] : [] };
    }

    // finder_folders queries
    if (q === "SELECT id, parent_id, name, location_type, is_locked, allow_admin_edit, is_system FROM finder_folders") {
      return { rows: tables.finder_folders };
    }
    if (q === "SELECT * FROM finder_folders" || q === "SELECT id, parent_id FROM finder_folders") {
      return { rows: tables.finder_folders };
    }
    if (q.startsWith("SELECT") && q.includes("FROM finder_folders WHERE id = $1")) {
      const f = tables.finder_folders.find((r) => r.id === params[0]);
      return { rows: f ? [f] : [] };
    }
    if (q.includes("FROM finder_folders WHERE is_locked = TRUE")) {
      return { rows: tables.finder_folders.filter((r) => r.is_locked && r.visible) };
    }
    if (q.includes("FROM finder_folders WHERE parent_id = $1 AND LOWER(name) = LOWER($2) AND id <> $3")) {
      const match = tables.finder_folders.find(
        (r) => r.parent_id === params[0] && r.name.toLowerCase() === String(params[1]).toLowerCase() && r.id !== params[2]
      );
      return { rows: match ? [match] : [] };
    }
    if (q.startsWith("UPDATE finder_folders SET parent_id = $1, name = $2")) {
      const f = tables.finder_folders.find((r) => r.id === params[3]);
      if (f) {
        f.parent_id = params[0];
        f.name = params[1];
      }
      return { rows: [] };
    }
    if (q.startsWith("UPDATE finder_folders SET name = $1, updated_by = $2")) {
      const f = tables.finder_folders.find((r) => r.id === params[2]);
      if (f) f.name = params[0];
      return { rows: [] };
    }
    if (q === "DELETE FROM finder_folders WHERE id = $1") {
      tables.finder_folders = tables.finder_folders.filter((r) => r.id !== params[0]);
      tables.finder_documents = tables.finder_documents.filter((d) => d.folder_id !== params[0]);
      return { rows: [] };
    }

    // admin_folder_unlocks
    if (q.startsWith("SELECT") && q.includes("FROM admin_folder_unlocks WHERE session_id = $1")) {
      return { rows: tables.admin_folder_unlocks.filter((r) => r.session_id === params[0]).map((r) => ({ ...r })) };
    }
    if (q.startsWith("INSERT INTO admin_folder_unlocks")) {
      const existing = tables.admin_folder_unlocks.find(
        (r) => r.session_id === params[0] && r.folder_id === params[1]
      );
      if (existing) {
        existing.unlocked_by = params[2];
      } else {
        tables.admin_folder_unlocks.push({
          session_id: params[0],
          folder_id: params[1],
          unlocked_by: params[2],
          unlocked_at: new Date().toISOString(),
        });
      }
      return { rows: [] };
    }
    if (q.startsWith("DELETE FROM admin_folder_unlocks WHERE session_id = $1 AND folder_id = $2")) {
      tables.admin_folder_unlocks = tables.admin_folder_unlocks.filter(
        (r) => !(r.session_id === params[0] && r.folder_id === params[1])
      );
      return { rows: [] };
    }

    // finder_documents
    if (q.startsWith("SELECT * FROM finder_documents WHERE folder_id = $1 AND LOWER(name) = LOWER($2)")) {
      const match = tables.finder_documents.find(
        (d) => d.folder_id === params[0] && d.name.toLowerCase() === String(params[1]).toLowerCase()
      );
      return { rows: match ? [{ ...match }] : [] };
    }
    if (
      (q.startsWith("SELECT id, name FROM finder_documents WHERE folder_id = $1 AND LOWER(name) = LOWER($2) AND id <> $3") ||
        q.startsWith("SELECT id FROM finder_documents WHERE folder_id = $1 AND LOWER(name) = LOWER($2) AND id <> $3"))
    ) {
      const match = tables.finder_documents.find(
        (d) =>
          d.folder_id === params[0] &&
          d.name.toLowerCase() === String(params[1]).toLowerCase() &&
          d.id !== params[2]
      );
      return { rows: match ? [{ ...match }] : [] };
    }
    if (q === "SELECT id, name FROM finder_documents WHERE folder_id = $1") {
      return { rows: tables.finder_documents.filter((d) => d.folder_id === params[0]).map((d) => ({ ...d })) };
    }
    if (q.startsWith("SELECT id, storage_key, media_asset_id FROM finder_documents WHERE folder_id = ANY")) {
      const idSet = new Set(params[0] || []);
      return { rows: tables.finder_documents.filter((d) => idSet.has(d.folder_id)).map((d) => ({ ...d })) };
    }
    if (q.startsWith("SELECT * FROM finder_documents WHERE folder_id = ANY")) {
      const idSet = new Set(params[0] || []);
      return {
        rows: tables.finder_documents
          .filter((d) => idSet.has(d.folder_id) && d.visible && d.status === "published")
          .map((d) => ({ ...d })),
      };
    }
    if (q.startsWith("SELECT COALESCE(MAX(display_order), -1)::int AS mx FROM finder_documents")) {
      const docs = tables.finder_documents.filter((d) => d.folder_id === params[0]);
      const mx = docs.reduce((m, d) => Math.max(m, d.display_order || 0), -1);
      return { rows: [{ mx }] };
    }
    if (q.startsWith("INSERT INTO finder_documents")) {
      if (simulateDocInsertFailure) {
        throw new Error("Simulated PostgreSQL write failure on finder_documents");
      }
      const row = {
        id: params[0],
        slug: params[1],
        folder_id: params[2],
        name: params[3],
        file_type: params[4],
        subtitle: params[5],
        draft_content: params[6],
        published_content: params[7],
        mime_type: params[8],
        storage_key: params[9],
        storage_provider: "local",
        media_asset_id: params[10],
        url_href: params[11],
        internal_url: null,
        image_url: params[12],
        source_type: "admin",
        created_by: params[13],
        updated_by: params[14],
        metadata_json: JSON.parse(params[15]),
        display_order: params[16],
        visible: params[17],
        status: params[18],
        updated_at: new Date().toISOString(),
      };
      tables.finder_documents.push(row);
      return { rows: [row] };
    }
    if (q.startsWith("UPDATE finder_documents SET name = $1, file_type = $2")) {
      const d = tables.finder_documents.find((r) => r.id === params[14]);
      if (d) {
        d.name = params[0];
        d.file_type = params[1];
        d.subtitle = params[2];
        d.draft_content = params[3];
        d.published_content = params[4];
        d.mime_type = params[5];
        d.storage_key = params[6];
        d.media_asset_id = params[7];
        d.url_href = params[8];
        d.image_url = params[9];
        d.updated_by = params[10];
        d.metadata_json = JSON.parse(params[11]);
        d.visible = params[12];
        d.status = params[13];
      }
      return { rows: [] };
    }
    if (q.startsWith("UPDATE finder_documents SET folder_id = $1, name = $2")) {
      const d = tables.finder_documents.find((r) => r.id === params[4]);
      if (d) {
        d.folder_id = params[0];
        d.name = params[1];
        d.display_order = params[2];
        d.updated_by = params[3];
      }
      return { rows: [] };
    }
    if (q.startsWith("UPDATE finder_documents SET name = $1, updated_by = $2")) {
      const d = tables.finder_documents.find((r) => r.id === params[2]);
      if (d) {
        d.name = params[0];
        d.updated_by = params[1];
      }
      return { rows: [] };
    }
    if (q === "SELECT * FROM finder_documents WHERE id = $1") {
      const d = tables.finder_documents.find((r) => r.id === params[0]);
      return { rows: d ? [{ ...d }] : [] };
    }
    if (q === "DELETE FROM finder_documents WHERE id = $1") {
      tables.finder_documents = tables.finder_documents.filter((d) => d.id !== params[0]);
      return { rows: [] };
    }
    if (q === "SELECT COUNT(*)::int AS cnt FROM finder_documents WHERE media_asset_id = $1 OR storage_key = $2") {
      const cnt = tables.finder_documents.filter(
        (d) => d.media_asset_id === params[0] || (params[1] && d.storage_key === params[1])
      ).length;
      return { rows: [{ cnt }] };
    }
    if (q === "SELECT COUNT(*)::int AS cnt FROM finder_documents WHERE media_asset_id = $1") {
      const cnt = tables.finder_documents.filter((d) => d.media_asset_id === params[0]).length;
      return { rows: [{ cnt }] };
    }
    if (q === "SELECT COUNT(*)::int AS cnt FROM finder_documents WHERE storage_key = $1") {
      const cnt = tables.finder_documents.filter((d) => d.storage_key === params[0]).length;
      return { rows: [{ cnt }] };
    }

    // media_assets
    if (q.startsWith("INSERT INTO media_assets")) {
      tables.media_assets.push({
        id: params[0],
        filename: params[1],
        display_label: params[2],
        mime_type: params[3],
        file_size: params[4],
        storage_key: params[7],
        public_url: params[8],
        category: params[10],
        sha256: params[11],
      });
      return { rows: [] };
    }
    if (q === "DELETE FROM media_assets WHERE id = $1") {
      tables.media_assets = tables.media_assets.filter((m) => m.id !== params[0]);
      return { rows: [] };
    }

    // content_versions & audit_logs
    if (q.startsWith("INSERT INTO content_versions")) {
      tables.content_versions.push({ id: params[0], entity_id: params[2], operation: params[3] });
      return { rows: [] };
    }
    if (q.startsWith("INSERT INTO audit_logs")) {
      tables.audit_logs.push({
        id: params[0],
        admin_username: params[2],
        action: params[3],
        resource_type: params[4],
        resource_id: params[5],
        details_json: JSON.parse(params[8] || "{}"),
      });
      return { rows: [] };
    }

    throw new Error(`Unhandled mock SQL: ${q}`);
  }

  return {
    tables,
    query: runQuery,
    connect: async () => ({
      query: runQuery,
      release: () => {},
    }),
  };
}

test("Security & Storage: video/image/pdf magic-byte validation rejects spoofed files", () => {
  const tmpUploadDir = fs.mkdtempSync(path.join(os.tmpdir(), "finder-upload-test-"));
  try {
    // Valid PNG header
    const validPng = Buffer.from([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a, 0x00, 0x00]);
    assert.equal(detectBinaryFileType(validPng, ".png").kind, "image");

    // Valid MP4 ftyp box
    const validMp4 = Buffer.concat([
      Buffer.from([0x00, 0x00, 0x00, 0x18]),
      Buffer.from("ftypisom", "ascii"),
      Buffer.from([0x00, 0x00, 0x02, 0x00]),
    ]);
    assert.equal(detectBinaryFileType(validMp4, ".mp4").kind, "video");
    assert.equal(detectBinaryFileType(validMp4, ".mp4").mime, "video/mp4");

    const savedVid = saveUploadedFile({
      uploadDir: tmpUploadDir,
      category: "finder",
      originalFilename: "../../evil/demo clip.mp4",
      buffer: validMp4,
      allowedKind: "video",
      maxBytes: 1024 * 1024,
    });
    assert.ok(savedVid.storageKey.startsWith("finder/"));
    assert.ok(!savedVid.storageKey.includes(".."));
    assert.ok(fs.existsSync(savedVid.absPath));

    // Spoofed .png containing shell script must fail
    const fakePng = Buffer.from("#!/bin/sh\nrm -rf /\n", "utf8");
    assert.throws(
      () =>
        saveUploadedFile({
          uploadDir: tmpUploadDir,
          category: "finder",
          originalFilename: "payload.png",
          buffer: fakePng,
          allowedKind: "image",
          maxBytes: 1024 * 1024,
        }),
      /Unsupported|mismatched/i
    );
  } finally {
    fs.rmSync(tmpUploadDir, { recursive: true, force: true });
  }
});

test("Admin Persistent Finder: permissions, inheritance, atomic rollback, move, rename, replace & delete cleanup", async () => {
  const tmpDir = fs.mkdtempSync(path.join(os.tmpdir(), "finder-persist-"));
  const cfg = getCmsConfig({ CMS_UPLOAD_DIR: tmpDir });
  const db = createMockCmsDb();
  const adminUser = { id: "usr-admin", username: "sourav" };
  const ctx = { sessionId: "sess-admin-1", ip: "127.0.0.1", userAgent: "node-test" };

  try {
    const validPng = Buffer.from([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a, 0x00, 0x01, 0x02, 0x03]);
    const validPdf = Buffer.from("%PDF-1.4\n1 0 obj\n<<>>\nendobj\ntrailer\n<<>>\n%%EOF\n", "latin1");

    // 1. Locked folder rejects admin workspace uploads until explicitly unlocked
    await assert.rejects(
      () =>
        uploadFinderDocument(
          db,
          cfg,
          { file: { filename: "shot.png", buffer: validPng }, folderId: "folder-projects", requireUnlock: true },
          adminUser,
          ctx
        ),
      (err) => err.statusCode === 403 && err.code === "FOLDER_LOCKED"
    );

    // 2. Unlock Projects: non-locked child inherits edit permission, explicit locked child & sibling About remain locked
    const unlocked = await unlockFolderForAdminSession(db, ctx.sessionId, "folder-projects", {}, adminUser, ctx);
    assert.ok(unlocked.permissions.effectiveUnlockedIds.includes("folder-projects"));
    assert.ok(unlocked.permissions.effectiveUnlockedIds.includes("folder-proj-child"));
    assert.equal(unlocked.permissions.effectiveUnlockedIds.includes("folder-child-locked"), false);
    assert.equal(unlocked.permissions.effectiveUnlockedIds.includes("folder-about"), false);

    // Explicitly locked child blocks inheritance even when parent is unlocked
    await assert.rejects(
      () => assertAdminFolderUnlocked(db, ctx.sessionId, "folder-child-locked", "upload"),
      (err) => err.statusCode === 403
    );

    // 3. Upload PNG to unlocked Projects folder -> creates BOTH media_assets & finder_documents + file on disk
    const createdDoc = await uploadFinderDocument(
      db,
      cfg,
      {
        file: { filename: "architecture.png", buffer: validPng },
        folderId: "folder-projects",
        requireUnlock: true,
      },
      adminUser,
      ctx
    );
    assert.equal(createdDoc.source_type, "admin");
    assert.ok(createdDoc.media_asset_id);
    assert.equal(db.tables.media_assets.length, 1);
    const absStored = path.join(tmpDir, createdDoc.storage_key);
    assert.ok(fs.existsSync(absStored));

    // 4. Duplicate filename throws 409 in 'ask' mode; 'replace' swaps file cleanly & removes previous disk file
    await assert.rejects(
      () =>
        uploadFinderDocument(
          db,
          cfg,
          {
            file: { filename: "architecture.png", buffer: validPng },
            folderId: "folder-projects",
            conflictMode: "ask",
            requireUnlock: true,
          },
          adminUser,
          ctx
        ),
      (err) => err.statusCode === 409 && err.code === "DUPLICATE_FILENAME"
    );

    const replacedDoc = await uploadFinderDocument(
      db,
      cfg,
      {
        file: { filename: "architecture.png", buffer: validPng },
        folderId: "folder-projects",
        conflictMode: "replace",
        requireUnlock: true,
      },
      adminUser,
      ctx
    );
    assert.equal(replacedDoc.id, createdDoc.id);
    assert.notEqual(replacedDoc.storage_key, createdDoc.storage_key);
    assert.equal(fs.existsSync(absStored), false); // old binary cleaned up
    assert.ok(fs.existsSync(path.join(tmpDir, replacedDoc.storage_key)));

    // 5. Move uploaded document from Projects to inherited child folder Jikeleza
    const moved = await moveFinderItems(
      db,
      { itemIds: [replacedDoc.id], targetFolderId: "folder-proj-child", requireUnlock: true },
      adminUser,
      ctx
    );
    assert.equal(moved.movedItems[0].item.folder_id, "folder-proj-child");

    // Moving to un-unlocked About Me fails 403
    await assert.rejects(
      () =>
        moveFinderItems(
          db,
          { itemIds: [replacedDoc.id], targetFolderId: "folder-about", requireUnlock: true },
          adminUser,
          ctx
        ),
      (err) => err.statusCode === 403
    );

    // 6. Rename document
    const renamed = await renameFinderItem(
      db,
      { itemId: replacedDoc.id, name: "system-architecture.png", requireUnlock: true },
      adminUser,
      ctx
    );
    assert.equal(renamed.item.name, "system-architecture.png");

    // 7. Locked Folder requires correct password even for Admin
    await assert.rejects(
      () => unlockFolderForAdminSession(db, ctx.sessionId, "folder-locked", { password: "wrong" }, adminUser, ctx),
      (err) => err.statusCode === 401
    );
    const lockedOk = await unlockFolderForAdminSession(
      db,
      ctx.sessionId,
      "folder-locked",
      { password: "2Quick4u!" },
      adminUser,
      ctx
    );
    assert.ok(lockedOk.lockedFolder.unlockToken);
    const lockedDoc = await uploadFinderDocument(
      db,
      cfg,
      {
        file: { filename: "passport.pdf", buffer: validPdf },
        folderId: "folder-locked",
        requireUnlock: true,
      },
      adminUser,
      ctx
    );
    assert.ok(lockedDoc.url_href.startsWith("/api/public/finder/locked/file/"));

    // 8. Delete document cleans up DB record, media_assets, AND disk file
    const lockedDiskPath = path.join(tmpDir, lockedDoc.storage_key);
    assert.ok(fs.existsSync(lockedDiskPath));
    await deleteFinderItem(db, cfg, { itemId: lockedDoc.id, requireUnlock: true }, adminUser, ctx);
    assert.equal(fs.existsSync(lockedDiskPath), false);
    assert.equal(db.tables.finder_documents.some((d) => d.id === lockedDoc.id), false);
    assert.equal(db.tables.media_assets.some((m) => m.id === lockedDoc.media_asset_id), false);

    // 9. Lock folder again removes permission cleanly
    await lockFolderForAdminSession(db, ctx.sessionId, "folder-projects", adminUser, ctx);
    const afterPerms = await getAdminFinderPermissions(db, ctx.sessionId);
    assert.equal(afterPerms.effectiveUnlockedIds.includes("folder-projects"), false);

    // 10. Audit log recorded operations with source/dest & admin identity
    assert.ok(db.tables.audit_logs.some((a) => a.action === "finder.doc_upload" && a.admin_username === "sourav"));
    assert.ok(db.tables.audit_logs.some((a) => a.action === "finder.doc_move" && a.details_json.destinationFolderId === "folder-proj-child"));

    // 11. Atomic rollback: failed DB write deletes uploaded file on disk (no orphaned binary)
    const brokenDb = createMockCmsDb({ simulateDocInsertFailure: true });
    await unlockFolderForAdminSession(brokenDb, ctx.sessionId, "folder-projects", {}, adminUser, ctx);
    const filesBefore = fs.readdirSync(path.join(tmpDir, "finder")).length;
    await assert.rejects(() =>
      uploadFinderDocument(
        brokenDb,
        cfg,
        { file: { filename: "rollback.png", buffer: validPng }, folderId: "folder-projects", requireUnlock: true },
        adminUser,
        ctx
      )
    );
    const filesAfter = fs.readdirSync(path.join(tmpDir, "finder")).length;
    assert.equal(filesAfter, filesBefore);

    // 12. Security: Unauthenticated visitor request fails admin session authentication check
    const unauth = await authenticateAdminRequest(db, { headers: {} }, cfg);
    assert.equal(unauth, null);
    const spoofed = await authenticateAdminRequest(
      db,
      { headers: { cookie: `${cfg.sessionCookieName}=forged-visitor-token` } },
      { ...cfg, sessionCookieName: cfg.sessionCookieName }
    ).catch(() => null);
    assert.equal(spoofed, null);
  } finally {
    fs.rmSync(tmpDir, { recursive: true, force: true });
  }
});
