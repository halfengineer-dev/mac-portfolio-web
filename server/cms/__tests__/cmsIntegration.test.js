import assert from "node:assert/strict";
import fs from "node:fs";
import http from "node:http";
import os from "node:os";
import path from "node:path";
import test from "node:test";
import pg from "pg";
import { createCmsRequestHandler } from "../router.js";

const TEST_DB_URL =
  process.env.TEST_DATABASE_URL || "postgresql://sourav@127.0.0.1:5432/souravdubey_cms_test";

// Minimal valid 1x1 PNG binary
const VALID_PNG_BYTES = Buffer.from(
  "89504e470d0a1a0a0000000d4948445200000001000000010802000000907753de0000000c4944415408d763f8ffff3f0005fe02fea7d66b6b0000000049454e44ae426082",
  "hex"
);

// Minimal valid WAV PCM header + 16 bytes of silence
function createMinimalWavBuffer() {
  const buf = Buffer.alloc(60);
  buf.write("RIFF", 0);
  buf.writeUInt32LE(52, 4);
  buf.write("WAVE", 8);
  buf.write("fmt ", 12);
  buf.writeUInt32LE(16, 16);
  buf.writeUInt16LE(1, 20);
  buf.writeUInt16LE(1, 22);
  buf.writeUInt32LE(44100, 24);
  buf.writeUInt32LE(88200, 28);
  buf.writeUInt16LE(2, 32);
  buf.writeUInt16LE(16, 34);
  buf.write("data", 36);
  buf.writeUInt32LE(16, 40);
  return buf;
}

const VALID_PDF_BYTES = Buffer.from(
  "%PDF-1.4\n1 0 obj<< /Type /Catalog /Pages 2 0 R >>endobj\n2 0 obj<< /Type /Pages /Kids [3 0 R] /Count 1 >>endobj\n3 0 obj<< /Type /Page /Parent 2 0 R /MediaBox [0 0 200 200] >>endobj\ntrailer<< /Root 1 0 R >>\n%%EOF\n",
  "utf8"
);

async function resetTestDatabase() {
  const pool = new pg.Pool({ connectionString: TEST_DB_URL });
  try {
    await pool.query("DROP SCHEMA public CASCADE; CREATE SCHEMA public;");
  } finally {
    await pool.end();
  }
}

function buildMultipart(parts) {
  const boundary = `----sdTestBoundary${Date.now()}${Math.random().toString(16).slice(2)}`;
  const chunks = [];
  for (const part of parts) {
    if (part.filename) {
      chunks.push(
        Buffer.from(
          `--${boundary}\r\nContent-Disposition: form-data; name="${part.name}"; filename="${part.filename}"\r\nContent-Type: ${part.contentType || "application/octet-stream"}\r\n\r\n`,
          "utf8"
        )
      );
      chunks.push(Buffer.isBuffer(part.data) ? part.data : Buffer.from(part.data));
      chunks.push(Buffer.from("\r\n", "utf8"));
    } else {
      chunks.push(
        Buffer.from(
          `--${boundary}\r\nContent-Disposition: form-data; name="${part.name}"\r\n\r\n${String(part.value)}\r\n`,
          "utf8"
        )
      );
    }
  }
  chunks.push(Buffer.from(`--${boundary}--\r\n`, "utf8"));
  return {
    body: Buffer.concat(chunks),
    contentType: `multipart/form-data; boundary=${boundary}`,
  };
}

test("PostgreSQL CMS end-to-end auth, security, draft/publish, Finder, Resume, Wallpaper, Dock, Music & restore", async () => {
  await resetTestDatabase();

  const tempUploadDir = fs.mkdtempSync(path.join(os.tmpdir(), "sd-cms-uploads-"));
  const handler = createCmsRequestHandler({
    databaseUrl: TEST_DB_URL,
    env: {
      ...process.env,
      DATABASE_URL: TEST_DB_URL,
      CMS_UPLOAD_DIR: tempUploadDir,
      CMS_SESSION_TTL_HOURS: "24",
    },
  });

  const server = http.createServer((req, res) => {
    handler(req, res, () => {
      res.statusCode = 404;
      res.end("Not Found");
    });
  });

  await new Promise((resolve) => server.listen(0, "127.0.0.1", resolve));
  const addr = server.address();
  const baseUrl = `http://127.0.0.1:${addr.port}`;

  let sessionCookie = "";
  let csrfToken = "";

  async function api(pathname, options = {}) {
    const headers = { ...(options.headers || {}) };
    if (sessionCookie) headers.Cookie = sessionCookie;
    if (options.useCsrf !== false && csrfToken && options.method && options.method !== "GET") {
      headers["X-CSRF-Token"] = csrfToken;
    }
    const res = await fetch(`${baseUrl}${pathname}`, {
      ...options,
      headers,
    });
    const setCookie = res.headers.get("set-cookie");
    if (setCookie) {
      sessionCookie = setCookie.split(";")[0];
    }
    const ct = res.headers.get("content-type") || "";
    const data = ct.includes("application/json")
      ? await res.json()
      : Buffer.from(await res.arrayBuffer());
    return { status: res.status, headers: res.headers, data };
  }

  try {
    // 1. Unauthenticated admin access must fail with 401
    const unauthState = await api("/api/admin/state");
    assert.equal(unauthState.status, 401);

    const status0 = await api("/api/admin/auth/status");
    assert.equal(status0.status, 200);
    assert.equal(status0.data.initialized, false);
    assert.equal(status0.data.authenticated, false);

    // 2. Initial setup & duplicate setup guard
    const setupRes = await api("/api/admin/auth/setup", {
      method: "POST",
      useCsrf: false,
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        username: "admin",
        email: "admin@sourav.dev",
        phone: "9998887776",
        displayName: "Sourav Owner",
        password: "StrongTestPassword!987",
      }),
    });
    assert.equal(setupRes.status, 201);
    assert.ok(setupRes.data.csrfToken);
    assert.ok(sessionCookie.includes("sd_admin_session="));
    csrfToken = setupRes.data.csrfToken;

    const dupSetup = await api("/api/admin/auth/setup", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        username: "hacker",
        password: "AnotherPassword!123",
      }),
    });
    assert.ok(dupSetup.status >= 400);

    // 3. CSRF enforcement on authenticated mutations
    const missingCsrf = await api("/api/admin/profile", {
      method: "PUT",
      useCsrf: false,
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ shortHeadline: "Should Fail Without CSRF" }),
    });
    assert.equal(missingCsrf.status, 403);

    // 4. Rate limiting on wrong login attempts from separate IP
    for (let i = 0; i < 12; i += 1) {
      const badLogin = await fetch(`${baseUrl}/api/admin/auth/login`, {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          "X-Forwarded-For": "203.0.113.55",
        },
        body: JSON.stringify({ identifier: "admin", password: "wrong" }),
      });
      assert.equal(badLogin.status, 401);
    }
    const throttled = await fetch(`${baseUrl}/api/admin/auth/login`, {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        "X-Forwarded-For": "203.0.113.55",
      },
      body: JSON.stringify({ identifier: "admin", password: "wrong" }),
    });
    assert.equal(throttled.status, 429);

    // 5. Draft vs Published isolation & private info redaction
    const pubBefore = await fetch(`${baseUrl}/api/public/portfolio`).then((r) => r.json());
    assert.equal(pubBefore.publishedVersion, 1);

    const stateRes = await api("/api/admin/state");
    assert.equal(stateRes.status, 200);
    const updatedProfile = {
      ...stateRes.data.draft.profile,
      shortHeadline: "Draft CMS Engineer Headline",
      phone: "+1-555-0199",
      showPhonePublic: false,
      showEmailPublic: false,
    };
    const saveProfile = await api("/api/admin/profile", {
      method: "PUT",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(updatedProfile),
    });
    assert.equal(saveProfile.status, 200);

    // Public portfolio MUST NOT see draft changes
    const pubStillOld = await fetch(`${baseUrl}/api/public/portfolio`).then((r) => r.json());
    assert.notEqual(pubStillOld.profile.shortHeadline, "Draft CMS Engineer Headline");

    // Preview token MUST see draft headline
    const tokRes = await api("/api/admin/preview/token", { method: "POST", headers: { "Content-Type": "application/json" }, body: "{}" });
    assert.equal(tokRes.status, 200);
    const previewRes = await fetch(
      `${baseUrl}/api/admin/preview/portfolio?token=${encodeURIComponent(tokRes.data.token)}`
    ).then((r) => r.json());
    assert.equal(previewRes.isPreview, true);
    assert.equal(previewRes.profile.shortHeadline, "Draft CMS Engineer Headline");

    // 6. Project creation + Finder synchronization
    const createProj = await api("/api/admin/projects", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        name: "Orbital Telemetry",
        slug: "orbital-telemetry",
        shortDescription: "Realtime WebSocket mission monitor",
        detailedDescription: "Built for live orbital streaming",
        category: "Systems",
        technologies: ["Rust", "React", "PostgreSQL"],
        showInFinder: true,
        showInListing: true,
        visible: true,
        keyFeatures: ["Sub-20ms frame stream"],
      }),
    });
    assert.equal(createProj.status, 200);

    // 7. Finder document create, XSS sanitization & draft vs publish
    const aboutFolder = stateRes.data.draft.finder.folders.find((f) => f.locationType === "about");
    assert.ok(aboutFolder);
    const docCreate = await api("/api/admin/finder/documents", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        folderId: aboutFolder.id,
        name: "ReleaseNotes.md",
        fileType: "md",
        subtitle: "Architecture Notes",
        draftContent: "# Hello World\n<script>alert(1)</script>\n\n**Safe Content**",
        visible: true,
        status: "draft",
      }),
    });
    assert.equal(docCreate.status, 200);
    assert.equal(docCreate.data.document.draft_content.includes("<script>"), false);

    // Public Finder shouldn't expose unpublished draft doc yet
    const finderBefore = await fetch(`${baseUrl}/api/public/finder`).then((r) => r.json());
    assert.equal(
      finderBefore.finder.documents.some((d) => d.name === "ReleaseNotes.md"),
      false
    );

    // Mark doc published and publish snapshot
    const docPublish = await api("/api/admin/finder/documents", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        id: docCreate.data.document.id,
        folderId: aboutFolder.id,
        name: "ReleaseNotes.md",
        fileType: "md",
        subtitle: "Architecture Notes",
        draftContent: "# Hello World\n\n**Published Markdown**",
        visible: true,
        status: "published",
        publishNow: true,
      }),
    });
    assert.equal(docPublish.status, 200);

    // 7b. Locked Folder: public payload hides locked files, upload PDF/image to Locked Folder, unlock with 2Quick4u!
    const lockedFolder = stateRes.data.draft.finder.folders.find((f) => f.locationType === "locked");
    assert.ok(lockedFolder);
    assert.equal(lockedFolder.isLocked, true);
    assert.equal(
      finderBefore.finder.documents.some((d) => d.folderId === lockedFolder.id),
      false
    );

    const lockedImgMp = buildMultipart([
      { name: "folderId", value: lockedFolder.id },
      { name: "name", value: "secret-diagram.png" },
      { name: "publishNow", value: "true" },
      { name: "file", filename: "secret-diagram.png", contentType: "image/png", data: VALID_PNG_BYTES },
    ]);
    const lockedImgRes = await api("/api/admin/finder/documents/upload", {
      method: "POST",
      headers: { "Content-Type": lockedImgMp.contentType },
      body: lockedImgMp.body,
    });
    assert.equal(lockedImgRes.status, 201);

    // Direct /uploads/locked/* must be forbidden
    const directLockedRes = await fetch(`${baseUrl}/uploads/locked/initial-documents.pdf`);
    assert.equal(directLockedRes.status, 403);

    // Wrong password rejected, 2Quick4u! accepted
    const badUnlock = await api("/api/public/finder/locked/unlock", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ password: "wrong-password" }),
    });
    assert.equal(badUnlock.status, 401);

    const okUnlock = await api("/api/public/finder/locked/unlock", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ password: "2Quick4u!" }),
    });
    assert.equal(okUnlock.status, 200);
    assert.ok(okUnlock.data.unlockToken);
    assert.ok(okUnlock.data.documents.some((d) => d.name === "documents.pdf"));
    assert.ok(okUnlock.data.documents.some((d) => d.name === "secret-diagram.png"));

    const unlockedImg = okUnlock.data.documents.find((d) => d.name === "secret-diagram.png");
    const streamedLockedImg = await api(unlockedImg.imageUrl);
    assert.equal(streamedLockedImg.status, 200);
    assert.equal(Buffer.isBuffer(streamedLockedImg.data), true);

    // 8. Resume upload: magic-byte rejection + valid PDF + active delete protection
    const fakePdfMp = buildMultipart([
      { name: "displayName", value: "Fake Resume" },
      { name: "file", filename: "fake.pdf", contentType: "application/pdf", data: Buffer.from("<html>alert</html>") },
    ]);
    const badResume = await api("/api/admin/resumes/upload", {
      method: "POST",
      headers: { "Content-Type": fakePdfMp.contentType },
      body: fakePdfMp.body,
    });
    assert.equal(badResume.status, 400);

    const oldResumeId = stateRes.data.draft.activeResume.id;
    const validPdfMp = buildMultipart([
      { name: "displayName", value: "Sourav 2026 Resume" },
      { name: "versionLabel", value: "v2.0" },
      { name: "activateNow", value: "true" },
      { name: "file", filename: "resume-v2.pdf", contentType: "application/pdf", data: VALID_PDF_BYTES },
    ]);
    const okResume = await api("/api/admin/resumes/upload", {
      method: "POST",
      headers: { "Content-Type": validPdfMp.contentType },
      body: validPdfMp.body,
    });
    assert.equal(okResume.status, 201);
    assert.equal(Boolean(okResume.data.resume.is_active ?? okResume.data.resume.isActive), true);

    // Cannot delete active resume
    const delActiveResume = await api(`/api/admin/resumes/${okResume.data.resume.id}`, {
      method: "DELETE",
    });
    assert.ok(delActiveResume.status >= 400);

    // 9. Wallpaper PNG upload + set default
    const wallMp = buildMultipart([
      { name: "name", value: "Tahoe Indigo Test" },
      { name: "category", value: "Custom" },
      { name: "setDefault", value: "true" },
      { name: "file", filename: "tahoe-test.png", contentType: "image/png", data: VALID_PNG_BYTES },
    ]);
    const wallRes = await api("/api/admin/wallpapers/upload", {
      method: "POST",
      headers: { "Content-Type": wallMp.contentType },
      body: wallMp.body,
    });
    assert.equal(wallRes.status, 201);
    assert.equal(Boolean(wallRes.data.wallpaper.is_default ?? wallRes.data.wallpaper.isDefault), true);

    // 10. Dock update (reject arbitrary unknown app IDs, accept registered ones)
    const badDockRes = await api("/api/admin/dock", {
      method: "PUT",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        apps: [
          ...stateRes.data.draft.dock,
          { id: "arbitrary-shell-exec", name: "EvilApp", kind: "exec" },
        ],
      }),
    });
    assert.equal(badDockRes.status, 400);

    const dockRes = await api("/api/admin/dock", {
      method: "PUT",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        apps: stateRes.data.draft.dock.map((app) =>
          app.id === "finder" ? { ...app, name: "Finder Pro" } : app
        ),
      }),
    });
    assert.equal(dockRes.status, 200);
    assert.equal(dockRes.data.dock.find((a) => (a.app_id || a.id) === "finder").display_name, "Finder Pro");

    // 11. Music WAV upload + playlist
    const musicMp = buildMultipart([
      { name: "title", value: "Midnight Synth" },
      { name: "artist", value: "Sourav Studio" },
      { name: "album", value: "Tahoe Sessions" },
      { name: "audio", filename: "midnight.wav", contentType: "audio/wav", data: createMinimalWavBuffer() },
    ]);
    const musicRes = await api("/api/admin/music/tracks/upload", {
      method: "POST",
      headers: { "Content-Type": musicMp.contentType },
      body: musicMp.body,
    });
    assert.equal(musicRes.status, 201);

    // 12. Publish all changes & verify public APIs reflect them cleanly
    const pubRes = await api("/api/admin/publish", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ notes: "Integration release" }),
    });
    assert.equal(pubRes.status, 200);
    assert.equal(pubRes.data.publishedVersion, 2);

    const pubAfter = await fetch(`${baseUrl}/api/public/portfolio`).then((r) => r.json());
    assert.equal(pubAfter.publishedVersion, 2);
    assert.equal(pubAfter.profile.shortHeadline, "Draft CMS Engineer Headline");
    // Private email/phone redacted when showEmailPublic/showPhonePublic are false
    assert.equal(pubAfter.profile.phone, "");
    assert.equal(pubAfter.profile.email, "");
    assert.ok(pubAfter.projects.some((p) => p.slug === "orbital-telemetry"));
    assert.ok(pubAfter.finder.documents.some((d) => d.name === "ReleaseNotes.md"));
    assert.equal(pubAfter.defaultWallpaperId, wallRes.data.wallpaper.id);
    assert.equal(pubAfter.dock.find((a) => a.id === "finder").name, "Finder Pro");
    assert.ok(pubAfter.music.songs.some((s) => s.title === "Midnight Synth"));

    // Public resume streaming serves the newly uploaded PDF bytes
    const streamedPdf = await api("/files/resume.pdf");
    assert.equal(streamedPdf.status, 200);
    assert.ok(Buffer.isBuffer(streamedPdf.data));
    assert.equal(streamedPdf.data.toString("utf8").startsWith("%PDF-1.4"), true);

    // 13. Restore version history (restore profile back & verify) + backup export + audit logs
    const versionsRes = await api("/api/admin/versions?entityType=personal_profile");
    assert.equal(versionsRes.status, 200);
    assert.ok(versionsRes.data.versions.length >= 1);
    const restoreRes = await api(`/api/admin/versions/${versionsRes.data.versions[0].id}/restore`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: "{}",
    });
    assert.equal(restoreRes.status, 200);

    // Reactivate v1 resume and delete v2 resume
    const reactivateOld = await api(`/api/admin/resumes/${oldResumeId}/activate`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: "{}",
    });
    assert.equal(reactivateOld.status, 200);
    const delV2 = await api(`/api/admin/resumes/${okResume.data.resume.id}`, {
      method: "DELETE",
    });
    assert.equal(delV2.status, 200);

    const backupRes = await api("/api/admin/backup/export");
    assert.equal(backupRes.status, 200);
    assert.ok(backupRes.data.draftState);
    assert.ok(backupRes.data.publishedState);
    assert.equal(backupRes.data.publishedVersion, 2);

    const auditRes = await api("/api/admin/audit-logs?limit=20");
    assert.equal(auditRes.status, 200);
    assert.ok(auditRes.data.logs.length >= 5);

    // 14. Logout invalidates session, valid login restores a fresh session
    const logoutRes = await api("/api/admin/auth/logout", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: "{}",
    });
    assert.equal(logoutRes.status, 200);
    const afterLogout = await api("/api/admin/overview");
    assert.equal(afterLogout.status, 401);

    const reLogin = await api("/api/admin/auth/login", {
      method: "POST",
      useCsrf: false,
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ identifier: "9998887776", password: "StrongTestPassword!987" }),
    });
    assert.equal(reLogin.status, 200);
    assert.ok(reLogin.data.csrfToken);
    csrfToken = reLogin.data.csrfToken;
    const overviewAfterLogin = await api("/api/admin/overview");
    assert.ok(overviewAfterLogin.data.status);
    assert.equal(overviewAfterLogin.status, 200);

    // 15. Recruiter Mode CMS draft/publish isolation, PDF export, contact form & anonymous analytics
    const recDraftEdit = await api("/api/admin/recruiter-mode", {
      method: "PUT",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        enabled: true,
        headline: "Unpublished Draft Headline",
        availabilityStatus: "available-freelance",
        availabilityLabel: "Available for Contract",
        showLocation: false,
      }),
    });
    assert.equal(recDraftEdit.status, 200);
    assert.equal(recDraftEdit.data.recruiterMode.headline, "Unpublished Draft Headline");

    // Public route must NOT expose unpublished Recruiter Mode changes
    const pubBeforeRec = await fetch(`${baseUrl}/api/public/portfolio`).then((r) => r.json());
    assert.notEqual(pubBeforeRec.recruiterMode.headline, "Unpublished Draft Headline");

    // Draft preview MUST expose unpublished Recruiter Mode changes
    const prevRec = await api("/api/admin/preview/portfolio");
    assert.equal(prevRec.status, 200);
    assert.equal(prevRec.data.recruiterMode.headline, "Unpublished Draft Headline");

    // Publish and confirm Recruiter Mode updates go live
    const pubRecRes = await api("/api/admin/publish", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ notes: "Recruiter Mode test publish" }),
    });
    assert.equal(pubRecRes.status, 200);
    const pubAfterRec = await fetch(`${baseUrl}/api/public/portfolio`).then((r) => r.json());
    assert.equal(pubAfterRec.recruiterMode.headline, "Unpublished Draft Headline");
    assert.equal(pubAfterRec.recruiterMode.availabilityStatus, "available-freelance");

    // Generated Professional Profile A4 PDF endpoint
    const recPdf = await fetch(`${baseUrl}/api/public/recruiter/profile.pdf?download=1`);
    assert.equal(recPdf.status, 200);
    assert.equal(recPdf.headers.get("content-type"), "application/pdf");
    assert.ok((recPdf.headers.get("content-disposition") || "").includes("attachment"));
    const recPdfBuf = Buffer.from(await recPdf.arrayBuffer());
    assert.equal(recPdfBuf.toString("utf8").startsWith("%PDF-1.4"), true);

    // Direct /uploads/resumes/* access must be blocked for visitors
    const blockedResumeUpload = await fetch(`${baseUrl}/uploads/resumes/anything.pdf`);
    assert.equal(blockedResumeUpload.status, 403);

    // Contact form validation + submission + admin inbox
    const badContact = await fetch(`${baseUrl}/api/public/contact`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ name: "A", email: "bad-email", message: "short" }),
    });
    assert.equal(badContact.status, 400);

    const okContact = await fetch(`${baseUrl}/api/public/contact`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        name: "Alex Hiring",
        company: "Acme Labs",
        email: "alex@acme.dev",
        opportunityType: "Full-time position",
        message: "We would love to discuss a Senior Full Stack role.",
      }),
    });
    assert.equal(okContact.status, 201);

    const adminInbox = await api("/api/admin/contact-submissions");
    assert.equal(adminInbox.status, 200);
    assert.ok(adminInbox.data.submissions.some((s) => s.email === "alex@acme.dev"));

    // Anonymous analytics endpoint
    const evtRes = await fetch(`${baseUrl}/api/public/analytics/event`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ event: "recruiter_opened", source: "integration-test" }),
    });
    assert.equal(evtRes.status, 202);
    const analyticsSummary = await api("/api/admin/analytics");
    assert.equal(analyticsSummary.status, 200);
    assert.ok(analyticsSummary.data.counts.recruiter_opened >= 1);
  } finally {
    await new Promise((resolve) => server.close(resolve));
    await handler.close();
    fs.rmSync(tempUploadDir, { recursive: true, force: true });
  }
});
