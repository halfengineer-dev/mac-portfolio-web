import crypto from "node:crypto";
import path from "node:path";
import { DOCK_PRIMARY_APPS } from "../../src/constants/dockConfig.js";
import { normalizeRecruiterModeConfig } from "../../src/constants/recruiterDefaults.js";
import { normalizePortfolioMomentsConfig } from "../../src/constants/portfolioMomentsDefaults.js";
import { LAUNCHPAD_ELIGIBLE_APP_IDS } from "../../src/constants/appRegistry.js";
import { normalizeLaunchpadConfig } from "../../src/applications/launchpad/launchpadConfig.js";
import { recordAudit, recordVersion } from "./authService.js";
import { getKv, queryAll, queryOne, runInTransaction, setKv } from "./db.js";
import { compilePayload, invalidatePublishedCache, mapFinderDocumentForPayload } from "./publisher.js";
import {
  detectBinaryFileType,
  hashPassword,
  sanitizeMarkdownText,
  sanitizeOptionalUrl,
  sanitizePlainText,
  sanitizeSlug,
  signPreviewToken,
  verifyPassword,
  verifyPreviewToken,
} from "./security.js";
import {
  deleteStoredFileIfExists,
  extractHeicWallpaperAsset,
  probeAudioMetadata,
  saveUploadedFile,
} from "./storage.js";

const SUPPORTED_DOCK_IDS = new Set([
  ...DOCK_PRIMARY_APPS.map((a) => a.id),
  "systemSettings",
  "trash",
]);

function strArr(arr, maxItems = 50, maxLen = 300) {
  if (!Array.isArray(arr)) return [];
  return arr
    .map((v) => sanitizePlainText(v, maxLen))
    .filter(Boolean)
    .slice(0, maxItems);
}

// ---------------------------------------------------------------------------
// Personal Profile & Hero
// ---------------------------------------------------------------------------
export async function updateProfile(db, body, user, context = {}) {
  const prev = await getKv(db, "personal_profile", {});
  const next = {
    fullName: sanitizePlainText(body.fullName ?? prev.fullName, 120),
    firstName: sanitizePlainText(body.firstName ?? prev.firstName, 60),
    lastName: sanitizePlainText(body.lastName ?? prev.lastName, 60),
    professionalTitle: sanitizePlainText(body.professionalTitle ?? prev.professionalTitle, 200),
    shortHeadline: sanitizePlainText(body.shortHeadline ?? prev.shortHeadline, 200),
    tagline: sanitizePlainText(body.tagline ?? prev.tagline, 300),
    description: sanitizePlainText(body.description ?? prev.description, 1000),
    shortIntroduction: sanitizePlainText(body.shortIntroduction ?? prev.shortIntroduction, 1500),
    fullBiography: sanitizeMarkdownText(body.fullBiography ?? prev.fullBiography, 20000),
    location: sanitizePlainText(body.location ?? prev.location, 120),
    country: sanitizePlainText(body.country ?? prev.country, 80),
    timezone: sanitizePlainText(body.timezone ?? prev.timezone, 80) || "Asia/Kolkata",
    profileImage: sanitizeOptionalUrl(body.profileImage ?? prev.profileImage) || "/images/profile.png",
    profileAvatar: sanitizeOptionalUrl(body.profileAvatar ?? prev.profileAvatar) || "/images/profile.png",
    availabilityStatus: ["available", "busy", "open", "unavailable"].includes(body.availabilityStatus)
      ? body.availabilityStatus
      : prev.availabilityStatus || "available",
    currentProfessionalStatus: sanitizePlainText(
      body.currentProfessionalStatus ?? prev.currentProfessionalStatus,
      200
    ),
    email: sanitizePlainText(body.email ?? prev.email, 160),
    phone: sanitizePlainText(body.phone ?? prev.phone, 40),
    website: sanitizeOptionalUrl(body.website ?? prev.website) || "",
    preferredContactMethod: sanitizePlainText(body.preferredContactMethod ?? prev.preferredContactMethod, 60),
    showEmailPublic: typeof body.showEmailPublic === "boolean" ? body.showEmailPublic : Boolean(prev.showEmailPublic ?? true),
    showPhonePublic: typeof body.showPhonePublic === "boolean" ? body.showPhonePublic : Boolean(prev.showPhonePublic ?? false),
    hero: {
      mainNameText: sanitizePlainText(body.hero?.mainNameText ?? prev.hero?.mainNameText, 120),
      subtitle: sanitizePlainText(body.hero?.subtitle ?? prev.hero?.subtitle, 240),
      professionLabels: strArr(body.hero?.professionLabels ?? prev.hero?.professionLabels, 12, 80),
      welcomeMessage: sanitizePlainText(body.hero?.welcomeMessage ?? prev.hero?.welcomeMessage, 200),
      supportingDescription: sanitizePlainText(
        body.hero?.supportingDescription ?? prev.hero?.supportingDescription,
        500
      ),
      animatedText: sanitizePlainText(body.hero?.animatedText ?? prev.hero?.animatedText, 240),
      visible: typeof body.hero?.visible === "boolean" ? body.hero.visible : Boolean(prev.hero?.visible ?? true),
      alignment: ["left", "center", "right"].includes(body.hero?.alignment)
        ? body.hero.alignment
        : prev.hero?.alignment || "center",
      animationStyle: ["cinematic", "subtle", "none"].includes(body.hero?.animationStyle)
        ? body.hero.animationStyle
        : prev.hero?.animationStyle || "cinematic",
    },
    systemIdentity: {
      portfolioVersion: sanitizePlainText(body.systemIdentity?.portfolioVersion ?? prev.systemIdentity?.portfolioVersion, 80),
      osName: sanitizePlainText(body.systemIdentity?.osName ?? prev.systemIdentity?.osName, 80),
      chip: sanitizePlainText(body.systemIdentity?.chip ?? prev.systemIdentity?.chip, 100),
      memory: sanitizePlainText(body.systemIdentity?.memory ?? prev.systemIdentity?.memory, 60),
      serialNumber: sanitizePlainText(body.systemIdentity?.serialNumber ?? prev.systemIdentity?.serialNumber, 60),
      latestUpdate: sanitizePlainText(body.systemIdentity?.latestUpdate ?? prev.systemIdentity?.latestUpdate, 240),
    },
  };

  if (!next.fullName) {
    throw Object.assign(new Error("Full name is required."), { statusCode: 400 });
  }

  await setKv(db, "personal_profile", next);
  await recordVersion(db, {
    entityType: "personal_profile",
    entityId: "singleton",
    operation: "update",
    summary: `Updated personal profile (${next.fullName})`,
    previous: prev,
    next,
    user,
  });
  await recordAudit(db, {
    user,
    action: "profile.update",
    resourceType: "personal_profile",
    resourceId: "singleton",
    ip: context.ip,
    userAgent: context.userAgent,
  });

  return next;
}

// ---------------------------------------------------------------------------
// About Me Meta & Content Blocks
// ---------------------------------------------------------------------------
export async function updateAbout(db, body, user, context = {}) {
  const prevMeta = await getKv(db, "about_meta", {});
  const prevBlocks = await queryAll(db, "SELECT * FROM about_blocks ORDER BY display_order ASC");

  const nextMeta = {
    sectionTitle: sanitizePlainText(body.meta?.sectionTitle ?? prevMeta.sectionTitle, 160),
    shortIntroduction: sanitizePlainText(body.meta?.shortIntroduction ?? prevMeta.shortIntroduction, 1500),
    detailedBiography: sanitizeMarkdownText(body.meta?.detailedBiography ?? prevMeta.detailedBiography, 30000),
    careerJourney: sanitizeMarkdownText(body.meta?.careerJourney ?? prevMeta.careerJourney, 15000),
    educationSummary: sanitizePlainText(body.meta?.educationSummary ?? prevMeta.educationSummary, 500),
    professionalInterests: strArr(body.meta?.professionalInterests ?? prevMeta.professionalInterests, 20, 120),
    personalInterests: strArr(body.meta?.personalInterests ?? prevMeta.personalInterests, 20, 120),
    achievements: strArr(body.meta?.achievements ?? prevMeta.achievements, 30, 300),
    certifications: strArr(body.meta?.certifications ?? prevMeta.certifications, 30, 300),
    languages: strArr(body.meta?.languages ?? prevMeta.languages, 20, 80),
    additionalInfo: sanitizeMarkdownText(body.meta?.additionalInfo ?? prevMeta.additionalInfo, 10000),
  };

  await runInTransaction(db, async (client) => {
    await setKv(client, "about_meta", nextMeta);

    if (Array.isArray(body.blocks)) {
      await client.query("DELETE FROM about_blocks");
      for (let i = 0; i < body.blocks.length; i += 1) {
        const b = body.blocks[i] || {};
        const id = sanitizeSlug(b.id || `about-blk-${crypto.randomUUID().slice(0, 8)}`);
        const content = {
          paragraphs: strArr(b.content?.paragraphs || [], 20, 5000),
          bullets: strArr(b.content?.bullets || [], 30, 500),
          links: Array.isArray(b.content?.links)
            ? b.content.links
                .map((l) => ({
                  label: sanitizePlainText(l?.label, 120),
                  url: sanitizeOptionalUrl(l?.url),
                }))
                .filter((l) => l.label && l.url)
            : [],
          imageUrl: sanitizeOptionalUrl(b.content?.imageUrl),
        };
        await client.query(
          `INSERT INTO about_blocks (id, section_key, block_type, title, content_json, display_order, visible, status, updated_at)
           VALUES ($1, $2, $3, $4, $5::jsonb, $6, $7, $8, NOW())`,
          [
            id,
            sanitizeSlug(b.sectionKey || "custom"),
            sanitizePlainText(b.blockType || "paragraph", 40),
            sanitizePlainText(b.title || "Untitled Block", 160),
            JSON.stringify(content),
            i,
            b.visible !== false,
            ["draft", "published", "archived"].includes(b.status) ? b.status : "published",
          ]
        );
      }
    }
  });

  const nextBlocks = await queryAll(db, "SELECT * FROM about_blocks ORDER BY display_order ASC");
  await recordVersion(db, {
    entityType: "about",
    entityId: "singleton",
    operation: "update",
    summary: `Updated About Me (${nextMeta.sectionTitle})`,
    previous: { meta: prevMeta, blocks: prevBlocks },
    next: { meta: nextMeta, blocks: nextBlocks },
    user,
  });
  await recordAudit(db, {
    user,
    action: "about.update",
    resourceType: "about",
    resourceId: "singleton",
    ip: context.ip,
    userAgent: context.userAgent,
  });

  return { meta: nextMeta, blocks: nextBlocks };
}

// ---------------------------------------------------------------------------
// Work Experience & Education CRUD
// ---------------------------------------------------------------------------
export async function upsertExperience(db, body, user, context = {}) {
  const id = body.id ? sanitizeSlug(body.id) : `exp-${crypto.randomUUID().slice(0, 8)}`;
  const prev = await queryOne(db, "SELECT * FROM experiences WHERE id = $1", [id]);
  const company = sanitizePlainText(body.company, 140);
  const jobTitle = sanitizePlainText(body.jobTitle || body.role, 140);
  if (!company || !jobTitle) {
    throw Object.assign(new Error("Company name and job title are required."), { statusCode: 400 });
  }
  const orderRow = await queryOne(db, "SELECT COALESCE(MAX(display_order), -1)::int AS mx FROM experiences");
  const displayOrder = Number.isFinite(Number(body.displayOrder))
    ? Number(body.displayOrder)
    : prev?.display_order ?? (orderRow?.mx ?? -1) + 1;

  await db.query(
    `INSERT INTO experiences (
      id, company, job_title, employment_type, start_date, end_date, is_current, location,
      logo_url, description, responsibilities_json, technologies_json, company_website,
      display_order, visible, status, updated_at
    ) VALUES ($1,$2,$3,$4,$5,$6,$7,$8,$9,$10,$11::jsonb,$12::jsonb,$13,$14,$15,$16,NOW())
    ON CONFLICT(id) DO UPDATE SET
      company=EXCLUDED.company, job_title=EXCLUDED.job_title, employment_type=EXCLUDED.employment_type,
      start_date=EXCLUDED.start_date, end_date=EXCLUDED.end_date, is_current=EXCLUDED.is_current,
      location=EXCLUDED.location, logo_url=EXCLUDED.logo_url, description=EXCLUDED.description,
      responsibilities_json=EXCLUDED.responsibilities_json, technologies_json=EXCLUDED.technologies_json,
      company_website=EXCLUDED.company_website, display_order=EXCLUDED.display_order,
      visible=EXCLUDED.visible, status=EXCLUDED.status, updated_at=NOW()`,
    [
      id,
      company,
      jobTitle,
      sanitizePlainText(body.employmentType || "Full-time", 60),
      sanitizePlainText(body.startDate || "", 40),
      body.isCurrent ? null : sanitizePlainText(body.endDate || "", 40),
      Boolean(body.isCurrent),
      sanitizePlainText(body.location || "", 120),
      sanitizeOptionalUrl(body.logoUrl),
      sanitizePlainText(body.description || "", 2000),
      JSON.stringify(strArr(body.responsibilities || body.highlights || [], 20, 500)),
      JSON.stringify(strArr(body.technologies || body.tags || [], 30, 60)),
      sanitizeOptionalUrl(body.companyWebsite),
      displayOrder,
      body.visible !== false,
      ["draft", "published", "archived"].includes(body.status) ? body.status : "published",
    ]
  );

  const next = await queryOne(db, "SELECT * FROM experiences WHERE id = $1", [id]);
  await recordAudit(db, {
    user,
    action: prev ? "experience.update" : "experience.create",
    resourceType: "experience",
    resourceId: id,
    ip: context.ip,
    userAgent: context.userAgent,
  });
  return next;
}

export async function deleteExperience(db, id, user, context = {}) {
  await db.query("DELETE FROM experiences WHERE id = $1", [id]);
  await recordAudit(db, {
    user,
    action: "experience.delete",
    resourceType: "experience",
    resourceId: id,
    ip: context.ip,
    userAgent: context.userAgent,
  });
}

export async function upsertEducation(db, body, user, context = {}) {
  const id = body.id ? sanitizeSlug(body.id) : `edu-${crypto.randomUUID().slice(0, 8)}`;
  const prev = await queryOne(db, "SELECT * FROM educations WHERE id = $1", [id]);
  const institution = sanitizePlainText(body.institution, 160);
  const degree = sanitizePlainText(body.degree, 160);
  if (!institution || !degree) {
    throw Object.assign(new Error("Institution and degree are required."), { statusCode: 400 });
  }
  const orderRow = await queryOne(db, "SELECT COALESCE(MAX(display_order), -1)::int AS mx FROM educations");
  const displayOrder = Number.isFinite(Number(body.displayOrder))
    ? Number(body.displayOrder)
    : prev?.display_order ?? (orderRow?.mx ?? -1) + 1;

  await db.query(
    `INSERT INTO educations (
      id, institution, degree, field_of_study, start_year, end_year, grade, description, logo_url,
      display_order, visible, status, updated_at
    ) VALUES ($1,$2,$3,$4,$5,$6,$7,$8,$9,$10,$11,$12,NOW())
    ON CONFLICT(id) DO UPDATE SET
      institution=EXCLUDED.institution, degree=EXCLUDED.degree, field_of_study=EXCLUDED.field_of_study,
      start_year=EXCLUDED.start_year, end_year=EXCLUDED.end_year, grade=EXCLUDED.grade,
      description=EXCLUDED.description, logo_url=EXCLUDED.logo_url, display_order=EXCLUDED.display_order,
      visible=EXCLUDED.visible, status=EXCLUDED.status, updated_at=NOW()`,
    [
      id,
      institution,
      degree,
      sanitizePlainText(body.fieldOfStudy || body.focus || "", 200),
      sanitizePlainText(body.startYear || "", 20),
      sanitizePlainText(body.endYear || "", 20),
      sanitizePlainText(body.grade || "", 40),
      sanitizePlainText(body.description || body.location || "", 1500),
      sanitizeOptionalUrl(body.logoUrl),
      displayOrder,
      body.visible !== false,
      ["draft", "published", "archived"].includes(body.status) ? body.status : "published",
    ]
  );

  const next = await queryOne(db, "SELECT * FROM educations WHERE id = $1", [id]);
  await recordAudit(db, {
    user,
    action: prev ? "education.update" : "education.create",
    resourceType: "education",
    resourceId: id,
    ip: context.ip,
    userAgent: context.userAgent,
  });
  return next;
}

export async function deleteEducation(db, id, user, context = {}) {
  await db.query("DELETE FROM educations WHERE id = $1", [id]);
  await recordAudit(db, {
    user,
    action: "education.delete",
    resourceType: "education",
    resourceId: id,
    ip: context.ip,
    userAgent: context.userAgent,
  });
}

// ---------------------------------------------------------------------------
// Skills CRUD & Reorder
// ---------------------------------------------------------------------------
export async function upsertSkill(db, body, user, context = {}) {
  const id = body.id ? sanitizeSlug(body.id) : `skill-${crypto.randomUUID().slice(0, 8)}`;
  const prev = await queryOne(db, "SELECT * FROM skills WHERE id = $1", [id]);
  const name = sanitizePlainText(body.name, 80);
  const category = sanitizePlainText(body.category || "Other Skills", 60);
  if (!name) {
    throw Object.assign(new Error("Skill name is required."), { statusCode: 400 });
  }
  const orderRow = await queryOne(db, "SELECT COALESCE(MAX(display_order), -1)::int AS mx FROM skills");
  const displayOrder = Number.isFinite(Number(body.displayOrder))
    ? Number(body.displayOrder)
    : prev?.display_order ?? (orderRow?.mx ?? -1) + 1;
  const prof =
    body.proficiency !== null && body.proficiency !== undefined && body.proficiency !== ""
      ? Math.max(1, Math.min(100, Number(body.proficiency) || 50))
      : null;

  await db.query(
    `INSERT INTO skills (id, name, category, icon, proficiency, show_proficiency, description, display_order, visible, status, updated_at)
     VALUES ($1,$2,$3,$4,$5,$6,$7,$8,$9,$10,NOW())
     ON CONFLICT(id) DO UPDATE SET
       name=EXCLUDED.name, category=EXCLUDED.category, icon=EXCLUDED.icon,
       proficiency=EXCLUDED.proficiency, show_proficiency=EXCLUDED.show_proficiency,
       description=EXCLUDED.description, display_order=EXCLUDED.display_order,
       visible=EXCLUDED.visible, status=EXCLUDED.status, updated_at=NOW()`,
    [
      id,
      name,
      category,
      sanitizeOptionalUrl(body.icon),
      prof,
      Boolean(body.showProficiency && prof !== null),
      sanitizePlainText(body.description || "", 300),
      displayOrder,
      body.visible !== false,
      ["draft", "published", "archived"].includes(body.status) ? body.status : "published",
    ]
  );
  const next = await queryOne(db, "SELECT * FROM skills WHERE id = $1", [id]);
  await recordAudit(db, {
    user,
    action: prev ? "skill.update" : "skill.create",
    resourceType: "skill",
    resourceId: id,
    ip: context.ip,
    userAgent: context.userAgent,
  });
  return next;
}

export async function deleteSkill(db, id, user, context = {}) {
  await db.query("DELETE FROM skills WHERE id = $1", [id]);
  await recordAudit(db, {
    user,
    action: "skill.delete",
    resourceType: "skill",
    resourceId: id,
    ip: context.ip,
    userAgent: context.userAgent,
  });
}

export async function reorderTable(db, tableName, orderedIds, orderColumn = "display_order", idColumn = "id") {
  const allowedTables = new Set([
    "experiences",
    "educations",
    "skills",
    "projects",
    "finder_folders",
    "finder_documents",
    "wallpapers",
    "dock_applications",
    "music_tracks",
    "music_playlists",
    "safari_links",
    "social_links",
  ]);
  if (!allowedTables.has(tableName)) {
    throw Object.assign(new Error("Invalid reorder target."), { statusCode: 400 });
  }
  await runInTransaction(db, async (client) => {
    for (let i = 0; i < orderedIds.length; i += 1) {
      await client.query(
        `UPDATE ${tableName} SET ${orderColumn} = $1, updated_at = NOW() WHERE ${idColumn} = $2`,
        [i, orderedIds[i]]
      );
    }
  });
}

// ---------------------------------------------------------------------------
// Projects CMS (Single source of truth for Finder, Safari, Listing)
// ---------------------------------------------------------------------------
export async function upsertProject(db, body, user, context = {}) {
  const name = sanitizePlainText(body.name, 140);
  if (!name) {
    throw Object.assign(new Error("Project name is required."), { statusCode: 400 });
  }
  const id = body.id ? sanitizeSlug(body.id) : sanitizeSlug(body.slug || name, `proj-${crypto.randomUUID().slice(0, 6)}`);
  const slug = sanitizeSlug(body.slug || name, id);
  const prev = await queryOne(db, "SELECT * FROM projects WHERE id = $1", [id]);

  const slugCollision = await queryOne(db, "SELECT id FROM projects WHERE slug = $1 AND id <> $2", [slug, id]);
  if (slugCollision) {
    throw Object.assign(new Error(`Project slug '${slug}' is already in use.`), { statusCode: 409 });
  }

  const orderRow = await queryOne(db, "SELECT COALESCE(MAX(display_order), -1)::int AS mx FROM projects");
  const displayOrder = Number.isFinite(Number(body.displayOrder))
    ? Number(body.displayOrder)
    : prev?.display_order ?? (orderRow?.mx ?? -1) + 1;

  await db.query(
    `INSERT INTO projects (
      id, slug, name, short_description, detailed_description, category, project_status,
      logo_url, thumbnail_url, cover_image_url, gallery_json, technologies_json, frameworks_json,
      languages_json, database_info, infrastructure, architecture_summary, live_url, github_url,
      play_store_url, app_store_url, demo_url, docs_url, featured, show_in_finder, show_on_desktop,
      show_in_listing, show_in_safari, show_in_recruiter, key_features_json, challenges, contribution, technical_highlights_json,
      screenshots_json, video_url, display_order, visible, status, updated_at
    ) VALUES (
      $1,$2,$3,$4,$5,$6,$7,$8,$9,$10,$11::jsonb,$12::jsonb,$13::jsonb,$14::jsonb,$15,$16,$17,
      $18,$19,$20,$21,$22,$23,$24,$25,$26,$27,$28,$29,$30::jsonb,$31,$32,$33::jsonb,$34::jsonb,$35,$36,$37,$38,NOW()
    )
    ON CONFLICT(id) DO UPDATE SET
      slug=EXCLUDED.slug, name=EXCLUDED.name, short_description=EXCLUDED.short_description,
      detailed_description=EXCLUDED.detailed_description, category=EXCLUDED.category,
      project_status=EXCLUDED.project_status, logo_url=EXCLUDED.logo_url,
      thumbnail_url=EXCLUDED.thumbnail_url, cover_image_url=EXCLUDED.cover_image_url,
      gallery_json=EXCLUDED.gallery_json, technologies_json=EXCLUDED.technologies_json,
      frameworks_json=EXCLUDED.frameworks_json, languages_json=EXCLUDED.languages_json,
      database_info=EXCLUDED.database_info, infrastructure=EXCLUDED.infrastructure,
      architecture_summary=EXCLUDED.architecture_summary, live_url=EXCLUDED.live_url,
      github_url=EXCLUDED.github_url, play_store_url=EXCLUDED.play_store_url,
      app_store_url=EXCLUDED.app_store_url, demo_url=EXCLUDED.demo_url, docs_url=EXCLUDED.docs_url,
      featured=EXCLUDED.featured, show_in_finder=EXCLUDED.show_in_finder,
      show_on_desktop=EXCLUDED.show_on_desktop, show_in_listing=EXCLUDED.show_in_listing,
      show_in_safari=EXCLUDED.show_in_safari, show_in_recruiter=EXCLUDED.show_in_recruiter,
      key_features_json=EXCLUDED.key_features_json,
      challenges=EXCLUDED.challenges, contribution=EXCLUDED.contribution,
      technical_highlights_json=EXCLUDED.technical_highlights_json, screenshots_json=EXCLUDED.screenshots_json,
      video_url=EXCLUDED.video_url, display_order=EXCLUDED.display_order,
      visible=EXCLUDED.visible, status=EXCLUDED.status, updated_at=NOW()`,
    [
      id,
      slug,
      name,
      sanitizePlainText(body.shortDescription || body.summary || "", 500),
      sanitizeMarkdownText(body.detailedDescription || "", 20000),
      sanitizePlainText(body.category || "Full Stack", 80),
      sanitizePlainText(body.projectStatus || "Shipped", 60),
      sanitizeOptionalUrl(body.logoUrl),
      sanitizeOptionalUrl(body.thumbnailUrl),
      sanitizeOptionalUrl(body.coverImageUrl),
      JSON.stringify(strArr(body.gallery || [], 20, 500)),
      JSON.stringify(strArr(body.technologies || body.techStack || [], 30, 80)),
      JSON.stringify(strArr(body.frameworks || [], 20, 80)),
      JSON.stringify(strArr(body.languages || [], 20, 80)),
      sanitizePlainText(body.databaseInfo || "", 200),
      sanitizePlainText(body.infrastructure || "", 200),
      sanitizeMarkdownText(body.architectureSummary || "", 4000),
      sanitizeOptionalUrl(body.liveUrl),
      sanitizeOptionalUrl(body.githubUrl),
      sanitizeOptionalUrl(body.playStoreUrl),
      sanitizeOptionalUrl(body.appStoreUrl),
      sanitizeOptionalUrl(body.demoUrl),
      sanitizeOptionalUrl(body.docsUrl),
      Boolean(body.featured),
      body.showInFinder !== false,
      Boolean(body.showOnDesktop),
      body.showInListing !== false,
      body.showInSafari !== false,
      body.showInRecruiter !== false,
      JSON.stringify(strArr(body.keyFeatures || body.highlights || [], 20, 400)),
      sanitizeMarkdownText(body.challenges || "", 4000),
      sanitizeMarkdownText(body.contribution || "", 4000),
      JSON.stringify(strArr(body.technicalHighlights || [], 20, 400)),
      JSON.stringify(strArr(body.screenshots || [], 20, 500)),
      sanitizeOptionalUrl(body.videoUrl),
      displayOrder,
      body.visible !== false,
      ["draft", "published", "archived"].includes(body.status) ? body.status : "published",
    ]
  );

  // Sync or create linked Finder folder for projects with showInFinder enabled
  const workFolder = await queryOne(db, "SELECT id FROM finder_folders WHERE location_type = 'work' AND parent_id IS NULL LIMIT 1");
  if (workFolder) {
    const existingProjFolder = await queryOne(db, "SELECT id FROM finder_folders WHERE project_id = $1 LIMIT 1", [id]);
    if (body.showInFinder !== false) {
      const folderId = existingProjFolder?.id || `folder-proj-${id}`;
      await db.query(
        `INSERT INTO finder_folders (id, slug, parent_id, name, location_type, icon, display_order, visible, is_system, project_id, updated_at)
         VALUES ($1, $2, $3, $4, 'work', '/images/folder.png', $5, TRUE, FALSE, $6, NOW())
         ON CONFLICT(id) DO UPDATE SET name = EXCLUDED.name, visible = TRUE, display_order = EXCLUDED.display_order, updated_at = NOW()`,
        [folderId, sanitizeSlug(`project-${slug}`), workFolder.id, name, displayOrder, id]
      );
      if (!existingProjFolder) {
        const overviewText = [
          sanitizePlainText(body.shortDescription || "", 500),
          sanitizeMarkdownText(body.detailedDescription || "", 15000),
        ]
          .filter(Boolean)
          .join("\n\n");
        await db.query(
          `INSERT INTO finder_documents (
            id, slug, folder_id, name, file_type, subtitle, draft_content, published_content,
            mime_type, display_order, visible, status
          ) VALUES ($1, $2, $3, $4, 'txt', $5, $6, $6, 'text/plain', 0, TRUE, 'published')
          ON CONFLICT DO NOTHING`,
          [
            `doc-proj-${id}-overview`,
            sanitizeSlug(`${slug}-overview-txt`),
            folderId,
            `${name} Overview.txt`,
            `${name} — ${sanitizePlainText(body.category || "Project", 60)}`,
            overviewText || `${name} overview.`,
          ]
        );
      }
    } else if (existingProjFolder) {
      await db.query("UPDATE finder_folders SET visible = FALSE, updated_at = NOW() WHERE id = $1", [
        existingProjFolder.id,
      ]);
    }
  }

  const next = await queryOne(db, "SELECT * FROM projects WHERE id = $1", [id]);
  await recordVersion(db, {
    entityType: "project",
    entityId: id,
    operation: prev ? "update" : "create",
    summary: `${prev ? "Updated" : "Created"} project "${name}"`,
    previous: prev,
    next,
    user,
  });
  await recordAudit(db, {
    user,
    action: prev ? "project.update" : "project.create",
    resourceType: "project",
    resourceId: id,
    ip: context.ip,
    userAgent: context.userAgent,
  });

  return next;
}

export async function deleteProject(db, id, user, context = {}) {
  const prev = await queryOne(db, "SELECT * FROM projects WHERE id = $1", [id]);
  if (!prev) throw Object.assign(new Error("Project not found."), { statusCode: 404 });
  await db.query("DELETE FROM projects WHERE id = $1", [id]);
  await recordVersion(db, {
    entityType: "project",
    entityId: id,
    operation: "delete",
    summary: `Deleted project "${prev.name}"`,
    previous: prev,
    next: null,
    user,
  });
  await recordAudit(db, {
    user,
    action: "project.delete",
    resourceType: "project",
    resourceId: id,
    ip: context.ip,
    userAgent: context.userAgent,
  });
}

// ---------------------------------------------------------------------------
// Resume Management (PDF validation, versions, single active guarantee)
// ---------------------------------------------------------------------------
export async function uploadResumeVersion(db, config, { file, displayName, versionLabel, notes, activateNow }, user, context = {}) {
  const saved = saveUploadedFile({
    uploadDir: config.uploadDir,
    category: "resumes",
    originalFilename: file.filename,
    buffer: file.buffer,
    allowedKind: "pdf",
    maxBytes: config.limits.resumeBytes,
  });

  const resumeId = `resume-${crypto.randomUUID().slice(0, 10)}`;
  const cleanDisplayName = sanitizePlainText(displayName || file.filename || "Sourav_Dubey_Resume.pdf", 140);
  const cleanVersion = sanitizePlainText(versionLabel || `v${new Date().toISOString().slice(0, 10)}`, 40);
  const cleanNotes = sanitizePlainText(notes || "", 500);
  const shouldActivate = Boolean(activateNow);

  const created = await runInTransaction(db, async (client) => {
    if (shouldActivate) {
      await client.query(
        "UPDATE resumes SET is_active = FALSE, state = CASE WHEN state = 'published' THEN 'archived' ELSE state END, updated_at = NOW() WHERE is_active = TRUE"
      );
    }

    await client.query(
      `INSERT INTO resumes (
        id, original_filename, display_name, version_label, mime_type, file_size,
        storage_key, public_url, sha256, notes, is_active, state, uploaded_by
      ) VALUES ($1,$2,$3,$4,$5,$6,$7,'/api/public/resume/file',$8,$9,$10,$11,$12)`,
      [
        resumeId,
        saved.filename,
        cleanDisplayName,
        cleanVersion,
        saved.mimeType,
        saved.fileSize,
        saved.storageKey,
        saved.sha256,
        cleanNotes,
        shouldActivate,
        shouldActivate ? "published" : "draft",
        user?.username || "admin",
      ]
    );

    await client.query(
      `INSERT INTO media_assets (id, filename, display_label, mime_type, file_size, storage_key, public_url, alt_text, category, sha256)
       VALUES ($1,$2,$3,$4,$5,$6,$7,'Resume PDF','resume',$8)`,
      [
        saved.id,
        saved.filename,
        cleanDisplayName,
        saved.mimeType,
        saved.fileSize,
        saved.storageKey,
        saved.publicUrl,
        saved.sha256,
      ]
    );

    return queryOne(client, "SELECT * FROM resumes WHERE id = $1", [resumeId]);
  });

  await recordVersion(db, {
    entityType: "resume",
    entityId: resumeId,
    operation: "upload",
    summary: `Uploaded resume ${cleanDisplayName} (${cleanVersion})`,
    previous: null,
    next: created,
    user,
  });
  await recordAudit(db, {
    user,
    action: "resume.upload",
    resourceType: "resume",
    resourceId: resumeId,
    ip: context.ip,
    userAgent: context.userAgent,
    details: { displayName: cleanDisplayName, versionLabel: cleanVersion, activated: shouldActivate },
  });

  return created;
}

export async function setActiveResume(db, resumeId, user, context = {}) {
  const target = await queryOne(db, "SELECT * FROM resumes WHERE id = $1", [resumeId]);
  if (!target) throw Object.assign(new Error("Resume version not found."), { statusCode: 404 });

  const prevActive = await queryOne(db, "SELECT * FROM resumes WHERE is_active = TRUE LIMIT 1");
  await runInTransaction(db, async (client) => {
    await client.query(
      "UPDATE resumes SET is_active = FALSE, state = CASE WHEN state = 'published' THEN 'archived' ELSE state END, updated_at = NOW() WHERE is_active = TRUE"
    );
    await client.query(
      "UPDATE resumes SET is_active = TRUE, state = 'published', updated_at = NOW() WHERE id = $1",
      [resumeId]
    );
  });

  invalidatePublishedCache(db);
  await recordVersion(db, {
    entityType: "resume",
    entityId: resumeId,
    operation: "activate",
    summary: `Activated resume ${target.display_name} (${target.version_label})`,
    previous: prevActive,
    next: target,
    user,
  });
  await recordAudit(db, {
    user,
    action: "resume.activate",
    resourceType: "resume",
    resourceId: resumeId,
    ip: context.ip,
    userAgent: context.userAgent,
  });

  return queryOne(db, "SELECT * FROM resumes WHERE id = $1", [resumeId]);
}

export async function archiveResume(db, resumeId, user, context = {}) {
  const target = await queryOne(db, "SELECT * FROM resumes WHERE id = $1", [resumeId]);
  if (!target) throw Object.assign(new Error("Resume version not found."), { statusCode: 404 });
  if (target.is_active) {
    throw Object.assign(new Error("Cannot archive the active resume. Activate another version first."), {
      statusCode: 400,
    });
  }
  await db.query("UPDATE resumes SET state = 'archived', updated_at = NOW() WHERE id = $1", [resumeId]);
  await recordAudit(db, {
    user,
    action: "resume.archive",
    resourceType: "resume",
    resourceId: resumeId,
    ip: context.ip,
    userAgent: context.userAgent,
  });
}

export async function deleteResumeVersion(db, config, resumeId, user, context = {}) {
  const target = await queryOne(db, "SELECT * FROM resumes WHERE id = $1", [resumeId]);
  if (!target) throw Object.assign(new Error("Resume version not found."), { statusCode: 404 });
  if (target.is_active) {
    throw Object.assign(new Error("Safety guard: cannot delete the currently active resume."), {
      statusCode: 400,
    });
  }
  await db.query("DELETE FROM resumes WHERE id = $1", [resumeId]);
  await db.query("DELETE FROM media_assets WHERE storage_key = $1", [target.storage_key]);
  deleteStoredFileIfExists(config.uploadDir, target.storage_key);

  await recordAudit(db, {
    user,
    action: "resume.delete",
    resourceType: "resume",
    resourceId: resumeId,
    ip: context.ip,
    userAgent: context.userAgent,
    details: { displayName: target.display_name, versionLabel: target.version_label },
  });
}

// ---------------------------------------------------------------------------
// Finder Folders & Documents (Permissions, Uploads, Move, Rename, Delete)
// ---------------------------------------------------------------------------
function normalizeFinderItemName(rawName, maxLen = 140) {
  const cleaned = sanitizePlainText(rawName, maxLen).replace(/[/\\]+/g, "-");
  if (!cleaned || cleaned === "." || cleaned === ".." || cleaned.includes("..")) {
    return "";
  }
  return cleaned;
}

function buildLockedFileEndpoint(docId) {
  return `/api/public/finder/locked/file/${encodeURIComponent(docId)}`;
}

async function resolveUniqueFinderFilename(dbOrClient, folderId, baseName, excludeDocId = null) {
  const existingRows = await queryAll(
    dbOrClient,
    "SELECT id, name FROM finder_documents WHERE folder_id = $1",
    [folderId]
  );
  const usedNames = new Set(
    existingRows
      .filter((r) => !excludeDocId || r.id !== excludeDocId)
      .map((r) => r.name.toLowerCase())
  );
  if (!usedNames.has(baseName.toLowerCase())) return baseName;
  const ext = path.extname(baseName);
  const stem = ext ? baseName.slice(0, -ext.length) : baseName;
  let counter = 2;
  let candidate = `${stem} (${counter})${ext}`;
  while (usedNames.has(candidate.toLowerCase())) {
    counter += 1;
    candidate = `${stem} (${counter})${ext}`;
  }
  return candidate;
}

async function resolveUniqueFinderFolderName(dbOrClient, parentId, baseName, excludeFolderId = null) {
  const existingRows = parentId
    ? await queryAll(dbOrClient, "SELECT id, name FROM finder_folders WHERE parent_id = $1", [parentId])
    : await queryAll(dbOrClient, "SELECT id, name FROM finder_folders WHERE parent_id IS NULL");
  const usedNames = new Set(
    existingRows
      .filter((r) => !excludeFolderId || r.id !== excludeFolderId)
      .map((r) => r.name.toLowerCase())
  );
  if (!usedNames.has(baseName.toLowerCase())) return baseName;
  let counter = 2;
  let candidate = `${baseName} (${counter})`;
  while (usedNames.has(candidate.toLowerCase())) {
    counter += 1;
    candidate = `${baseName} (${counter})`;
  }
  return candidate;
}

export async function getAdminFinderPermissions(db, sessionId) {
  const [folders, unlocks] = await Promise.all([
    queryAll(db, "SELECT id, parent_id, name, location_type, is_locked, allow_admin_edit, is_system FROM finder_folders"),
    sessionId
      ? queryAll(db, "SELECT folder_id, unlocked_by, unlocked_at FROM admin_folder_unlocks WHERE session_id = $1", [
          sessionId,
        ])
      : [],
  ]);

  const byId = new Map(folders.map((f) => [f.id, f]));
  const explicitSet = new Set(unlocks.map((u) => u.folder_id));
  const effectiveSet = new Set();

  function isEffectivelyUnlocked(folderId) {
    if (!folderId) return false;
    let cur = byId.get(folderId);
    if (!cur || cur.allow_admin_edit === false) return false;
    if (explicitSet.has(cur.id)) return true;
    // An explicitly locked folder never inherits unlocked state from its parent
    if (cur.is_locked) return false;
    const seen = new Set([cur.id]);
    while (cur && cur.parent_id) {
      if (seen.has(cur.parent_id)) break;
      seen.add(cur.parent_id);
      const parent = byId.get(cur.parent_id);
      if (!parent || parent.allow_admin_edit === false) return false;
      if (explicitSet.has(parent.id)) return true;
      if (parent.is_locked) return false;
      cur = parent;
    }
    return false;
  }

  for (const f of folders) {
    if (isEffectivelyUnlocked(f.id)) {
      effectiveSet.add(f.id);
    }
  }

  return {
    explicitUnlockedIds: Array.from(explicitSet),
    effectiveUnlockedIds: Array.from(effectiveSet),
  };
}

export async function isFolderUnlockedForAdminSession(db, sessionId, folderId) {
  if (!sessionId || !folderId) return false;
  const perms = await getAdminFinderPermissions(db, sessionId);
  return perms.effectiveUnlockedIds.includes(folderId);
}

export async function assertAdminFolderUnlocked(db, sessionId, folderId, actionLabel = "modify") {
  const folder = await queryOne(db, "SELECT id, name, allow_admin_edit FROM finder_folders WHERE id = $1", [
    folderId,
  ]);
  if (!folder) {
    throw Object.assign(new Error("Target Finder folder not found."), { statusCode: 404 });
  }
  if (folder.allow_admin_edit === false) {
    throw Object.assign(new Error(`Folder "${folder.name}" is system-protected and cannot be modified.`), {
      statusCode: 403,
      code: "FOLDER_PROTECTED",
    });
  }
  const unlocked = await isFolderUnlockedForAdminSession(db, sessionId, folderId);
  if (!unlocked) {
    throw Object.assign(
      new Error(`Folder "${folder.name}" is locked. Unlock it as Admin before attempting to ${actionLabel}.`),
      { statusCode: 403, code: "FOLDER_LOCKED" }
    );
  }
  return folder;
}

export async function unlockFolderForAdminSession(
  db,
  sessionId,
  folderId,
  { password } = {},
  user,
  context = {}
) {
  if (!sessionId) {
    throw Object.assign(new Error("Active admin session required to unlock folders."), { statusCode: 401 });
  }
  const folder = await queryOne(db, "SELECT * FROM finder_folders WHERE id = $1", [folderId]);
  if (!folder) throw Object.assign(new Error("Finder folder not found."), { statusCode: 404 });
  if (folder.allow_admin_edit === false) {
    throw Object.assign(new Error("This system folder cannot be unlocked for editing."), { statusCode: 403 });
  }

  let lockedFolderResult = null;
  if (folder.is_locked) {
    if (!password) {
      throw Object.assign(new Error("Folder password is required to unlock this protected folder."), {
        statusCode: 401,
        code: "PASSWORD_REQUIRED",
      });
    }
    const unlocked = await unlockLockedFolder(db, password);
    if (!unlocked.ok) {
      throw Object.assign(new Error("Incorrect folder password."), { statusCode: 401, code: "INVALID_PASSWORD" });
    }
    lockedFolderResult = unlocked;
  }

  await db.query(
    `INSERT INTO admin_folder_unlocks (session_id, folder_id, unlocked_by, unlocked_at)
     VALUES ($1, $2, $3, NOW())
     ON CONFLICT (session_id, folder_id) DO UPDATE SET unlocked_by = EXCLUDED.unlocked_by, unlocked_at = NOW()`,
    [sessionId, folderId, user?.username || user?.id || "admin"]
  );

  await recordAudit(db, {
    user,
    action: "finder.admin_folder_unlock",
    resourceType: "finder_folder",
    resourceId: folderId,
    ip: context.ip,
    userAgent: context.userAgent,
    details: { folderId, folderName: folder.name, isLockedFolder: Boolean(folder.is_locked) },
  });

  const permissions = await getAdminFinderPermissions(db, sessionId);
  return {
    folder,
    permissions,
    lockedFolder: lockedFolderResult,
  };
}

export async function lockFolderForAdminSession(db, sessionId, folderId, user, context = {}) {
  if (!sessionId) {
    throw Object.assign(new Error("Active admin session required."), { statusCode: 401 });
  }
  const folder = await queryOne(db, "SELECT id, name FROM finder_folders WHERE id = $1", [folderId]);
  if (!folder) throw Object.assign(new Error("Finder folder not found."), { statusCode: 404 });

  await db.query("DELETE FROM admin_folder_unlocks WHERE session_id = $1 AND folder_id = $2", [
    sessionId,
    folderId,
  ]);
  await recordAudit(db, {
    user,
    action: "finder.admin_folder_lock",
    resourceType: "finder_folder",
    resourceId: folderId,
    ip: context.ip,
    userAgent: context.userAgent,
    details: { folderId, folderName: folder.name },
  });
  const permissions = await getAdminFinderPermissions(db, sessionId);
  return { folderId, permissions };
}

export async function createFinderFolder(db, body, user, context = {}) {
  const name = normalizeFinderItemName(body.name, 80);
  if (!name) throw Object.assign(new Error("Folder name is required."), { statusCode: 400 });

  const parentId = body.parentId || null;
  if (parentId) {
    const parent = await queryOne(db, "SELECT id, is_locked, allow_admin_edit FROM finder_folders WHERE id = $1", [
      parentId,
    ]);
    if (!parent) throw Object.assign(new Error("Parent folder not found."), { statusCode: 404 });
    if (body.requireUnlock && context.sessionId) {
      await assertAdminFolderUnlocked(db, context.sessionId, parentId, "create subfolders");
    }
  } else if (body.requireUnlock) {
    throw Object.assign(new Error("Target parent folder is required when creating folders in Finder."), {
      statusCode: 400,
    });
  }

  const finalName = await resolveUniqueFinderFolderName(db, parentId, name);
  const id = `folder-${crypto.randomUUID().slice(0, 8)}`;
  const slug = sanitizeSlug(`${finalName}-${id.slice(-4)}`);
  const orderRow = await queryOne(db, "SELECT COALESCE(MAX(display_order), -1)::int AS mx FROM finder_folders");
  const actor = user?.username || user?.id || "admin";

  await db.query(
    `INSERT INTO finder_folders (id, slug, parent_id, name, location_type, icon, display_order, visible, is_system, created_by, updated_by)
     VALUES ($1,$2,$3,$4,$5,$6,$7,$8,FALSE,$9,$10)`,
    [
      id,
      slug,
      parentId,
      finalName,
      sanitizeSlug(body.locationType || slug, "custom"),
      sanitizeOptionalUrl(body.icon) || "/images/folder.png",
      (orderRow?.mx ?? -1) + 1,
      body.visible !== false,
      actor,
      actor,
    ]
  );
  await recordAudit(db, {
    user,
    action: "finder.folder_create",
    resourceType: "finder_folder",
    resourceId: id,
    ip: context.ip,
    userAgent: context.userAgent,
    details: { folderId: id, parentId, name: finalName },
  });
  invalidatePublishedCache(db);
  return queryOne(db, "SELECT * FROM finder_folders WHERE id = $1", [id]);
}

export async function updateFinderFolder(db, id, body, user, context = {}) {
  const prev = await queryOne(db, "SELECT * FROM finder_folders WHERE id = $1", [id]);
  if (!prev) throw Object.assign(new Error("Folder not found."), { statusCode: 404 });
  const name = sanitizePlainText(body.name ?? prev.name, 80);
  await db.query(
    `UPDATE finder_folders SET name = $1, visible = $2, display_order = $3, updated_at = NOW() WHERE id = $4`,
    [
      name,
      typeof body.visible === "boolean" ? body.visible : prev.visible,
      Number.isFinite(Number(body.displayOrder)) ? Number(body.displayOrder) : prev.display_order,
      id,
    ]
  );
  await recordAudit(db, {
    user,
    action: "finder.folder_update",
    resourceType: "finder_folder",
    resourceId: id,
    ip: context.ip,
    userAgent: context.userAgent,
  });
  return queryOne(db, "SELECT * FROM finder_folders WHERE id = $1", [id]);
}

export async function upsertFinderDocument(db, body, user, context = {}) {
  const name = sanitizePlainText(body.name, 140);
  if (!name) throw Object.assign(new Error("Document filename is required."), { statusCode: 400 });
  if (!body.folderId) throw Object.assign(new Error("Target folderId is required."), { statusCode: 400 });

  const folder = await queryOne(db, "SELECT id FROM finder_folders WHERE id = $1", [body.folderId]);
  if (!folder) throw Object.assign(new Error("Target Finder folder not found."), { statusCode: 404 });

  const id = body.id ? sanitizeSlug(body.id) : `doc-${crypto.randomUUID().slice(0, 8)}`;
  const prev = await queryOne(db, "SELECT * FROM finder_documents WHERE id = $1", [id]);
  const slug = prev?.slug || sanitizeSlug(`${name}-${id.slice(-4)}`);
  const fileType = ["txt", "md", "pdf", "json", "img", "audio", "video", "url"].includes(body.fileType)
    ? body.fileType
    : prev?.file_type || "txt";

  const draftContent =
    body.draftContent !== undefined
      ? sanitizeMarkdownText(body.draftContent, 200000)
      : body.content !== undefined
      ? sanitizeMarkdownText(body.content, 200000)
      : prev?.draft_content || "";

  if (fileType === "json" && draftContent.trim()) {
    try {
      JSON.parse(draftContent);
    } catch {
      throw Object.assign(new Error("JSON document content is not valid JSON."), { statusCode: 400 });
    }
  }

  const publishNow = Boolean(body.publishNow);
  const nextStatus = publishNow
    ? "published"
    : ["draft", "published", "archived"].includes(body.status)
    ? body.status
    : prev
    ? prev.status === "published" && draftContent !== prev.published_content
      ? "draft"
      : prev.status
    : "draft";

  const publishedContent = publishNow
    ? draftContent
    : prev?.published_content ?? "";

  const orderRow = await queryOne(
    db,
    "SELECT COALESCE(MAX(display_order), -1)::int AS mx FROM finder_documents WHERE folder_id = $1",
    [body.folderId]
  );
  const displayOrder = Number.isFinite(Number(body.displayOrder))
    ? Number(body.displayOrder)
    : prev?.display_order ?? (orderRow?.mx ?? -1) + 1;

  await db.query(
    `INSERT INTO finder_documents (
      id, slug, folder_id, name, file_type, subtitle, draft_content, published_content,
      mime_type, storage_key, url_href, internal_url, image_url, metadata_json,
      display_order, visible, status, updated_at
    ) VALUES ($1,$2,$3,$4,$5,$6,$7,$8,$9,$10,$11,$12,$13,$14::jsonb,$15,$16,$17,NOW())
    ON CONFLICT(id) DO UPDATE SET
      folder_id=EXCLUDED.folder_id, name=EXCLUDED.name, file_type=EXCLUDED.file_type,
      subtitle=EXCLUDED.subtitle, draft_content=EXCLUDED.draft_content,
      published_content=EXCLUDED.published_content, url_href=EXCLUDED.url_href,
      internal_url=EXCLUDED.internal_url, image_url=EXCLUDED.image_url,
      display_order=EXCLUDED.display_order, visible=EXCLUDED.visible, status=EXCLUDED.status, updated_at=NOW()`,
    [
      id,
      slug,
      body.folderId,
      name,
      fileType,
      sanitizePlainText(body.subtitle ?? prev?.subtitle ?? "", 240),
      draftContent,
      publishedContent,
      fileType === "md"
        ? "text/markdown"
        : fileType === "json"
        ? "application/json"
        : fileType === "pdf"
        ? prev?.mime_type || "application/pdf"
        : fileType === "img"
        ? prev?.mime_type || "image/png"
        : "text/plain",
      prev?.storage_key || null,
      sanitizeOptionalUrl(body.urlHref ?? prev?.url_href),
      sanitizeOptionalUrl(body.internalUrl ?? prev?.internal_url),
      sanitizeOptionalUrl(body.imageUrl ?? prev?.image_url),
      JSON.stringify(prev?.metadata_json || {}),
      displayOrder,
      body.visible !== false,
      nextStatus,
    ]
  );

  const next = await queryOne(db, "SELECT * FROM finder_documents WHERE id = $1", [id]);
  await recordVersion(db, {
    entityType: "finder_document",
    entityId: id,
    operation: publishNow ? "publish" : prev ? "update" : "create",
    summary: `${publishNow ? "Published" : prev ? "Saved draft" : "Created"} Finder file "${name}"`,
    previous: prev,
    next,
    user,
  });
  await recordAudit(db, {
    user,
    action: publishNow ? "finder.doc_publish" : prev ? "finder.doc_update" : "finder.doc_create",
    resourceType: "finder_document",
    resourceId: id,
    ip: context.ip,
    userAgent: context.userAgent,
  });

  if (publishNow) {
    invalidatePublishedCache(db);
  }
  return next;
}

export async function duplicateFinderDocument(db, docId, user, context = {}) {
  const src = await queryOne(db, "SELECT * FROM finder_documents WHERE id = $1", [docId]);
  if (!src) throw Object.assign(new Error("Finder document not found."), { statusCode: 404 });
  const ext = path.extname(src.name);
  const stem = path.basename(src.name, ext);
  const copyName = `${stem} (Copy)${ext}`;
  return upsertFinderDocument(
    db,
    {
      folderId: src.folder_id,
      name: copyName,
      fileType: src.file_type,
      subtitle: src.subtitle,
      draftContent: src.draft_content,
      urlHref: src.url_href,
      internalUrl: src.internal_url,
      imageUrl: src.image_url,
      visible: src.visible,
      status: "draft",
      publishNow: false,
    },
    user,
    context
  );
}

export async function deleteFinderDocument(db, docId, user, context = {}, config = null) {
  const prev = await queryOne(db, "SELECT * FROM finder_documents WHERE id = $1", [docId]);
  if (!prev) throw Object.assign(new Error("Finder document not found."), { statusCode: 404 });
  if (context.requireUnlock && context.sessionId) {
    await assertAdminFolderUnlocked(db, context.sessionId, prev.folder_id, "delete files in this folder");
  }

  await db.query("DELETE FROM finder_documents WHERE id = $1", [docId]);

  if (prev.media_asset_id) {
    const otherDocs = await queryOne(
      db,
      "SELECT COUNT(*)::int AS cnt FROM finder_documents WHERE media_asset_id = $1 OR storage_key = $2",
      [prev.media_asset_id, prev.storage_key || ""]
    );
    if ((otherDocs?.cnt || 0) === 0) {
      await db.query("DELETE FROM media_assets WHERE id = $1", [prev.media_asset_id]);
    }
  }

  if (config?.uploadDir && prev.storage_key) {
    const stillUsed = await queryOne(
      db,
      "SELECT COUNT(*)::int AS cnt FROM finder_documents WHERE storage_key = $1",
      [prev.storage_key]
    );
    if ((stillUsed?.cnt || 0) === 0) {
      deleteStoredFileIfExists(config.uploadDir, prev.storage_key);
    }
  }
  await recordVersion(db, {
    entityType: "finder_document",
    entityId: docId,
    operation: "delete",
    summary: `Deleted Finder file "${prev.name}"`,
    previous: prev,
    next: null,
    user,
  });
  await recordAudit(db, {
    user,
    action: "finder.doc_delete",
    resourceType: "finder_document",
    resourceId: docId,
    ip: context.ip,
    userAgent: context.userAgent,
    details: { folderId: prev.folder_id, sourceFolderId: prev.folder_id, destinationFolderId: null, filename: prev.name },
  });
  invalidatePublishedCache(db);
}

function classifyUploadSpec(filename, buffer, config) {
  const ext = path.extname(filename || "").toLowerCase();
  const isPdf = ext === ".pdf";
  const isDocText = [".txt", ".md", ".json"].includes(ext);
  const isImage = [".jpg", ".jpeg", ".png", ".webp", ".gif", ".avif", ".svg"].includes(ext);
  const isVideoExt = [".mp4", ".mov"].includes(ext);
  const isAudioExt = [".mp3", ".m4a", ".aac", ".ogg", ".wav", ".flac"].includes(ext);
  const isWebm = ext === ".webm";

  let detectedWebmKind = "audio";
  if (isWebm && Buffer.isBuffer(buffer)) {
    const sig = detectBinaryFileType(buffer, ".webm");
    if (sig.valid && sig.kind === "video") detectedWebmKind = "video";
  }

  if (!isPdf && !isDocText && !isImage && !isVideoExt && !isAudioExt && !isWebm) {
    throw Object.assign(
      new Error(
        `Unsupported Finder file type '${ext || "unknown"}'. Allowed: PDF, PNG, JPG, WebP, GIF, AVIF, SVG, MP4, MOV, WebM, MP3, M4A, WAV, OGG, FLAC, TXT, MD, JSON.`
      ),
      { statusCode: 400 }
    );
  }

  const allowedKind = isPdf
    ? "pdf"
    : isDocText
    ? "doc"
    : isImage
    ? "image"
    : isVideoExt || (isWebm && detectedWebmKind === "video")
    ? "video"
    : "audio";

  const maxBytes = isPdf
    ? config.limits.finderPdfBytes || config.limits.resumeBytes
    : isDocText
    ? config.limits.documentBytes
    : allowedKind === "image"
    ? config.limits.imageBytes
    : allowedKind === "video"
    ? config.limits.videoBytes || 100 * 1024 * 1024
    : config.limits.audioBytes;

  const fileType = isPdf
    ? "pdf"
    : allowedKind === "image"
    ? "img"
    : allowedKind === "video"
    ? "video"
    : allowedKind === "audio"
    ? "audio"
    : ext.slice(1);

  return { ext, allowedKind, maxBytes, fileType, isPdf, isDocText, isImage };
}

export async function uploadFinderDocument(
  db,
  config,
  {
    file,
    folderId,
    name,
    subtitle,
    visible = true,
    publishNow = true,
    conflictMode = "ask", // 'ask' | 'replace' | 'keepBoth'
    requireUnlock = false,
  },
  user,
  context = {}
) {
  if (!folderId) throw Object.assign(new Error("Target folderId is required."), { statusCode: 400 });
  const folder = await queryOne(db, "SELECT * FROM finder_folders WHERE id = $1", [folderId]);
  if (!folder) throw Object.assign(new Error("Target Finder folder not found."), { statusCode: 404 });
  if (folder.allow_admin_edit === false) {
    throw Object.assign(new Error(`Folder "${folder.name}" cannot accept uploads.`), { statusCode: 403 });
  }
  if (requireUnlock) {
    await assertAdminFolderUnlocked(db, context.sessionId, folderId, "upload files into this folder");
  }

  const requestedBase = normalizeFinderItemName(name || path.basename(file.filename || "file"), 140);
  if (!requestedBase) {
    throw Object.assign(new Error("Invalid filename."), { statusCode: 400 });
  }

  const existingDuplicate = await queryOne(
    db,
    "SELECT * FROM finder_documents WHERE folder_id = $1 AND LOWER(name) = LOWER($2) LIMIT 1",
    [folderId, requestedBase]
  );

  if (existingDuplicate && conflictMode === "ask") {
    throw Object.assign(
      new Error(`A file named "${existingDuplicate.name}" already exists in "${folder.name}".`),
      {
        statusCode: 409,
        code: "DUPLICATE_FILENAME",
        existingId: existingDuplicate.id,
        existingName: existingDuplicate.name,
      }
    );
  }

  const spec = classifyUploadSpec(file.filename || requestedBase, file.buffer, config);
  const saved = saveUploadedFile({
    uploadDir: config.uploadDir,
    category: folder.is_locked ? "locked" : "finder",
    originalFilename: file.filename || requestedBase,
    buffer: file.buffer,
    allowedKind: spec.allowedKind,
    maxBytes: spec.maxBytes,
  });

  const replacingDoc = existingDuplicate && conflictMode === "replace" ? existingDuplicate : null;
  const docId = replacingDoc ? replacingDoc.id : `doc-${crypto.randomUUID().slice(0, 8)}`;
  const finalName = replacingDoc
    ? replacingDoc.name
    : conflictMode === "keepBoth" && existingDuplicate
    ? await resolveUniqueFinderFilename(db, folderId, requestedBase)
    : requestedBase;

  const slug = replacingDoc?.slug || sanitizeSlug(`${finalName}-${docId.slice(-4)}`);
  const textContent = spec.isDocText ? sanitizeMarkdownText(file.buffer.toString("utf8"), 200000) : "";

  const lockedFileEndpoint = buildLockedFileEndpoint(docId);
  const urlHref = folder.is_locked
    ? spec.fileType !== "img"
      ? lockedFileEndpoint
      : null
    : spec.fileType === "img"
    ? null
    : saved.publicUrl;
  const imageUrl = spec.isImage ? (folder.is_locked ? lockedFileEndpoint : saved.publicUrl) : null;
  const mediaPublicUrl = folder.is_locked ? lockedFileEndpoint : saved.publicUrl;
  const actor = user?.username || user?.id || "admin";

  const status = publishNow ? "published" : "draft";
  const publishedContent = publishNow ? textContent : "";

  let created;
  try {
    created = await runInTransaction(db, async (client) => {
      await client.query(
        `INSERT INTO media_assets (id, filename, display_label, mime_type, file_size, width, height, storage_key, public_url, alt_text, category, sha256)
         VALUES ($1,$2,$3,$4,$5,$6,$7,$8,$9,$10,$11,$12)`,
        [
          saved.id,
          finalName,
          sanitizePlainText(finalName, 140),
          saved.mimeType,
          saved.fileSize,
          saved.width,
          saved.height,
          saved.storageKey,
          mediaPublicUrl,
          sanitizePlainText(subtitle || finalName, 240),
          folder.is_locked ? "locked" : "finder",
          saved.sha256,
        ]
      );

      if (replacingDoc) {
        await client.query(
          `UPDATE finder_documents
           SET name = $1, file_type = $2, subtitle = $3, draft_content = $4, published_content = $5,
               mime_type = $6, storage_key = $7, storage_provider = 'local', media_asset_id = $8,
               url_href = $9, image_url = $10, source_type = 'admin', updated_by = $11,
               metadata_json = $12::jsonb, visible = $13, status = $14, updated_at = NOW()
           WHERE id = $15`,
          [
            finalName,
            spec.fileType,
            sanitizePlainText(subtitle || replacingDoc.subtitle || (folder.is_locked ? "Protected Document" : ""), 240),
            textContent,
            publishedContent,
            saved.mimeType,
            saved.storageKey,
            saved.id,
            urlHref,
            imageUrl,
            actor,
            JSON.stringify({
              fileSize: saved.fileSize,
              sha256: saved.sha256,
              width: saved.width,
              height: saved.height,
              isLockedAsset: Boolean(folder.is_locked),
            }),
            visible !== false,
            status,
            docId,
          ]
        );
      } else {
        const orderRow = await queryOne(
          client,
          "SELECT COALESCE(MAX(display_order), -1)::int AS mx FROM finder_documents WHERE folder_id = $1",
          [folderId]
        );
        const displayOrder = (orderRow?.mx ?? -1) + 1;
        await client.query(
          `INSERT INTO finder_documents (
            id, slug, folder_id, name, file_type, subtitle, draft_content, published_content,
            mime_type, storage_key, storage_provider, media_asset_id, url_href, internal_url, image_url,
            source_type, created_by, updated_by, metadata_json, display_order, visible, status, updated_at
          ) VALUES ($1,$2,$3,$4,$5,$6,$7,$8,$9,$10,'local',$11,$12,NULL,$13,'admin',$14,$15,$16::jsonb,$17,$18,$19,NOW())`,
          [
            docId,
            slug,
            folderId,
            finalName,
            spec.fileType,
            sanitizePlainText(subtitle || (folder.is_locked ? "Protected Document" : ""), 240),
            textContent,
            publishedContent,
            saved.mimeType,
            saved.storageKey,
            saved.id,
            urlHref,
            imageUrl,
            actor,
            actor,
            JSON.stringify({
              fileSize: saved.fileSize,
              sha256: saved.sha256,
              width: saved.width,
              height: saved.height,
              isLockedAsset: Boolean(folder.is_locked),
            }),
            displayOrder,
            visible !== false,
            status,
          ]
        );
      }

      if (replacingDoc?.media_asset_id) {
        await client.query("DELETE FROM media_assets WHERE id = $1", [replacingDoc.media_asset_id]);
      }

      return queryOne(client, "SELECT * FROM finder_documents WHERE id = $1", [docId]);
    });
  } catch (err) {
    // Guarantee binary upload is cleaned up if DB transaction fails
    deleteStoredFileIfExists(config.uploadDir, saved.storageKey);
    throw err;
  }

  // Clean up old replaced file only after transaction commits cleanly
  if (replacingDoc?.storage_key && replacingDoc.storage_key !== saved.storageKey) {
    deleteStoredFileIfExists(config.uploadDir, replacingDoc.storage_key);
  }

  await recordVersion(db, {
    entityType: "finder_document",
    entityId: docId,
    operation: publishNow ? "publish" : "create",
    summary: `${replacingDoc ? "Replaced" : "Uploaded"} "${finalName}" in ${folder.name}`,
    previous: replacingDoc,
    next: created,
    user,
  });
  await recordAudit(db, {
    user,
    action: replacingDoc ? "finder.doc_replace" : "finder.doc_upload",
    resourceType: "finder_document",
    resourceId: docId,
    ip: context.ip,
    userAgent: context.userAgent,
    details: {
      folderId,
      sourceFolderId: null,
      destinationFolderId: folderId,
      filename: finalName,
      fileType: spec.fileType,
      fileSize: saved.fileSize,
      mediaAssetId: saved.id,
      conflictMode,
    },
  });

  if (publishNow) {
    invalidatePublishedCache(db);
  }
  return created;
}

export async function moveFinderItems(
  db,
  { itemIds = [], targetFolderId, conflictMode = "ask", requireUnlock = true },
  user,
  context = {}
) {
  if (!Array.isArray(itemIds) || itemIds.length === 0) {
    throw Object.assign(new Error("At least one item ID is required."), { statusCode: 400 });
  }
  if (!targetFolderId) {
    throw Object.assign(new Error("Destination folderId is required."), { statusCode: 400 });
  }

  const targetFolder = await queryOne(db, "SELECT * FROM finder_folders WHERE id = $1", [targetFolderId]);
  if (!targetFolder) throw Object.assign(new Error("Destination folder not found."), { statusCode: 404 });
  if (targetFolder.allow_admin_edit === false) {
    throw Object.assign(new Error(`Destination "${targetFolder.name}" cannot receive moved items.`), {
      statusCode: 403,
    });
  }
  if (requireUnlock) {
    await assertAdminFolderUnlocked(db, context.sessionId, targetFolderId, "move items into this folder");
  }

  const allFolders = await queryAll(db, "SELECT * FROM finder_folders");
  const folderMap = new Map(allFolders.map((f) => [f.id, f]));
  const isDescendant = (candidateParentId, ancestorId) => {
    let cur = folderMap.get(candidateParentId);
    const seen = new Set();
    while (cur) {
      if (cur.id === ancestorId) return true;
      if (!cur.parent_id || seen.has(cur.parent_id)) break;
      seen.add(cur.parent_id);
      cur = folderMap.get(cur.parent_id);
    }
    return false;
  };

  const movedItems = [];
  const actor = user?.username || user?.id || "admin";

  await runInTransaction(db, async (client) => {
    for (const rawId of itemIds) {
      const id = String(rawId || "");
      if (!id) continue;

      const doc = await queryOne(client, "SELECT * FROM finder_documents WHERE id = $1", [id]);
      if (doc) {
        if (doc.folder_id === targetFolderId) {
          movedItems.push({ type: "document", item: doc });
          continue;
        }
        if (requireUnlock) {
          await assertAdminFolderUnlocked(db, context.sessionId, doc.folder_id, "move items out of this folder");
        }
        const sourceFolder = folderMap.get(doc.folder_id);
        if (Boolean(sourceFolder?.is_locked) !== Boolean(targetFolder.is_locked) && doc.storage_key) {
          throw Object.assign(
            new Error(
              "Stored binary files cannot cross between Locked Folder and public portfolio folders; copy/re-upload instead."
            ),
            { statusCode: 400 }
          );
        }

        const dupDoc = await queryOne(
          client,
          "SELECT id, name FROM finder_documents WHERE folder_id = $1 AND LOWER(name) = LOWER($2) AND id <> $3 LIMIT 1",
          [targetFolderId, doc.name, doc.id]
        );
        if (dupDoc && conflictMode === "ask") {
          throw Object.assign(
            new Error(`"${dupDoc.name}" already exists in "${targetFolder.name}".`),
            { statusCode: 409, code: "DUPLICATE_FILENAME", existingId: dupDoc.id, existingName: dupDoc.name }
          );
        }
        let nextName = doc.name;
        if (dupDoc && conflictMode === "keepBoth") {
          nextName = await resolveUniqueFinderFilename(client, targetFolderId, doc.name, doc.id);
        } else if (dupDoc && conflictMode === "replace") {
          await client.query("DELETE FROM finder_documents WHERE id = $1", [dupDoc.id]);
        }

        const orderRow = await queryOne(
          client,
          "SELECT COALESCE(MAX(display_order), -1)::int AS mx FROM finder_documents WHERE folder_id = $1",
          [targetFolderId]
        );
        await client.query(
          `UPDATE finder_documents
           SET folder_id = $1, name = $2, display_order = $3, updated_by = $4, updated_at = NOW()
           WHERE id = $5`,
          [targetFolderId, nextName, (orderRow?.mx ?? -1) + 1, actor, doc.id]
        );
        const updated = await queryOne(client, "SELECT * FROM finder_documents WHERE id = $1", [doc.id]);
        movedItems.push({ type: "document", item: updated, sourceFolderId: doc.folder_id });
        continue;
      }

      const folder = await queryOne(client, "SELECT * FROM finder_folders WHERE id = $1", [id]);
      if (!folder) {
        throw Object.assign(new Error(`Item "${id}" not found.`), { statusCode: 404 });
      }
      if (folder.is_system) {
        throw Object.assign(new Error(`System folder "${folder.name}" cannot be moved.`), { statusCode: 403 });
      }
      if (folder.id === targetFolderId || isDescendant(targetFolderId, folder.id)) {
        throw Object.assign(new Error(`Cannot move "${folder.name}" into itself or its subfolder.`), {
          statusCode: 400,
        });
      }
      if (folder.parent_id && requireUnlock) {
        await assertAdminFolderUnlocked(db, context.sessionId, folder.parent_id, "move subfolders");
      }

      const dupFolder = await queryOne(
        client,
        "SELECT id, name FROM finder_folders WHERE parent_id = $1 AND LOWER(name) = LOWER($2) AND id <> $3 LIMIT 1",
        [targetFolderId, folder.name, folder.id]
      );
      if (dupFolder && conflictMode === "ask") {
        throw Object.assign(
          new Error(`Folder "${dupFolder.name}" already exists in "${targetFolder.name}".`),
          { statusCode: 409, code: "DUPLICATE_FILENAME", existingId: dupFolder.id, existingName: dupFolder.name }
        );
      }
      const nextFolderName =
        dupFolder && conflictMode === "keepBoth"
          ? await resolveUniqueFinderFolderName(client, targetFolderId, folder.name, folder.id)
          : folder.name;

      await client.query(
        `UPDATE finder_folders SET parent_id = $1, name = $2, updated_by = $3, updated_at = NOW() WHERE id = $4`,
        [targetFolderId, nextFolderName, actor, folder.id]
      );
      const updatedFolder = await queryOne(client, "SELECT * FROM finder_folders WHERE id = $1", [folder.id]);
      movedItems.push({ type: "folder", item: updatedFolder, sourceFolderId: folder.parent_id });
    }
  });

  for (const entry of movedItems) {
    await recordAudit(db, {
      user,
      action: entry.type === "folder" ? "finder.folder_move" : "finder.doc_move",
      resourceType: entry.type === "folder" ? "finder_folder" : "finder_document",
      resourceId: entry.item.id,
      ip: context.ip,
      userAgent: context.userAgent,
      details: {
        sourceFolderId: entry.sourceFolderId || null,
        destinationFolderId: targetFolderId,
        name: entry.item.name,
      },
    });
  }

  invalidatePublishedCache(db);
  return { movedItems, targetFolderId };
}

export async function renameFinderItem(
  db,
  { itemId, name, requireUnlock = true },
  user,
  context = {}
) {
  const cleanName = normalizeFinderItemName(name, 140);
  if (!cleanName) throw Object.assign(new Error("A valid name is required."), { statusCode: 400 });
  const actor = user?.username || user?.id || "admin";

  const doc = await queryOne(db, "SELECT * FROM finder_documents WHERE id = $1", [itemId]);
  if (doc) {
    if (requireUnlock) {
      await assertAdminFolderUnlocked(db, context.sessionId, doc.folder_id, "rename files in this folder");
    }
    const sibling = await queryOne(
      db,
      "SELECT id FROM finder_documents WHERE folder_id = $1 AND LOWER(name) = LOWER($2) AND id <> $3 LIMIT 1",
      [doc.folder_id, cleanName, doc.id]
    );
    if (sibling) {
      throw Object.assign(new Error(`A file named "${cleanName}" already exists here.`), { statusCode: 409 });
    }
    await db.query(
      "UPDATE finder_documents SET name = $1, updated_by = $2, updated_at = NOW() WHERE id = $3",
      [cleanName, actor, doc.id]
    );
    const updated = await queryOne(db, "SELECT * FROM finder_documents WHERE id = $1", [doc.id]);
    await recordVersion(db, {
      entityType: "finder_document",
      entityId: doc.id,
      operation: "update",
      summary: `Renamed "${doc.name}" to "${cleanName}"`,
      previous: doc,
      next: updated,
      user,
    });
    await recordAudit(db, {
      user,
      action: "finder.doc_rename",
      resourceType: "finder_document",
      resourceId: doc.id,
      ip: context.ip,
      userAgent: context.userAgent,
      details: { folderId: doc.folder_id, sourceFolderId: doc.folder_id, destinationFolderId: doc.folder_id, oldName: doc.name, newName: cleanName },
    });
    invalidatePublishedCache(db);
    return { type: "document", item: updated };
  }

  const folder = await queryOne(db, "SELECT * FROM finder_folders WHERE id = $1", [itemId]);
  if (!folder) throw Object.assign(new Error("Item not found."), { statusCode: 404 });
  if (folder.is_system) {
    throw Object.assign(new Error(`System folder "${folder.name}" cannot be renamed.`), { statusCode: 403 });
  }
  if (requireUnlock) {
    const checkId = folder.parent_id || folder.id;
    await assertAdminFolderUnlocked(db, context.sessionId, checkId, "rename folders");
  }
  const siblingFolder = folder.parent_id
    ? await queryOne(
        db,
        "SELECT id FROM finder_folders WHERE parent_id = $1 AND LOWER(name) = LOWER($2) AND id <> $3 LIMIT 1",
        [folder.parent_id, cleanName, folder.id]
      )
    : null;
  if (siblingFolder) {
    throw Object.assign(new Error(`A folder named "${cleanName}" already exists here.`), { statusCode: 409 });
  }
  await db.query("UPDATE finder_folders SET name = $1, updated_by = $2, updated_at = NOW() WHERE id = $3", [
    cleanName,
    actor,
    folder.id,
  ]);
  const updatedFolder = await queryOne(db, "SELECT * FROM finder_folders WHERE id = $1", [folder.id]);
  await recordAudit(db, {
    user,
    action: "finder.folder_rename",
    resourceType: "finder_folder",
    resourceId: folder.id,
    ip: context.ip,
    userAgent: context.userAgent,
    details: { folderId: folder.id, sourceFolderId: folder.parent_id, destinationFolderId: folder.parent_id, oldName: folder.name, newName: cleanName },
  });
  invalidatePublishedCache(db);
  return { type: "folder", item: updatedFolder };
}

export async function deleteFinderItem(db, config, { itemId, requireUnlock = true }, user, context = {}) {
  const doc = await queryOne(db, "SELECT * FROM finder_documents WHERE id = $1", [itemId]);
  if (doc) {
    await deleteFinderDocument(db, doc.id, user, { ...context, requireUnlock }, config);
    return { type: "document", id: doc.id };
  }

  const folder = await queryOne(db, "SELECT * FROM finder_folders WHERE id = $1", [itemId]);
  if (!folder) throw Object.assign(new Error("Item not found."), { statusCode: 404 });
  if (folder.is_system) {
    throw Object.assign(new Error(`System folder "${folder.name}" cannot be deleted.`), { statusCode: 403 });
  }
  if (requireUnlock) {
    await assertAdminFolderUnlocked(
      db,
      context.sessionId,
      folder.parent_id || folder.id,
      "delete folders in this location"
    );
  }

  // Gather all nested folders + docs before ON DELETE CASCADE removes them
  const allFolders = await queryAll(db, "SELECT id, parent_id FROM finder_folders");
  const subtreeIds = new Set([folder.id]);
  let changed = true;
  while (changed) {
    changed = false;
    for (const f of allFolders) {
      if (f.parent_id && subtreeIds.has(f.parent_id) && !subtreeIds.has(f.id)) {
        subtreeIds.add(f.id);
        changed = true;
      }
    }
  }
  const affectedDocs = await queryAll(
    db,
    "SELECT id, storage_key, media_asset_id FROM finder_documents WHERE folder_id = ANY($1::text[])",
    [Array.from(subtreeIds)]
  );

  await db.query("DELETE FROM finder_folders WHERE id = $1", [folder.id]);

  for (const d of affectedDocs) {
    if (d.media_asset_id) {
      const stillReferenced = await queryOne(
        db,
        "SELECT COUNT(*)::int AS cnt FROM finder_documents WHERE media_asset_id = $1",
        [d.media_asset_id]
      );
      if ((stillReferenced?.cnt || 0) === 0) {
        await db.query("DELETE FROM media_assets WHERE id = $1", [d.media_asset_id]);
      }
    }
    if (config?.uploadDir && d.storage_key) {
      const stillUsed = await queryOne(
        db,
        "SELECT COUNT(*)::int AS cnt FROM finder_documents WHERE storage_key = $1",
        [d.storage_key]
      );
      if ((stillUsed?.cnt || 0) === 0) {
        deleteStoredFileIfExists(config.uploadDir, d.storage_key);
      }
    }
  }

  await recordAudit(db, {
    user,
    action: "finder.folder_delete",
    resourceType: "finder_folder",
    resourceId: folder.id,
    ip: context.ip,
    userAgent: context.userAgent,
    details: { folderId: folder.id, sourceFolderId: folder.parent_id, name: folder.name, removedDocs: affectedDocs.length },
  });
  invalidatePublishedCache(db);
  return { type: "folder", id: folder.id };
}

export async function unlockLockedFolder(db, password) {
  const cfg = await getKv(db, "locked_folder_config", null);
  if (!cfg || cfg.enabled === false) {
    throw Object.assign(new Error("Locked Folder is currently disabled."), { statusCode: 403 });
  }
  if (!cfg.passwordHash || !verifyPassword(String(password || ""), cfg.passwordHash)) {
    return { ok: false };
  }

  const secretKv = await getKv(db, "preview_secret", null);
  const secret = secretKv?.secret || "fallback-locked-secret";
  const ttlMs = 30 * 60 * 1000;
  const expiresAt = Date.now() + ttlMs;
  const unlockToken = signPreviewToken(secret, {
    scope: "locked_folder",
    ver: cfg.passwordVersion || 1,
    exp: expiresAt,
  });

  const lockedFolders = await queryAll(
    db,
    "SELECT * FROM finder_folders WHERE is_locked = TRUE AND visible = TRUE ORDER BY display_order ASC"
  );
  const folderIds = lockedFolders.map((f) => f.id);
  const docs =
    folderIds.length > 0
      ? await queryAll(
          db,
          "SELECT * FROM finder_documents WHERE folder_id = ANY($1::text[]) AND visible = TRUE AND status = 'published' ORDER BY display_order ASC",
          [folderIds]
        )
      : [];

  return {
    ok: true,
    unlockToken,
    expiresAt: new Date(expiresAt).toISOString(),
    documents: docs.map((d) =>
      mapFinderDocumentForPayload(d, { isPublished: true, unlockToken })
    ),
  };
}

export async function verifyLockedFolderToken(db, token) {
  if (!token) return null;
  const [secretKv, cfg] = await Promise.all([
    getKv(db, "preview_secret", null),
    getKv(db, "locked_folder_config", null),
  ]);
  if (!secretKv?.secret || !cfg || cfg.enabled === false) return null;
  const parsed = verifyPreviewToken(secretKv.secret, token);
  if (!parsed || parsed.scope !== "locked_folder") return null;
  if ((parsed.ver || 1) !== (cfg.passwordVersion || 1)) return null;
  return parsed;
}

export async function updateLockedFolderSettings(db, body, user, context = {}) {
  const prev = (await getKv(db, "locked_folder_config", null)) || {
    enabled: true,
    passwordHash: "",
    passwordVersion: 1,
    hint: "",
  };

  let nextHash = prev.passwordHash;
  let nextVersion = prev.passwordVersion || 1;

  if (body.newPassword !== undefined && String(body.newPassword).length > 0) {
    const rawPw = String(body.newPassword);
    if (rawPw.length < 4 || rawPw.length > 128) {
      throw Object.assign(new Error("Locked folder password must be between 4 and 128 characters."), {
        statusCode: 400,
      });
    }
    nextHash = hashPassword(rawPw, { minLength: 4 });
    nextVersion += 1;
  }

  const next = {
    enabled: typeof body.enabled === "boolean" ? body.enabled : prev.enabled !== false,
    passwordHash: nextHash,
    passwordVersion: nextVersion,
    hint: sanitizePlainText(body.hint ?? prev.hint ?? "", 160),
  };

  await setKv(db, "locked_folder_config", next);
  await recordAudit(db, {
    user,
    action: "finder.locked_settings_update",
    resourceType: "locked_folder_config",
    resourceId: "singleton",
    ip: context.ip,
    userAgent: context.userAgent,
    details: { enabled: next.enabled, passwordChanged: nextVersion !== (prev.passwordVersion || 1) },
  });
  invalidatePublishedCache(db);

  return {
    enabled: next.enabled,
    hasPassword: Boolean(next.passwordHash),
    passwordVersion: next.passwordVersion,
    hint: next.hint,
  };
}

// ---------------------------------------------------------------------------
// Wallpapers & Dynamic Scene Management (Static + HEIC Extraction)
// ---------------------------------------------------------------------------
export async function uploadWallpaperAsset(db, config, { file, name, description, category, setDefault }, user, context = {}) {
  const ext = path.extname(file.filename || "").toLowerCase();
  const isHeic = ext === ".heic" || ext === ".heif";
  const saved = saveUploadedFile({
    uploadDir: config.uploadDir,
    category: "wallpapers",
    originalFilename: file.filename,
    buffer: file.buffer,
    allowedKind: "wallpaper",
    maxBytes: isHeic ? config.limits.heicBytes : config.limits.imageBytes,
  });

  const cleanName = sanitizePlainText(name || path.basename(file.filename, ext), 120);
  const id = `custom-${sanitizeSlug(cleanName)}-${crypto.randomUUID().slice(0, 6)}`;

  let wallpaperType = "image";
  let scenes = [];
  let resolution = saved.width && saved.height ? { width: saved.width, height: saved.height } : null;
  let desktopUrl = saved.publicUrl;
  let previewUrl = saved.publicUrl;

  if (isHeic) {
    const extracted = extractHeicWallpaperAsset({
      projectRoot: config.projectRoot,
      uploadDir: config.uploadDir,
      heicAbsPath: saved.absPath,
      slug: id,
      displayName: cleanName,
    });
    scenes = extracted.scenes;
    resolution = extracted.resolution || resolution;
    wallpaperType = scenes.length > 1 ? "dynamic-heic" : "image";
    const lightScene = scenes.find((s) => s.appearance === "light") || scenes[0];
    desktopUrl = lightScene?.imageUrl || scenes[0]?.imageUrl;
    previewUrl = desktopUrl;
  }

  const created = await runInTransaction(db, async (client) => {
    if (setDefault) {
      await client.query("UPDATE wallpapers SET is_default = FALSE WHERE is_default = TRUE");
    }
    const orderRow = await queryOne(client, "SELECT COALESCE(MAX(display_order), -1)::int AS mx FROM wallpapers");
    await client.query(
      `INSERT INTO wallpapers (
        id, slug, name, description, category, wallpaper_type, preview_url, desktop_url,
        light_url, dark_url, source_attribution, original_storage_key, file_size, resolution_json,
        is_default, default_mode, auto_transition, crossfade_ms, display_order, visible, status
      ) VALUES ($1,$2,$3,$4,$5,$6,$7,$8,$9,$10,$11,$12,$13,$14::jsonb,$15,'dynamic',TRUE,2800,$16,TRUE,'published')`,
      [
        id,
        id,
        cleanName,
        sanitizePlainText(description || (scenes.length > 1 ? `${scenes.length}-scene extracted HEIC wallpaper` : "Uploaded custom wallpaper"), 300),
        sanitizePlainText(category || (scenes.length > 1 ? "Dynamic Desktop" : "Custom Wallpapers"), 80),
        wallpaperType,
        previewUrl,
        desktopUrl,
        scenes.find((s) => s.appearance === "light")?.imageUrl || desktopUrl,
        scenes.find((s) => s.appearance === "dark")?.imageUrl || desktopUrl,
        file.filename,
        saved.storageKey,
        saved.fileSize,
        resolution ? JSON.stringify(resolution) : null,
        Boolean(setDefault),
        (orderRow?.mx ?? -1) + 1,
      ]
    );

    for (const sc of scenes) {
      await client.query(
        `INSERT INTO wallpaper_scenes (id, wallpaper_id, scene_key, label, image_url, start_hour, end_hour, appearance, luma, display_order)
         VALUES ($1,$2,$3,$4,$5,$6,$7,$8,$9,$10)`,
        [
          `${id}__${sc.sceneKey}`,
          id,
          sc.sceneKey,
          sc.label,
          sc.imageUrl,
          sc.startHour,
          sc.endHour,
          sc.appearance,
          sc.luma,
          sc.displayOrder,
        ]
      );
    }

    await client.query(
      `INSERT INTO media_assets (id, filename, display_label, mime_type, file_size, width, height, storage_key, public_url, alt_text, category, sha256)
       VALUES ($1,$2,$3,$4,$5,$6,$7,$8,$9,$10,'wallpaper',$11)`,
      [
        saved.id,
        saved.filename,
        cleanName,
        saved.mimeType,
        saved.fileSize,
        resolution?.width || null,
        resolution?.height || null,
        saved.storageKey,
        previewUrl,
        cleanName,
        saved.sha256,
      ]
    );

    if (setDefault) {
      const appSettings = await getKv(client, "appearance_settings", {});
      await setKv(client, "appearance_settings", { ...appSettings, defaultWallpaperId: id });
    }

    return queryOne(client, "SELECT * FROM wallpapers WHERE id = $1", [id]);
  });

  await recordAudit(db, {
    user,
    action: "wallpaper.upload",
    resourceType: "wallpaper",
    resourceId: id,
    ip: context.ip,
    userAgent: context.userAgent,
    details: { name: cleanName, type: wallpaperType, scenes: scenes.length },
  });

  return { wallpaper: created, extractedScenes: scenes };
}

export async function updateWallpaperAndScenes(db, wallpaperId, body, user, context = {}) {
  const prev = await queryOne(db, "SELECT * FROM wallpapers WHERE id = $1", [wallpaperId]);
  if (!prev) throw Object.assign(new Error("Wallpaper not found."), { statusCode: 404 });

  await runInTransaction(db, async (client) => {
    if (body.isDefault) {
      await client.query("UPDATE wallpapers SET is_default = FALSE WHERE is_default = TRUE");
      const appSettings = await getKv(client, "appearance_settings", {});
      await setKv(client, "appearance_settings", {
        ...appSettings,
        defaultWallpaperId: wallpaperId,
        defaultWallpaperMode: body.defaultMode || prev.default_mode || "dynamic",
      });
    }

    await client.query(
      `UPDATE wallpapers SET
        name = $1, description = $2, category = $3, light_url = $4, dark_url = $5,
        is_default = $6, default_mode = $7, auto_transition = $8, crossfade_ms = $9,
        visible = $10, updated_at = NOW()
       WHERE id = $11`,
      [
        sanitizePlainText(body.name ?? prev.name, 120),
        sanitizePlainText(body.description ?? prev.description, 400),
        sanitizePlainText(body.category ?? prev.category, 80),
        sanitizeOptionalUrl(body.lightUrl ?? prev.light_url),
        sanitizeOptionalUrl(body.darkUrl ?? prev.dark_url),
        typeof body.isDefault === "boolean" ? body.isDefault : prev.is_default,
        ["dynamic", "automatic", "light", "dark", "manual"].includes(body.defaultMode)
          ? body.defaultMode
          : prev.default_mode,
        typeof body.autoTransition === "boolean" ? body.autoTransition : prev.auto_transition,
        Math.max(0, Math.min(10000, Number(body.crossfadeMs ?? prev.crossfade_ms) || 2800)),
        typeof body.visible === "boolean" ? body.visible : prev.visible,
        wallpaperId,
      ]
    );

    if (Array.isArray(body.scenes)) {
      await client.query("DELETE FROM wallpaper_scenes WHERE wallpaper_id = $1", [wallpaperId]);
      for (let i = 0; i < body.scenes.length; i += 1) {
        const sc = body.scenes[i];
        const imageUrl = sanitizeOptionalUrl(sc.src || sc.imageUrl);
        if (!imageUrl) continue;
        const sceneKey = sanitizeSlug(sc.id || sc.sceneKey || `scene-${i + 1}`);
        await client.query(
          `INSERT INTO wallpaper_scenes (id, wallpaper_id, scene_key, label, image_url, start_hour, end_hour, appearance, luma, display_order)
           VALUES ($1,$2,$3,$4,$5,$6,$7,$8,$9,$10)`,
          [
            `${wallpaperId}__${sceneKey}`,
            wallpaperId,
            sceneKey,
            sanitizePlainText(sc.label || sceneKey, 80),
            imageUrl,
            Math.max(0, Math.min(24, Number(sc.startHour) || 0)),
            Math.max(0, Math.min(24, Number(sc.endHour) || 24)),
            sc.appearance === "dark" ? "dark" : "light",
            typeof sc.luma === "number" ? sc.luma : null,
            i,
          ]
        );
      }
      if (body.scenes.length > 1) {
        await client.query("UPDATE wallpapers SET wallpaper_type = 'dynamic-heic' WHERE id = $1", [wallpaperId]);
      }
    }
  });

  await recordAudit(db, {
    user,
    action: body.isDefault ? "wallpaper.set_default" : "wallpaper.update",
    resourceType: "wallpaper",
    resourceId: wallpaperId,
    ip: context.ip,
    userAgent: context.userAgent,
  });

  return queryOne(db, "SELECT * FROM wallpapers WHERE id = $1", [wallpaperId]);
}

export async function deleteWallpaper(db, wallpaperId, user, context = {}) {
  const prev = await queryOne(db, "SELECT * FROM wallpapers WHERE id = $1", [wallpaperId]);
  if (!prev) throw Object.assign(new Error("Wallpaper not found."), { statusCode: 404 });
  if (prev.is_default) {
    throw Object.assign(new Error("Cannot delete the default active wallpaper. Select another default first."), {
      statusCode: 400,
    });
  }
  await db.query("DELETE FROM wallpapers WHERE id = $1", [wallpaperId]);
  await recordAudit(db, {
    user,
    action: "wallpaper.delete",
    resourceType: "wallpaper",
    resourceId: wallpaperId,
    ip: context.ip,
    userAgent: context.userAgent,
  });
}

// ---------------------------------------------------------------------------
// Dock & Application Registry Management (Strictly Controlled IDs)
// ---------------------------------------------------------------------------
export async function updateDockApplications(db, apps, user, context = {}) {
  if (!Array.isArray(apps)) {
    throw Object.assign(new Error("Expected an array of dock applications."), { statusCode: 400 });
  }
  await runInTransaction(db, async (client) => {
    for (let i = 0; i < apps.length; i += 1) {
      const app = apps[i];
      if (!app || !SUPPORTED_DOCK_IDS.has(app.id)) {
        throw Object.assign(
          new Error(`Unsupported application identifier '${app?.id}'. Only registered portfolio applications are permitted.`),
          { statusCode: 400 }
        );
      }
      await client.query(
        `UPDATE dock_applications SET
          display_name = $1,
          icon_url = $2,
          description = $3,
          visible_in_dock = $4,
          visible_on_desktop = $5,
          default_launch = $6,
          dock_order = $7,
          status_label = $8,
          updated_at = NOW()
         WHERE app_id = $9`,
        [
          sanitizePlainText(app.name || app.id, 60),
          sanitizeOptionalUrl(app.icon),
          sanitizePlainText(app.description || "", 300),
          app.visibleInDock !== false,
          Boolean(app.visibleOnDesktop),
          Boolean(app.defaultLaunch),
          Number.isFinite(Number(app.dockOrder)) ? Number(app.dockOrder) : i,
          sanitizePlainText(app.statusLabel || "Installed", 40),
          app.id,
        ]
      );
    }
  });

  await recordAudit(db, {
    user,
    action: "dock.update",
    resourceType: "dock_applications",
    resourceId: "all",
    ip: context.ip,
    userAgent: context.userAgent,
  });
  return queryAll(db, "SELECT * FROM dock_applications ORDER BY dock_order ASC");
}

// ---------------------------------------------------------------------------
// Music Library & Playlists Management
// ---------------------------------------------------------------------------
export async function uploadMusicTrack(db, config, { audioFile, coverFile, fields }, user, context = {}) {
  const savedAudio = saveUploadedFile({
    uploadDir: config.uploadDir,
    category: "music",
    originalFilename: audioFile.filename,
    buffer: audioFile.buffer,
    allowedKind: "audio",
    maxBytes: config.limits.audioBytes,
  });

  let coverUrl = sanitizeOptionalUrl(fields.coverUrl);
  if (coverFile && coverFile.buffer?.length > 0) {
    const savedCover = saveUploadedFile({
      uploadDir: config.uploadDir,
      category: "music-covers",
      originalFilename: coverFile.filename,
      buffer: coverFile.buffer,
      allowedKind: "image",
      maxBytes: config.limits.imageBytes,
    });
    coverUrl = savedCover.publicUrl;
    await db.query(
      `INSERT INTO media_assets (id, filename, display_label, mime_type, file_size, width, height, storage_key, public_url, alt_text, category, sha256)
       VALUES ($1,$2,$3,$4,$5,$6,$7,$8,$9,$10,'music',$11)`,
      [
        savedCover.id,
        savedCover.filename,
        sanitizePlainText(fields.title || savedCover.filename, 120),
        savedCover.mimeType,
        savedCover.fileSize,
        savedCover.width,
        savedCover.height,
        savedCover.storageKey,
        savedCover.publicUrl,
        "Album cover",
        savedCover.sha256,
      ]
    );
  }

  const ext = path.extname(audioFile.filename || "").toLowerCase();
  const meta = probeAudioMetadata(savedAudio.absPath, ext);
  const title = sanitizePlainText(fields.title || meta.title || path.basename(audioFile.filename, ext), 140);
  const artist = sanitizePlainText(fields.artist || meta.artist || "Sourav Dubey", 120);
  const album = sanitizePlainText(fields.album || meta.album || "Singles", 120);
  const genre = sanitizePlainText(fields.genre || meta.genre || "Music", 80);
  const duration = Number(fields.duration) > 0 ? Number(fields.duration) : meta.duration;

  const id = `track-${sanitizeSlug(title)}-${crypto.randomUUID().slice(0, 6)}`;
  const orderRow = await queryOne(db, "SELECT COALESCE(MAX(display_order), -1)::int AS mx FROM music_tracks");

  await db.query(
    `INSERT INTO music_tracks (
      id, slug, title, artist, album, genre, year, duration, audio_url, cover_url,
      storage_key, file_size, mime_type, default_favorite, display_order, visible, status
    ) VALUES ($1,$2,$3,$4,$5,$6,$7,$8,$9,$10,$11,$12,$13,$14,$15,TRUE,'published')`,
    [
      id,
      id,
      title,
      artist,
      album,
      genre,
      meta.year || new Date().getFullYear(),
      duration,
      savedAudio.publicUrl,
      coverUrl,
      savedAudio.storageKey,
      savedAudio.fileSize,
      savedAudio.mimeType,
      fields.defaultFavorite === "true",
      (orderRow?.mx ?? -1) + 1,
    ]
  );

  await recordAudit(db, {
    user,
    action: "music.track_upload",
    resourceType: "music_track",
    resourceId: id,
    ip: context.ip,
    userAgent: context.userAgent,
  });

  return queryOne(db, "SELECT * FROM music_tracks WHERE id = $1", [id]);
}

export async function updateMusicTrack(db, trackId, body, user, context = {}) {
  const prev = await queryOne(db, "SELECT * FROM music_tracks WHERE id = $1", [trackId]);
  if (!prev) throw Object.assign(new Error("Track not found."), { statusCode: 404 });

  await db.query(
    `UPDATE music_tracks SET
      title=$1, artist=$2, album=$3, genre=$4, duration=$5, cover_url=$6,
      default_favorite=$7, display_order=$8, visible=$9, updated_at=NOW()
     WHERE id=$10`,
    [
      sanitizePlainText(body.title ?? prev.title, 140),
      sanitizePlainText(body.artist ?? prev.artist, 120),
      sanitizePlainText(body.album ?? prev.album, 120),
      sanitizePlainText(body.genre ?? prev.genre, 80),
      body.duration !== undefined ? Number(body.duration) || null : prev.duration,
      sanitizeOptionalUrl(body.cover ?? body.coverUrl ?? prev.cover_url),
      typeof body.defaultFavorite === "boolean" ? body.defaultFavorite : prev.default_favorite,
      Number.isFinite(Number(body.displayOrder)) ? Number(body.displayOrder) : prev.display_order,
      typeof body.visible === "boolean" ? body.visible : prev.visible,
      trackId,
    ]
  );

  await recordAudit(db, {
    user,
    action: "music.track_update",
    resourceType: "music_track",
    resourceId: trackId,
    ip: context.ip,
    userAgent: context.userAgent,
  });
  return queryOne(db, "SELECT * FROM music_tracks WHERE id = $1", [trackId]);
}

export async function deleteMusicTrack(db, config, trackId, user, context = {}) {
  const prev = await queryOne(db, "SELECT * FROM music_tracks WHERE id = $1", [trackId]);
  if (!prev) throw Object.assign(new Error("Track not found."), { statusCode: 404 });
  await db.query("DELETE FROM music_tracks WHERE id = $1", [trackId]);
  if (prev.storage_key) deleteStoredFileIfExists(config.uploadDir, prev.storage_key);
  await recordAudit(db, {
    user,
    action: "music.track_delete",
    resourceType: "music_track",
    resourceId: trackId,
    ip: context.ip,
    userAgent: context.userAgent,
  });
}

export async function upsertMusicPlaylist(db, body, user, context = {}) {
  const name = sanitizePlainText(body.name, 120);
  if (!name) throw Object.assign(new Error("Playlist name is required."), { statusCode: 400 });
  const id = body.id ? sanitizeSlug(body.id) : `pl-${crypto.randomUUID().slice(0, 8)}`;
  const prev = await queryOne(db, "SELECT * FROM music_playlists WHERE id = $1", [id]);
  const orderRow = await queryOne(db, "SELECT COALESCE(MAX(display_order), -1)::int AS mx FROM music_playlists");

  await runInTransaction(db, async (client) => {
    if (body.isDefault) {
      await client.query("UPDATE music_playlists SET is_default = FALSE WHERE is_default = TRUE");
    }
    await client.query(
      `INSERT INTO music_playlists (id, name, description, cover_url, track_ids_json, is_default, display_order, visible, updated_at)
       VALUES ($1,$2,$3,$4,$5::jsonb,$6,$7,$8,NOW())
       ON CONFLICT(id) DO UPDATE SET
         name=EXCLUDED.name, description=EXCLUDED.description, cover_url=EXCLUDED.cover_url,
         track_ids_json=EXCLUDED.track_ids_json, is_default=EXCLUDED.is_default,
         display_order=EXCLUDED.display_order, visible=EXCLUDED.visible, updated_at=NOW()`,
      [
        id,
        name,
        sanitizePlainText(body.description || "", 400),
        sanitizeOptionalUrl(body.cover || body.coverUrl),
        JSON.stringify(strArr(body.songIds || body.trackIds || [], 500, 120)),
        Boolean(body.isDefault),
        Number.isFinite(Number(body.displayOrder)) ? Number(body.displayOrder) : prev?.display_order ?? (orderRow?.mx ?? -1) + 1,
        body.visible !== false,
      ]
    );
  });

  await recordAudit(db, {
    user,
    action: prev ? "music.playlist_update" : "music.playlist_create",
    resourceType: "music_playlist",
    resourceId: id,
    ip: context.ip,
    userAgent: context.userAgent,
  });
  return queryOne(db, "SELECT * FROM music_playlists WHERE id = $1", [id]);
}

export async function deleteMusicPlaylist(db, playlistId, user, context = {}) {
  await db.query("DELETE FROM music_playlists WHERE id = $1", [playlistId]);
  await recordAudit(db, {
    user,
    action: "music.playlist_delete",
    resourceType: "music_playlist",
    resourceId: playlistId,
    ip: context.ip,
    userAgent: context.userAgent,
  });
}

// ---------------------------------------------------------------------------
// Safari Links & Social Links
// ---------------------------------------------------------------------------
export async function upsertSafariLink(db, body, user, context = {}) {
  const title = sanitizePlainText(body.title, 120);
  const url = sanitizeOptionalUrl(body.url);
  if (!title || !url) {
    throw Object.assign(new Error("Title and a valid HTTP/HTTPS or portfolio:// URL are required."), {
      statusCode: 400,
    });
  }
  const id = body.id ? sanitizeSlug(body.id) : `link-${crypto.randomUUID().slice(0, 8)}`;
  const prev = await queryOne(db, "SELECT * FROM safari_links WHERE id = $1", [id]);
  const orderRow = await queryOne(db, "SELECT COALESCE(MAX(display_order), -1)::int AS mx FROM safari_links");

  await db.query(
    `INSERT INTO safari_links (id, title, url, description, favicon, category, accent, folder_id, display_order, visible, status, updated_at)
     VALUES ($1,$2,$3,$4,$5,$6,$7,$8,$9,$10,'published',NOW())
     ON CONFLICT(id) DO UPDATE SET
       title=EXCLUDED.title, url=EXCLUDED.url, description=EXCLUDED.description,
       favicon=EXCLUDED.favicon, category=EXCLUDED.category, accent=EXCLUDED.accent,
       folder_id=EXCLUDED.folder_id, display_order=EXCLUDED.display_order,
       visible=EXCLUDED.visible, updated_at=NOW()`,
    [
      id,
      title,
      url,
      sanitizePlainText(body.description || "", 300),
      sanitizeOptionalUrl(body.favicon) || "/images/safari.png",
      ["favorite", "project", "github", "social", "resource", "featured"].includes(body.category)
        ? body.category
        : "favorite",
      sanitizePlainText(body.accent || "#007aff", 24),
      sanitizeSlug(body.folderId || "favorites"),
      Number.isFinite(Number(body.displayOrder)) ? Number(body.displayOrder) : prev?.display_order ?? (orderRow?.mx ?? -1) + 1,
      body.visible !== false,
    ]
  );

  await recordAudit(db, {
    user,
    action: prev ? "safari_link.update" : "safari_link.create",
    resourceType: "safari_link",
    resourceId: id,
    ip: context.ip,
    userAgent: context.userAgent,
  });
  return queryOne(db, "SELECT * FROM safari_links WHERE id = $1", [id]);
}

export async function deleteSafariLink(db, id, user, context = {}) {
  await db.query("DELETE FROM safari_links WHERE id = $1", [id]);
  await recordAudit(db, {
    user,
    action: "safari_link.delete",
    resourceType: "safari_link",
    resourceId: id,
    ip: context.ip,
    userAgent: context.userAgent,
  });
}

export async function upsertSocialLink(db, body, user, context = {}) {
  const platform = sanitizePlainText(body.platform, 80);
  const label = sanitizePlainText(body.label || platform, 80);
  const url = sanitizeOptionalUrl(body.url, { allowRelative: false, allowPortfolio: false, allowMailto: true });
  if (!platform || !url) {
    throw Object.assign(new Error("Platform name and valid URL are required."), { statusCode: 400 });
  }
  const id = body.id ? sanitizeSlug(body.id) : `social-${crypto.randomUUID().slice(0, 8)}`;
  const prev = await queryOne(db, "SELECT * FROM social_links WHERE id = $1", [id]);
  const orderRow = await queryOne(db, "SELECT COALESCE(MAX(display_order), -1)::int AS mx FROM social_links");

  await db.query(
    `INSERT INTO social_links (id, platform, label, url, icon, bg_color, display_order, visible, status, updated_at)
     VALUES ($1,$2,$3,$4,$5,$6,$7,$8,'published',NOW())
     ON CONFLICT(id) DO UPDATE SET
       platform=EXCLUDED.platform, label=EXCLUDED.label, url=EXCLUDED.url,
       icon=EXCLUDED.icon, bg_color=EXCLUDED.bg_color, display_order=EXCLUDED.display_order,
       visible=EXCLUDED.visible, updated_at=NOW()`,
    [
      id,
      platform,
      label,
      url,
      sanitizeOptionalUrl(body.icon) || "/icons/atom.svg",
      sanitizePlainText(body.bgColor || "#24292f", 24),
      Number.isFinite(Number(body.displayOrder)) ? Number(body.displayOrder) : prev?.display_order ?? (orderRow?.mx ?? -1) + 1,
      body.visible !== false,
    ]
  );
  await recordAudit(db, {
    user,
    action: prev ? "social_link.update" : "social_link.create",
    resourceType: "social_link",
    resourceId: id,
    ip: context.ip,
    userAgent: context.userAgent,
  });
  return queryOne(db, "SELECT * FROM social_links WHERE id = $1", [id]);
}

export async function deleteSocialLink(db, id, user, context = {}) {
  await db.query("DELETE FROM social_links WHERE id = $1", [id]);
  await recordAudit(db, {
    user,
    action: "social_link.delete",
    resourceType: "social_link",
    resourceId: id,
    ip: context.ip,
    userAgent: context.userAgent,
  });
}

// ---------------------------------------------------------------------------
// Desktop, Menu Bar, Widgets, Terminal, SEO & Appearance Config
// ---------------------------------------------------------------------------
export async function updateKvConfigSection(db, key, nextVal, user, context = {}) {
  const prev = await getKv(db, key, {});
  await setKv(db, key, nextVal);
  await recordVersion(db, {
    entityType: key,
    entityId: "singleton",
    operation: "update",
    summary: `Updated ${key.replace(/_/g, " ")}`,
    previous: prev,
    next: nextVal,
    user,
  });
  await recordAudit(db, {
    user,
    action: `${key}.update`,
    resourceType: key,
    resourceId: "singleton",
    ip: context.ip,
    userAgent: context.userAgent,
  });
  return nextVal;
}

export async function updateLaunchpadConfig(db, body, user, context = {}) {
  if (!body || typeof body !== "object" || Array.isArray(body)) {
    throw Object.assign(new Error("Invalid Launchpad configuration payload."), { statusCode: 400 });
  }

  const validAppSet = new Set(LAUNCHPAD_ELIGIBLE_APP_IDS);
  if (body.apps && typeof body.apps === "object") {
    for (const appId of Object.keys(body.apps)) {
      if (!validAppSet.has(appId)) {
        throw Object.assign(
          new Error(`Unsupported Launchpad application identifier '${appId}'. Only registered applications are permitted.`),
          { statusCode: 400 }
        );
      }
    }
  }
  if (Array.isArray(body.folders)) {
    for (const f of body.folders) {
      if (Array.isArray(f?.appIds)) {
        for (const appId of f.appIds) {
          if (!validAppSet.has(appId)) {
            throw Object.assign(
              new Error(`Unsupported application '${appId}' inside Launchpad folder.`),
              { statusCode: 400 }
            );
          }
        }
      }
    }
  }

  const prev = await getKv(db, "launchpad_config", null);
  const normalized = normalizeLaunchpadConfig(body);
  await setKv(db, "launchpad_config", normalized);

  await recordVersion(db, {
    entityType: "launchpad_config",
    entityId: "singleton",
    operation: "update",
    summary: "Updated Launchpad layout, folders & app visibility",
    previous: prev,
    next: normalized,
    user,
  });
  await recordAudit(db, {
    user,
    action: "launchpad_config.update",
    resourceType: "launchpad_config",
    resourceId: "singleton",
    ip: context.ip,
    userAgent: context.userAgent,
  });
  return normalized;
}

export async function updateRecruiterMode(db, body, user, context = {}) {
  const prevRaw = await getKv(db, "recruiter_mode", null);
  const normalized = normalizeRecruiterModeConfig(body);
  const sanitized = {
    ...normalized,
    enabled: Boolean(normalized.enabled),
    pageTitle: sanitizePlainText(normalized.pageTitle, 160),
    headline: sanitizePlainText(normalized.headline, 240),
    summary: sanitizeMarkdownText(normalized.summary, 6000),
    profileImage: sanitizeOptionalUrl(normalized.profileImage) || "/images/profile.png",
    availabilityStatus: [
      "open-to-opportunities",
      "available-freelance",
      "currently-employed",
      "not-actively-looking",
    ].includes(normalized.availabilityStatus)
      ? normalized.availabilityStatus
      : "open-to-opportunities",
    availabilityLabel: sanitizePlainText(normalized.availabilityLabel, 120),
    preferredEmploymentTypes: strArr(normalized.preferredEmploymentTypes, 10, 60),
    showLocation: Boolean(normalized.showLocation),
    yearsOfExperience: sanitizePlainText(normalized.yearsOfExperience, 40),
    primaryFocus: sanitizePlainText(normalized.primaryFocus, 240),
    specializations: strArr(normalized.specializations, 16, 140),
    industries: strArr(normalized.industries, 16, 120),
    careerInterests: strArr(normalized.careerInterests, 16, 120),
    sections: normalized.sections.map((s, idx) => ({
      id: s.id,
      label: sanitizePlainText(s.label, 40),
      heading: sanitizePlainText(s.heading, 160),
      description: sanitizePlainText(s.description, 300),
      enabled: Boolean(s.enabled),
      order: idx,
    })),
    featuredProjectIds: strArr(normalized.featuredProjectIds, 50, 120),
    featuredSkillIds: strArr(normalized.featuredSkillIds, 100, 120),
    hiddenExperienceIds: strArr(normalized.hiddenExperienceIds, 50, 120),
    achievements: (Array.isArray(normalized.achievements) ? normalized.achievements : [])
      .slice(0, 30)
      .map((a, idx) => ({
        id: sanitizeSlug(a?.id || `ach-${idx + 1}`),
        title: sanitizePlainText(a?.title || "", 200),
        metric: sanitizePlainText(a?.metric || "", 80),
        description: sanitizePlainText(a?.description || "", 400),
        supportingExplanation: sanitizePlainText(a?.supportingExplanation || "", 800),
        relatedProject: sanitizePlainText(a?.relatedProject || "", 120),
        evidenceUrl: sanitizeOptionalUrl(a?.evidenceUrl || "") || "",
        category: sanitizePlainText(a?.category || "Engineering", 80),
        visible: a?.visible !== false,
      }))
      .filter((a) => a.title),
    showContactForm: Boolean(normalized.showContactForm),
    preferredContactMethod: sanitizePlainText(normalized.preferredContactMethod, 60),
    contactSectionHeading: sanitizePlainText(normalized.contactSectionHeading, 160),
    contactSectionSubheading: sanitizePlainText(normalized.contactSectionSubheading, 400),
    defaultTheme: ["auto", "light", "dark"].includes(normalized.defaultTheme)
      ? normalized.defaultTheme
      : "auto",
    accentColor: sanitizePlainText(normalized.accentColor || "blue", 30),
    profilePresentation: ["elevated-card", "editorial-split", "compact-header"].includes(
      normalized.profilePresentation
    )
      ? normalized.profilePresentation
      : "elevated-card",
    sectionLayout: ["spacious", "compact"].includes(normalized.sectionLayout)
      ? normalized.sectionLayout
      : "spacious",
    seo: {
      pageTitle: sanitizePlainText(normalized.seo?.pageTitle || "", 160),
      metaDescription: sanitizePlainText(normalized.seo?.metaDescription || "", 320),
      ogImage: sanitizeOptionalUrl(normalized.seo?.ogImage || "") || "/images/profile.png",
    },
  };

  await setKv(db, "recruiter_mode", sanitized);
  await recordVersion(db, {
    entityType: "recruiter_mode",
    entityId: "singleton",
    operation: "update",
    summary: "Updated Recruiter Mode configuration",
    previous: prevRaw,
    next: sanitized,
    user,
  });
  await recordAudit(db, {
    user,
    action: "recruiter_mode.update",
    resourceType: "recruiter_mode",
    resourceId: "singleton",
    ip: context.ip,
    userAgent: context.userAgent,
  });
  return sanitized;
}

export async function updatePortfolioMoments(db, body, user, context = {}) {
  const prevRaw = await getKv(db, "portfolio_moments", null);
  const normalized = normalizePortfolioMomentsConfig(body);
  const sanitized = {
    enabled: Boolean(normalized.enabled),
    scheduler: normalized.scheduler,
    moments: normalized.moments.slice(0, 100).map((m, idx) => ({
      ...m,
      id: sanitizeSlug(m.id || `moment-${idx + 1}`),
      internalName: sanitizePlainText(m.internalName || m.title, 120),
      title: sanitizePlainText(m.title, 140),
      description: sanitizePlainText(m.description, 360),
      sourceApp: sanitizePlainText(m.sourceApp, 60),
      categoryLabel: sanitizePlainText(m.categoryLabel, 60),
      imageUrl: sanitizeOptionalUrl(m.imageUrl || "") || "",
      primaryAction: m.primaryAction
        ? {
            label: sanitizePlainText(m.primaryAction.label, 60),
            destinationType: sanitizePlainText(m.primaryAction.destinationType, 40),
            target: sanitizePlainText(m.primaryAction.target, 300),
            prefillOnly: Boolean(m.primaryAction.prefillOnly),
            fallbackTarget: sanitizePlainText(m.primaryAction.fallbackTarget || "", 200),
          }
        : null,
      secondaryAction: m.secondaryAction
        ? {
            label: sanitizePlainText(m.secondaryAction.label, 60),
            destinationType: sanitizePlainText(m.secondaryAction.destinationType, 40),
            target: sanitizePlainText(m.secondaryAction.target, 300),
            prefillOnly: Boolean(m.secondaryAction.prefillOnly),
            fallbackTarget: sanitizePlainText(m.secondaryAction.fallbackTarget || "", 200),
          }
        : null,
      sequenceSteps: (m.sequenceSteps || []).map((st) => ({
        badge: sanitizePlainText(st.badge || "", 60),
        title: sanitizePlainText(st.title || "", 120),
        body: sanitizePlainText(st.body || "", 320),
      })),
      displayOrder: idx,
    })),
  };

  await setKv(db, "portfolio_moments", sanitized);
  await recordVersion(db, {
    entityType: "portfolio_moments",
    entityId: "singleton",
    operation: "update",
    summary: `Updated Portfolio Moments (${sanitized.moments.length} items)`,
    previous: prevRaw,
    next: sanitized,
    user,
  });
  await recordAudit(db, {
    user,
    action: "portfolio_moments.update",
    resourceType: "portfolio_moments",
    resourceId: "singleton",
    ip: context.ip,
    userAgent: context.userAgent,
  });
  return sanitized;
}

// ---------------------------------------------------------------------------
// Public Contact Form Submissions & Anonymous Analytics
// ---------------------------------------------------------------------------
const ALLOWED_ANALYTICS_EVENTS = new Set([
  "recruiter_opened",
  "recruiter_exited",
  "resume_downloaded",
  "resume_previewed",
  "profile_pdf_downloaded",
  "project_case_study_opened",
  "project_demo_opened",
  "github_clicked",
  "linkedin_clicked",
  "contact_clicked",
  "email_copied",
  "contact_submitted",
  "moment_impression",
  "moment_click",
  "moment_dismiss",
  "moment_snooze",
  "moment_sequence_complete",
]);

export async function createContactSubmission(db, body) {
  const honeypot = String(body.websiteUrl || body.hp || "").trim();
  if (honeypot) {
    // Silent spam drop
    return { accepted: true, spamFiltered: true };
  }
  const name = sanitizePlainText(body.name, 120);
  const company = sanitizePlainText(body.company || "", 140);
  const email = sanitizePlainText(body.email, 160);
  const opportunityType = sanitizePlainText(body.opportunityType || "Full-time position", 80);
  const message = sanitizePlainText(body.message, 4000);

  if (!name || name.length < 2) {
    throw Object.assign(new Error("Please enter your name (at least 2 characters)."), { statusCode: 400 });
  }
  if (!email || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) {
    throw Object.assign(new Error("Please provide a valid email address."), { statusCode: 400 });
  }
  if (!message || message.length < 10) {
    throw Object.assign(new Error("Please enter a message (at least 10 characters)."), { statusCode: 400 });
  }

  const id = `msg-${crypto.randomUUID().slice(0, 12)}`;
  const source = sanitizePlainText(body.source || "recruiter-mode", 40);
  await db.query(
    `INSERT INTO contact_submissions (id, name, company, email, opportunity_type, message, source, status, created_at)
     VALUES ($1, $2, $3, $4, $5, $6, $7, 'new', NOW())`,
    [id, name, company, email, opportunityType, message, source]
  );

  return {
    accepted: true,
    submission: { id, name, company, email, opportunityType, createdAt: new Date().toISOString() },
  };
}

export async function listContactSubmissions(db, limit = 100) {
  const rows = await queryAll(
    db,
    `SELECT id, name, company, email, opportunity_type, message, source, status, created_at
     FROM contact_submissions
     ORDER BY created_at DESC
     LIMIT $1`,
    [Math.min(200, Math.max(1, Number(limit) || 100))]
  );
  return rows.map((r) => ({
    id: r.id,
    name: r.name,
    company: r.company,
    email: r.email,
    opportunityType: r.opportunity_type,
    message: r.message,
    source: r.source,
    status: r.status,
    createdAt: r.created_at,
  }));
}

export async function updateContactSubmissionStatus(db, id, status, user, context = {}) {
  const nextStatus = ["new", "reviewed", "archived"].includes(status) ? status : "reviewed";
  await db.query("UPDATE contact_submissions SET status = $1 WHERE id = $2", [nextStatus, id]);
  await recordAudit(db, {
    user,
    action: "contact_submission.status",
    resourceType: "contact_submission",
    resourceId: id,
    ip: context.ip,
    userAgent: context.userAgent,
    details: { status: nextStatus },
  });
}

export async function deleteContactSubmission(db, id, user, context = {}) {
  await db.query("DELETE FROM contact_submissions WHERE id = $1", [id]);
  await recordAudit(db, {
    user,
    action: "contact_submission.delete",
    resourceType: "contact_submission",
    resourceId: id,
    ip: context.ip,
    userAgent: context.userAgent,
  });
}

export async function recordAnalyticsEvent(db, body) {
  const eventName = sanitizePlainText(body?.event || body?.eventName || "", 60).toLowerCase();
  if (!ALLOWED_ANALYTICS_EVENTS.has(eventName)) {
    throw Object.assign(new Error("Unsupported analytics event."), { statusCode: 400 });
  }
  const safeMeta = {};
  if (body?.projectSlug) safeMeta.projectSlug = sanitizeSlug(body.projectSlug, "");
  if (body?.source) safeMeta.source = sanitizePlainText(body.source, 40);
  if (body?.momentId) safeMeta.momentId = sanitizeSlug(body.momentId, "");
  if (body?.category) safeMeta.category = sanitizePlainText(body.category, 32);
  if (body?.trigger) safeMeta.trigger = sanitizePlainText(body.trigger, 40);
  const id = `evt-${crypto.randomUUID().slice(0, 12)}`;
  await db.query(
    `INSERT INTO analytics_events (id, event_name, metadata_json, created_at)
     VALUES ($1, $2, $3::jsonb, NOW())`,
    [id, eventName, JSON.stringify(safeMeta)]
  );
  return { ok: true };
}

export async function getAnalyticsSummary(db) {
  const counts = await queryAll(
    db,
    `SELECT event_name, COUNT(*)::int AS total
     FROM analytics_events
     GROUP BY event_name
     ORDER BY total DESC`
  );
  const recent = await queryAll(
    db,
    `SELECT id, event_name, metadata_json, created_at
     FROM analytics_events
     ORDER BY created_at DESC
     LIMIT 25`
  );
  return {
    counts: Object.fromEntries(counts.map((r) => [r.event_name, Number(r.total)])),
    recent: recent.map((r) => ({
      id: r.id,
      eventName: r.event_name,
      metadata: r.metadata_json || {},
      createdAt: r.created_at,
    })),
  };
}

export async function getPortfolioMomentsAnalytics(db) {
  const rows = await queryAll(
    db,
    `SELECT
       event_name,
       COALESCE(metadata_json->>'momentId', '') AS moment_id,
       COUNT(*)::int AS total
     FROM analytics_events
     WHERE event_name IN (
       'moment_impression',
       'moment_click',
       'moment_dismiss',
       'moment_snooze',
       'moment_sequence_complete'
     )
     GROUP BY event_name, COALESCE(metadata_json->>'momentId', '')`
  );

  const totals = { impressions: 0, clicks: 0, dismissals: 0, snoozes: 0, ctr: 0 };
  const map = new Map();

  for (const r of rows) {
    const count = Number(r.total) || 0;
    const mid = r.moment_id || "unknown";
    if (!map.has(mid)) {
      map.set(mid, { momentId: mid, impressions: 0, clicks: 0, dismissals: 0, ctr: 0 });
    }
    const entry = map.get(mid);
    if (r.event_name === "moment_impression") {
      totals.impressions += count;
      entry.impressions += count;
    } else if (r.event_name === "moment_click") {
      totals.clicks += count;
      entry.clicks += count;
    } else if (r.event_name === "moment_dismiss") {
      totals.dismissals += count;
      entry.dismissals += count;
    } else if (r.event_name === "moment_snooze") {
      totals.snoozes += count;
    }
  }

  totals.ctr =
    totals.impressions > 0
      ? Number(((totals.clicks / totals.impressions) * 100).toFixed(1))
      : 0;

  const byMoment = Array.from(map.values())
    .filter((m) => m.momentId && m.momentId !== "unknown")
    .map((m) => ({
      ...m,
      ctr: m.impressions > 0 ? Number(((m.clicks / m.impressions) * 100).toFixed(1)) : 0,
    }))
    .sort((a, b) => b.impressions - a.impressions);

  const topViewed = [...byMoment]
    .sort((a, b) => b.impressions - a.impressions)
    .slice(0, 5)
    .map((m) => ({ momentId: m.momentId, impressions: m.impressions }));

  const topClicked = [...byMoment]
    .sort((a, b) => b.clicks - a.clicks)
    .slice(0, 5)
    .map((m) => ({ momentId: m.momentId, clicks: m.clicks }));

  return { totals, byMoment, topViewed, topClicked };
}

// ---------------------------------------------------------------------------
// Media Library (Centralized Assets + Safe Reference Checking)
// ---------------------------------------------------------------------------
export async function uploadMediaAsset(db, config, { file, category, displayLabel, altText }, user, context = {}) {
  const ext = path.extname(file.filename || "").toLowerCase();
  const isPdf = ext === ".pdf";
  const isVideoExt = [".mp4", ".mov"].includes(ext);
  const isWebm = ext === ".webm";
  let isWebmVideo = false;
  if (isWebm && Buffer.isBuffer(file.buffer)) {
    const sig = detectBinaryFileType(file.buffer, ".webm");
    isWebmVideo = Boolean(sig.valid && sig.kind === "video");
  }
  const isVideo = isVideoExt || isWebmVideo;
  const isAudio = [".mp3", ".m4a", ".aac", ".ogg", ".wav", ".flac"].includes(ext) || (isWebm && !isWebmVideo);
  const saved = saveUploadedFile({
    uploadDir: config.uploadDir,
    category: category || "media",
    originalFilename: file.filename,
    buffer: file.buffer,
    allowedKind: isPdf ? "pdf" : isVideo ? "video" : isAudio ? "audio" : "image",
    maxBytes: isPdf
      ? config.limits.resumeBytes
      : isVideo
      ? config.limits.videoBytes || 100 * 1024 * 1024
      : isAudio
      ? config.limits.audioBytes
      : config.limits.imageBytes,
  });

  try {
    await db.query(
      `INSERT INTO media_assets (id, filename, display_label, mime_type, file_size, width, height, storage_key, public_url, alt_text, category, sha256)
       VALUES ($1,$2,$3,$4,$5,$6,$7,$8,$9,$10,$11,$12)`,
      [
        saved.id,
        saved.filename,
        sanitizePlainText(displayLabel || saved.filename, 140),
        saved.mimeType,
        saved.fileSize,
        saved.width,
        saved.height,
        saved.storageKey,
        saved.publicUrl,
        sanitizePlainText(altText || "", 240),
        sanitizeSlug(category || "general"),
        saved.sha256,
      ]
    );
  } catch (err) {
    deleteStoredFileIfExists(config.uploadDir, saved.storageKey);
    throw err;
  }

  await recordAudit(db, {
    user,
    action: "media.upload",
    resourceType: "media_asset",
    resourceId: saved.id,
    ip: context.ip,
    userAgent: context.userAgent,
    details: { filename: saved.filename, category },
  });

  return queryOne(db, "SELECT * FROM media_assets WHERE id = $1", [saved.id]);
}

export async function findMediaAssetReferences(db, publicUrl, assetId = null) {
  const refs = [];
  const payload = await compilePayload(db, { mode: "draft" });
  const serialized = JSON.stringify(payload);
  if (serialized.includes(publicUrl)) {
    if (JSON.stringify(payload.profile).includes(publicUrl)) refs.push("Personal Profile");
    if (JSON.stringify(payload.projects).includes(publicUrl)) refs.push("Projects");
    if (JSON.stringify(payload.wallpapers).includes(publicUrl)) refs.push("Wallpapers");
    if (JSON.stringify(payload.music).includes(publicUrl)) refs.push("Music Library");
    if (JSON.stringify(payload.finder).includes(publicUrl)) refs.push("Finder Documents");
    if (JSON.stringify(payload.seo).includes(publicUrl)) refs.push("SEO Metadata");
  }
  if (assetId && !refs.includes("Finder Documents")) {
    const linked = await queryOne(
      db,
      "SELECT COUNT(*)::int AS cnt FROM finder_documents WHERE media_asset_id = $1",
      [assetId]
    );
    if ((linked?.cnt || 0) > 0) {
      refs.push("Finder Documents");
    }
  }
  return refs;
}

export async function listMediaAssetsWithUsage(db, { category, query, limit = 40, offset = 0 } = {}) {
  const conditions = [];
  const params = [];
  if (category && category !== "all") {
    params.push(category);
    conditions.push(`category = $${params.length}`);
  }
  if (query) {
    params.push(`%${query.toLowerCase()}%`);
    conditions.push(`(LOWER(filename) LIKE $${params.length} OR LOWER(display_label) LIKE $${params.length})`);
  }
  const where = conditions.length > 0 ? `WHERE ${conditions.join(" AND ")}` : "";
  const totalRow = await queryOne(db, `SELECT COUNT(*)::int AS cnt FROM media_assets ${where}`, params);
  params.push(Math.min(100, Math.max(1, Number(limit) || 40)));
  params.push(Math.max(0, Number(offset) || 0));

  const [rows, finderMediaRows] = await Promise.all([
    queryAll(
      db,
      `SELECT * FROM media_assets ${where} ORDER BY created_at DESC LIMIT $${params.length - 1} OFFSET $${params.length}`,
      params
    ),
    queryAll(db, "SELECT id, media_asset_id FROM finder_documents WHERE media_asset_id IS NOT NULL"),
  ]);

  const finderDocByAssetId = new Map(finderMediaRows.map((d) => [d.media_asset_id, d.id]));
  const payloadStr = JSON.stringify(await compilePayload(db, { mode: "draft" }));
  const items = rows.map((r) => ({
    ...r,
    fileSize: Number(r.file_size),
    finderDocumentId: finderDocByAssetId.get(r.id) || null,
    inUse: payloadStr.includes(r.public_url) || finderDocByAssetId.has(r.id),
  }));

  return { items, total: totalRow?.cnt || 0 };
}

export async function deleteMediaAsset(db, config, assetId, { force = false }, user, context = {}) {
  const asset = await queryOne(db, "SELECT * FROM media_assets WHERE id = $1", [assetId]);
  if (!asset) throw Object.assign(new Error("Media asset not found."), { statusCode: 404 });

  const refs = await findMediaAssetReferences(db, asset.public_url, asset.id);
  if (refs.length > 0 && !force) {
    throw Object.assign(
      new Error(`Asset is referenced by: ${refs.join(", ")}. Confirm forced removal before deleting.`),
      { statusCode: 409, references: refs }
    );
  }

  await db.query("DELETE FROM media_assets WHERE id = $1", [assetId]);
  deleteStoredFileIfExists(config.uploadDir, asset.storage_key);

  await recordAudit(db, {
    user,
    action: "media.delete",
    resourceType: "media_asset",
    resourceId: assetId,
    ip: context.ip,
    userAgent: context.userAgent,
    details: { filename: asset.filename, forced: force, refs },
  });
}

// ---------------------------------------------------------------------------
// Version History & Restore
// ---------------------------------------------------------------------------
export async function restoreContentVersion(db, versionId, user, context = {}) {
  const ver = await queryOne(db, "SELECT * FROM content_versions WHERE id = $1", [versionId]);
  if (!ver) throw Object.assign(new Error("Version record not found."), { statusCode: 404 });

  const targetData = ver.operation === "delete" ? ver.previous_json : ver.next_json ?? ver.previous_json;
  if (!targetData) {
    throw Object.assign(new Error("Selected version has no restorable snapshot data."), { statusCode: 400 });
  }

  if (["personal_profile", "desktop_config", "seo_settings", "appearance_settings", "recruiter_mode", "portfolio_moments"].includes(ver.entity_type)) {
    await updateKvConfigSection(db, ver.entity_type, targetData, user, context);
    return { restored: ver.entity_type };
  }

  if (ver.entity_type === "finder_document") {
    await upsertFinderDocument(
      db,
      {
        id: targetData.id || ver.entity_id,
        folderId: targetData.folder_id || targetData.folderId,
        name: targetData.name,
        fileType: targetData.file_type || targetData.fileType,
        subtitle: targetData.subtitle,
        draftContent: targetData.draft_content ?? targetData.published_content ?? "",
        publishNow: false,
      },
      user,
      context
    );
    return { restored: "finder_document", id: ver.entity_id };
  }

  if (ver.entity_type === "project") {
    await upsertProject(
      db,
      {
        id: targetData.id || ver.entity_id,
        slug: targetData.slug,
        name: targetData.name,
        shortDescription: targetData.short_description ?? targetData.shortDescription,
        detailedDescription: targetData.detailed_description ?? targetData.detailedDescription,
        category: targetData.category,
        projectStatus: targetData.project_status ?? targetData.projectStatus,
        technologies: targetData.technologies_json ?? targetData.technologies ?? [],
        keyFeatures: targetData.key_features_json ?? targetData.keyFeatures ?? [],
        liveUrl: targetData.live_url ?? targetData.liveUrl,
        githubUrl: targetData.github_url ?? targetData.githubUrl,
        thumbnailUrl: targetData.thumbnail_url ?? targetData.thumbnailUrl,
        coverImageUrl: targetData.cover_image_url ?? targetData.coverImageUrl,
        featured: targetData.featured,
        showInFinder: targetData.show_in_finder ?? targetData.showInFinder,
        showInSafari: targetData.show_in_safari ?? targetData.showInSafari,
        showInRecruiter: targetData.show_in_recruiter ?? targetData.showInRecruiter ?? true,
      },
      user,
      context
    );
    return { restored: "project", id: ver.entity_id };
  }

  if (ver.entity_type === "resume") {
    return setActiveResume(db, ver.entity_id, user, context);
  }

  if (ver.entity_type === "global_snapshot") {
    await runInTransaction(db, async (client) => {
      if (targetData.profile) await setKv(client, "personal_profile", targetData.profile);
      if (targetData.about?.meta) await setKv(client, "about_meta", targetData.about.meta);
      if (targetData.desktopConfig) await setKv(client, "desktop_config", targetData.desktopConfig);
      if (targetData.seo) await setKv(client, "seo_settings", targetData.seo);
      if (targetData.appearance) await setKv(client, "appearance_settings", targetData.appearance);
    });
    await recordAudit(db, {
      user,
      action: "version.restore_snapshot",
      resourceType: "global_snapshot",
      resourceId: ver.entity_id,
      ip: context.ip,
      userAgent: context.userAgent,
    });
    return { restored: "global_snapshot", id: ver.entity_id };
  }

  throw Object.assign(new Error(`Restore is not supported for '${ver.entity_type}'.`), { statusCode: 400 });
}
