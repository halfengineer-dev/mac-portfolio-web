import crypto from "node:crypto";
import { normalizeRecruiterModeConfig } from "../../src/constants/recruiterDefaults.js";
import { normalizePortfolioMomentsConfig } from "../../src/constants/portfolioMomentsDefaults.js";
import { normalizeLaunchpadConfig } from "../../src/applications/launchpad/launchpadConfig.js";
import { getKv, queryAll, queryOne, runInTransaction } from "./db.js";
import { recordAudit, recordVersion } from "./authService.js";
import { isSafeUrl, signPreviewToken, verifyPreviewToken } from "./security.js";
import { storedAssetExists } from "./storage.js";

// In-memory cache per database pool instance (invalidated immediately on publish)
const publishedCacheByDb = new WeakMap();

export function invalidatePublishedCache(db) {
  publishedCacheByDb.delete(db);
}

function mapExperienceRow(r) {
  return {
    id: r.id,
    company: r.company,
    jobTitle: r.job_title,
    role: r.job_title,
    employmentType: r.employment_type,
    startDate: r.start_date,
    endDate: r.end_date,
    isCurrent: Boolean(r.is_current),
    period: r.is_current
      ? `${r.start_date} – Present`
      : r.end_date
      ? `${r.start_date} – ${r.end_date}`
      : r.start_date,
    location: r.location,
    logoUrl: r.logo_url,
    description: r.description,
    highlights: Array.isArray(r.responsibilities_json) ? r.responsibilities_json : [],
    responsibilities: Array.isArray(r.responsibilities_json) ? r.responsibilities_json : [],
    tags: Array.isArray(r.technologies_json) ? r.technologies_json : [],
    technologies: Array.isArray(r.technologies_json) ? r.technologies_json : [],
    companyWebsite: r.company_website,
    displayOrder: r.display_order,
    visible: Boolean(r.visible),
    status: r.status,
    updatedAt: r.updated_at,
  };
}

function mapEducationRow(r) {
  return {
    id: r.id,
    institution: r.institution,
    degree: r.degree,
    fieldOfStudy: r.field_of_study,
    focus: r.field_of_study,
    startYear: r.start_year,
    endYear: r.end_year,
    period:
      r.end_year && r.end_year !== r.start_year
        ? `${r.start_year} – ${r.end_year}`
        : r.start_year,
    grade: r.grade,
    description: r.description,
    location: r.description,
    logoUrl: r.logo_url,
    displayOrder: r.display_order,
    visible: Boolean(r.visible),
    status: r.status,
    updatedAt: r.updated_at,
  };
}

function mapSkillRow(r) {
  return {
    id: r.id,
    name: r.name,
    category: r.category,
    icon: r.icon,
    proficiency: r.proficiency,
    showProficiency: Boolean(r.show_proficiency),
    description: r.description,
    displayOrder: r.display_order,
    visible: Boolean(r.visible),
    status: r.status,
    updatedAt: r.updated_at,
  };
}

function mapProjectRow(r) {
  return {
    id: r.id,
    slug: r.slug,
    name: r.name,
    title: r.name,
    shortDescription: r.short_description,
    summary: r.short_description,
    subtitle: r.short_description,
    detailedDescription: r.detailed_description,
    category: r.category,
    projectStatus: r.project_status,
    logoUrl: r.logo_url,
    thumbnailUrl: r.thumbnail_url,
    coverImageUrl: r.cover_image_url,
    previewImage: r.thumbnail_url || r.cover_image_url || null,
    gallery: Array.isArray(r.gallery_json) ? r.gallery_json : [],
    technologies: Array.isArray(r.technologies_json) ? r.technologies_json : [],
    techStack: Array.isArray(r.technologies_json) ? r.technologies_json : [],
    frameworks: Array.isArray(r.frameworks_json) ? r.frameworks_json : [],
    languages: Array.isArray(r.languages_json) ? r.languages_json : [],
    databaseInfo: r.database_info,
    infrastructure: r.infrastructure,
    architectureSummary: r.architecture_summary,
    liveUrl: r.live_url,
    githubUrl: r.github_url,
    repoUrl: r.github_url,
    playStoreUrl: r.play_store_url,
    appStoreUrl: r.app_store_url,
    demoUrl: r.demo_url,
    docsUrl: r.docs_url,
    documentUrl: r.docs_url,
    internalUrl: `portfolio://projects/${r.slug}`,
    favicon: r.logo_url || "/images/safari.png",
    featured: Boolean(r.featured),
    showInFinder: Boolean(r.show_in_finder),
    showOnDesktop: Boolean(r.show_on_desktop),
    showInListing: Boolean(r.show_in_listing),
    showInSafari: Boolean(r.show_in_safari),
    showInRecruiter: r.show_in_recruiter !== false,
    keyFeatures: Array.isArray(r.key_features_json) ? r.key_features_json : [],
    highlights: Array.isArray(r.key_features_json) ? r.key_features_json : [],
    challenges: r.challenges,
    contribution: r.contribution,
    technicalHighlights: Array.isArray(r.technical_highlights_json)
      ? r.technical_highlights_json
      : [],
    screenshots: Array.isArray(r.screenshots_json) ? r.screenshots_json : [],
    videoUrl: r.video_url,
    displayOrder: r.display_order,
    visible: Boolean(r.visible),
    status: r.status,
    updatedAt: r.updated_at,
  };
}

export function mapFinderDocumentForPayload(d, { isPublished = true, activeResume = null, unlockToken = null } = {}) {
  const contentText = isPublished ? d.published_content : d.draft_content;
  const isActiveResumeDoc = d.metadata_json?.syncedWithActiveResume && activeResume;
  const isLockedStored = Boolean(d.metadata_json?.isLockedAsset || (d.storage_key && String(d.storage_key).startsWith("locked/")));
  const tokenSuffix = unlockToken ? `?token=${encodeURIComponent(unlockToken)}` : "";

  let href = isActiveResumeDoc ? "/api/public/resume/file" : d.url_href || undefined;
  let imageUrl = d.image_url || undefined;

  if (unlockToken && isLockedStored) {
    const fileEndpoint = `/api/public/finder/locked/file/${encodeURIComponent(d.id)}${tokenSuffix}`;
    if (d.file_type === "img") {
      imageUrl = fileEndpoint;
    } else if (d.file_type === "pdf" || d.file_type === "audio" || d.file_type === "video") {
      href = fileEndpoint;
    }
  }

  return {
    id: d.id,
    slug: d.slug,
    folderId: d.folder_id,
    name: isActiveResumeDoc ? activeResume.displayName : d.name,
    icon:
      d.metadata_json?.icon ||
      (d.file_type === "pdf"
        ? "/images/pdf.png"
        : d.file_type === "img"
        ? "/images/image.png"
        : d.file_type === "audio"
        ? "/images/music.png"
        : d.file_type === "video"
        ? "/images/video.png"
        : d.file_type === "url"
        ? "/images/safari.png"
        : "/images/txt.png"),
    kind: "file",
    fileType: d.file_type,
    subtitle: d.subtitle || undefined,
    content: contentText,
    description: contentText
      ? contentText.split(/\n{2,}/).map((p) => p.trim()).filter(Boolean)
      : [],
    href,
    internalUrl: d.internal_url || undefined,
    imageUrl,
    fileSize: d.metadata_json?.fileSize || undefined,
    mimeType: d.mime_type || undefined,
    mediaAssetId: d.media_asset_id || undefined,
    sourceType: d.source_type || "system",
    storageProvider: d.storage_provider || "local",
    position: d.metadata_json?.position || undefined,
    status: d.status,
    visible: Boolean(d.visible),
    displayOrder: d.display_order,
    createdAt: d.created_at || undefined,
    updatedAt: d.updated_at,
  };
}

function buildFinderLocations(folders, docs, { mode, activeResume }) {
  const isPublished = mode === "published";
  const visibleFolders = isPublished ? folders.filter((f) => f.visible) : folders;
  const allVisibleDocs = isPublished
    ? docs.filter((d) => d.visible && d.status === "published")
    : docs.filter((d) => d.status !== "archived");

  const lockedFolderIds = new Set(visibleFolders.filter((f) => f.is_locked).map((f) => f.id));
  // Propagate lock status to any nested subfolders
  let addedNested = true;
  while (addedNested) {
    addedNested = false;
    for (const f of visibleFolders) {
      if (f.parent_id && lockedFolderIds.has(f.parent_id) && !lockedFolderIds.has(f.id)) {
        lockedFolderIds.add(f.id);
        addedNested = true;
      }
    }
  }

  const lockedCountByFolder = new Map();
  for (const d of allVisibleDocs) {
    if (lockedFolderIds.has(d.folder_id)) {
      lockedCountByFolder.set(d.folder_id, (lockedCountByFolder.get(d.folder_id) || 0) + 1);
    }
  }

  // Never expose locked folder files in public unauthenticated payloads
  const exposedDocs = isPublished
    ? allVisibleDocs.filter((d) => !lockedFolderIds.has(d.folder_id))
    : allVisibleDocs;

  const docsByFolder = new Map();
  for (const d of exposedDocs) {
    const mapped = mapFinderDocumentForPayload(d, { isPublished, activeResume });
    const arr = docsByFolder.get(d.folder_id) || [];
    arr.push(mapped);
    docsByFolder.set(d.folder_id, arr);
  }

  const childrenByParent = new Map();
  for (const f of visibleFolders) {
    if (!f.parent_id) continue;
    const isLocked = Boolean(f.is_locked || lockedFolderIds.has(f.id));
    const arr = childrenByParent.get(f.parent_id) || [];
    arr.push({
      id: f.id,
      slug: f.slug,
      name: f.name,
      icon: f.icon || "/images/folder.png",
      kind: "folder",
      locationType: f.location_type,
      projectId: f.project_id,
      isLocked,
      allowAdminEdit: f.allow_admin_edit !== false,
      lockedCount: isLocked ? lockedCountByFolder.get(f.id) || 0 : undefined,
      displayOrder: f.display_order,
      children: isPublished && isLocked ? [] : (docsByFolder.get(f.id) || []).sort((a, b) => a.displayOrder - b.displayOrder),
    });
    childrenByParent.set(f.parent_id, arr);
  }

  const rootLocations = {};
  const rootFolders = visibleFolders
    .filter((f) => !f.parent_id)
    .sort((a, b) => a.display_order - b.display_order);

  for (const root of rootFolders) {
    const isLocked = Boolean(root.is_locked || lockedFolderIds.has(root.id));
    const subFolders = (childrenByParent.get(root.id) || []).sort(
      (a, b) => a.displayOrder - b.displayOrder
    );
    const directFiles = (docsByFolder.get(root.id) || []).sort(
      (a, b) => a.displayOrder - b.displayOrder
    );
    const key = root.location_type && !rootLocations[root.location_type] ? root.location_type : root.slug;
    rootLocations[key] = {
      id: root.id,
      slug: root.slug,
      type: key,
      name: root.name,
      icon: root.icon || "/icons/folder.svg",
      kind: "folder",
      isSystem: Boolean(root.is_system),
      isLocked,
      allowAdminEdit: root.allow_admin_edit !== false,
      lockedCount: isLocked ? lockedCountByFolder.get(root.id) || 0 : undefined,
      children: isPublished && isLocked ? [] : [...subFolders, ...directFiles],
    };
  }

  return {
    locations: rootLocations,
    folders: visibleFolders.map((f) => ({
      id: f.id,
      slug: f.slug,
      parentId: f.parent_id,
      name: f.name,
      locationType: f.location_type,
      icon: f.icon,
      displayOrder: f.display_order,
      visible: Boolean(f.visible),
      isSystem: Boolean(f.is_system),
      isLocked: Boolean(f.is_locked || lockedFolderIds.has(f.id)),
      allowAdminEdit: f.allow_admin_edit !== false,
      projectId: f.project_id,
    })),
    documents: exposedDocs.map((d) => ({
      id: d.id,
      slug: d.slug,
      folderId: d.folder_id,
      name: d.name,
      fileType: d.file_type,
      subtitle: d.subtitle,
      content: isPublished ? d.published_content : d.draft_content,
      draftContent: isPublished ? undefined : d.draft_content,
      publishedContent: d.published_content,
      urlHref: d.url_href,
      internalUrl: d.internal_url,
      imageUrl: d.image_url,
      mimeType: d.mime_type,
      fileSize: d.metadata_json?.fileSize || undefined,
      hasStoredFile: Boolean(d.storage_key),
      mediaAssetId: d.media_asset_id || undefined,
      sourceType: d.source_type || "system",
      storageProvider: d.storage_provider || "local",
      previewUrl:
        !isPublished && d.storage_key
          ? `/api/admin/finder/documents/${encodeURIComponent(d.id)}/file`
          : d.image_url || d.url_href || undefined,
      displayOrder: d.display_order,
      visible: Boolean(d.visible),
      status: d.status,
      createdAt: d.created_at || undefined,
      updatedAt: d.updated_at,
    })),
  };
}

export async function compilePayload(db, { mode = "published" } = {}) {
  const isPublished = mode === "published";
  const isPool = typeof db.totalCount === "number";

  const queries = [
    () => getKv(db, "personal_profile", {}),
    () => getKv(db, "about_meta", {}),
    () => queryAll(db, "SELECT * FROM about_blocks ORDER BY display_order ASC"),
    () => queryAll(db, "SELECT * FROM experiences ORDER BY display_order ASC"),
    () => queryAll(db, "SELECT * FROM educations ORDER BY display_order ASC"),
    () => queryAll(db, "SELECT * FROM skills ORDER BY display_order ASC"),
    () => queryAll(db, "SELECT * FROM projects ORDER BY display_order ASC"),
    () => queryOne(db, "SELECT * FROM resumes WHERE is_active = TRUE LIMIT 1"),
    () => queryAll(db, "SELECT * FROM finder_folders ORDER BY display_order ASC"),
    () => queryAll(db, "SELECT * FROM finder_documents ORDER BY display_order ASC"),
    () => queryAll(db, "SELECT * FROM wallpapers ORDER BY display_order ASC"),
    () => queryAll(db, "SELECT * FROM wallpaper_scenes ORDER BY display_order ASC, start_hour ASC"),
    () => queryAll(db, "SELECT * FROM dock_applications ORDER BY dock_order ASC"),
    () => queryAll(db, "SELECT * FROM music_tracks ORDER BY display_order ASC"),
    () => queryAll(db, "SELECT * FROM music_playlists ORDER BY display_order ASC"),
    () => queryAll(db, "SELECT * FROM safari_links ORDER BY display_order ASC"),
    () => queryAll(db, "SELECT * FROM social_links ORDER BY display_order ASC"),
    () => getKv(db, "articles", []),
    () => getKv(db, "gallery_items", []),
    () => getKv(db, "desktop_config", {}),
    () => getKv(db, "seo_settings", {}),
    () => getKv(db, "appearance_settings", {}),
    () => getKv(db, "recruiter_mode", null),
    () => getKv(db, "portfolio_moments", null),
    () => getKv(db, "launchpad_config", null),
    () => getKv(db, "locked_folder_config", null),
  ];

  let results;
  if (isPool) {
    results = await Promise.all(queries.map((fn) => fn()));
  } else {
    results = [];
    for (const fn of queries) {
      results.push(await fn());
    }
  }

  const [
    rawProfile,
    aboutMeta,
    aboutBlockRows,
    expRows,
    eduRows,
    skillRows,
    projectRows,
    activeResumeRow,
    folderRows,
    docRows,
    wallpaperRows,
    sceneRows,
    dockRows,
    trackRows,
    playlistRows,
    safariRows,
    socialRows,
    articles,
    galleryItems,
    desktopConfig,
    seo,
    appearance,
    rawRecruiterMode,
    rawPortfolioMoments,
    rawLaunchpadConfig,
    rawLockedFolderConfig,
  ] = results;

  // Privacy enforcement on public output: hide private email/phone unless marked public
  const profile = { ...rawProfile };
  if (isPublished) {
    if (profile.showPhonePublic === false) profile.phone = "";
    if (profile.showEmailPublic === false) profile.email = "";
  }

  const filterVisible = (row) => !isPublished || (row.visible && row.status === "published");

  const aboutBlocks = aboutBlockRows
    .filter(filterVisible)
    .map((b) => ({
      id: b.id,
      sectionKey: b.section_key,
      blockType: b.block_type,
      title: b.title,
      content: b.content_json || {},
      displayOrder: b.display_order,
      visible: Boolean(b.visible),
      status: b.status,
      updatedAt: b.updated_at,
    }));

  const experiences = expRows.filter(filterVisible).map(mapExperienceRow);
  const educations = eduRows.filter(filterVisible).map(mapEducationRow);
  const skills = skillRows.filter(filterVisible).map(mapSkillRow);

  // Group skills for legacy consumers (`techStack` format)
  const techStackMap = new Map();
  for (const sk of skills) {
    const arr = techStackMap.get(sk.category) || [];
    arr.push(sk.name);
    techStackMap.set(sk.category, arr);
  }
  const techStackGrouped = Array.from(techStackMap.entries()).map(([category, items]) => ({
    category,
    items,
  }));

  const projects = projectRows.filter(filterVisible).map(mapProjectRow);

  const activeResume = activeResumeRow
    ? {
        id: activeResumeRow.id,
        originalFilename: activeResumeRow.original_filename,
        displayName: activeResumeRow.display_name,
        versionLabel: activeResumeRow.version_label,
        mimeType: activeResumeRow.mime_type,
        fileSize: Number(activeResumeRow.file_size),
        publicUrl: "/api/public/resume/file",
        notes: activeResumeRow.notes,
        state: activeResumeRow.state,
        createdAt: activeResumeRow.created_at,
        updatedAt: activeResumeRow.updated_at,
      }
    : null;

  const finder = buildFinderLocations(folderRows, docRows, { mode, activeResume });

  const scenesByWp = new Map();
  for (const sc of sceneRows) {
    const arr = scenesByWp.get(sc.wallpaper_id) || [];
    arr.push({
      id: sc.scene_key,
      dbId: sc.id,
      label: sc.label,
      src: sc.image_url,
      startHour: Number(sc.start_hour),
      endHour: Number(sc.end_hour),
      timeRange: `${String(Math.floor(sc.start_hour)).padStart(2, "0")}:00 – ${String(Math.floor(sc.end_hour % 24)).padStart(2, "0")}:00`,
      appearance: sc.appearance === "dark" ? "dark" : "light",
      luma: sc.luma,
      displayOrder: sc.display_order,
    });
    scenesByWp.set(sc.wallpaper_id, arr);
  }

  const wallpapers = wallpaperRows
    .filter((w) => !isPublished || (w.visible && w.status === "published"))
    .map((w) => {
      const scenes = scenesByWp.get(w.id) || [];
      const lightScene = scenes.find((s) => s.appearance === "light") || scenes[0];
      const darkScene = scenes.find((s) => s.appearance === "dark") || scenes[scenes.length - 1];
      return {
        id: w.id,
        slug: w.slug,
        name: w.name,
        description: w.description,
        category: w.category,
        type: w.wallpaper_type,
        src: w.desktop_url || lightScene?.src || null,
        previewSrc: w.preview_url || w.desktop_url || lightScene?.src || null,
        lightUrl: w.light_url || lightScene?.src || null,
        darkUrl: w.dark_url || darkScene?.src || null,
        lightGradient: w.light_gradient,
        darkGradient: w.dark_gradient,
        color: w.solid_color,
        sourceFile: w.source_attribution,
        resolution: w.resolution_json,
        frameCount: scenes.length || undefined,
        lightSceneId: lightScene?.id,
        darkSceneId: darkScene?.id,
        scenes: scenes.length > 0 ? scenes : undefined,
        isDefault: Boolean(w.is_default),
        defaultMode: w.default_mode,
        autoTransition: Boolean(w.auto_transition),
        crossfadeMs: w.crossfade_ms,
        displayOrder: w.display_order,
        visible: Boolean(w.visible),
      };
    });

  const dockApps = dockRows.map((d) => ({
    id: d.app_id,
    name: d.display_name,
    icon: d.icon_url,
    customIcon: d.custom_icon,
    description: d.description,
    kind: d.kind,
    visibleInDock: Boolean(d.visible_in_dock),
    visibleOnDesktop: Boolean(d.visible_on_desktop),
    defaultLaunch: Boolean(d.default_launch),
    dockOrder: d.dock_order,
    statusLabel: d.status_label,
    roundedSquircle: Boolean(d.rounded_squircle),
    focusOnlyOnReclick: Boolean(d.focus_only_on_reclick),
  }));

  const tracks = trackRows
    .filter(filterVisible)
    .map((t) => ({
      id: t.id,
      slug: t.slug,
      title: t.title,
      artist: t.artist,
      album: t.album,
      genre: t.genre,
      year: t.year,
      duration: t.duration,
      src: t.audio_url,
      cover: t.cover_url,
      artistImage: t.artist_image_url,
      lyrics: t.lyrics_url,
      defaultFavorite: Boolean(t.default_favorite),
      favorite: Boolean(t.default_favorite),
      displayOrder: t.display_order,
      visible: Boolean(t.visible),
      addedAt: t.created_at,
    }));

  const playlists = playlistRows
    .filter((p) => !isPublished || p.visible)
    .map((p) => ({
      id: p.id,
      name: p.name,
      description: p.description,
      cover: p.cover_url,
      songIds: Array.isArray(p.track_ids_json) ? p.track_ids_json : [],
      isDefault: Boolean(p.is_default),
      displayOrder: p.display_order,
      visible: Boolean(p.visible),
      updatedAt: p.updated_at,
    }));

  const safariLinks = safariRows
    .filter(filterVisible)
    .map((l) => ({
      id: l.id,
      title: l.title,
      url: l.url,
      description: l.description,
      favicon: l.favicon || "/images/safari.png",
      category: l.category,
      accent: l.accent,
      folderId: l.folder_id,
      displayOrder: l.display_order,
      visible: Boolean(l.visible),
    }));

  const socialLinks = socialRows
    .filter(filterVisible)
    .map((s) => ({
      id: s.id,
      platform: s.platform,
      text: s.label,
      label: s.label,
      link: s.url,
      url: s.url,
      icon: s.icon,
      bg: s.bg_color,
      displayOrder: s.display_order,
      visible: Boolean(s.visible),
    }));

  const defaultWp = wallpapers.find((w) => w.isDefault) || wallpapers[0] || null;

  const normalizedMoments = normalizePortfolioMomentsConfig(rawPortfolioMoments);
  const publicSafeMoments = isPublished
    ? {
        ...normalizedMoments,
        moments: normalizedMoments.moments.filter((m) => m.enabled && m.status === "published"),
      }
    : normalizedMoments;

  return {
    mode,
    profile,
    about: {
      meta: aboutMeta,
      blocks: aboutBlocks,
    },
    experiences,
    educations,
    skills,
    techStack: techStackGrouped,
    projects,
    activeResume,
    finder,
    wallpapers,
    defaultWallpaperId: defaultWp?.id || appearance?.defaultWallpaperId || "golden-sunset",
    dock: dockApps,
    music: {
      songs: tracks,
      playlists,
    },
    safariLinks,
    socialLinks,
    articles,
    gallery: galleryItems,
    desktopConfig,
    seo,
    appearance: {
      ...appearance,
      defaultWallpaperId: defaultWp?.id || appearance?.defaultWallpaperId || "golden-sunset",
    },
    recruiterMode: normalizeRecruiterModeConfig(rawRecruiterMode, {
      profile,
      aboutMeta,
      projects,
    }),
    portfolioMoments: publicSafeMoments,
    launchpad: normalizeLaunchpadConfig(rawLaunchpadConfig),
    lockedFolder: isPublished
      ? {
          enabled: rawLockedFolderConfig?.enabled !== false,
          hint: rawLockedFolderConfig?.hint || "",
        }
      : {
          enabled: rawLockedFolderConfig?.enabled !== false,
          hasPassword: Boolean(rawLockedFolderConfig?.passwordHash),
          passwordVersion: rawLockedFolderConfig?.passwordVersion || 1,
          hint: rawLockedFolderConfig?.hint || "",
        },
  };
}

export async function getPublishedPortfolio(db) {
  const cached = publishedCacheByDb.get(db);
  if (cached) {
    return cached;
  }

  const latestSnap = await queryOne(
    db,
    `SELECT version, payload_json, published_by, created_at
     FROM cms_snapshots
     WHERE scope = 'portfolio' AND state = 'published'
     ORDER BY version DESC
     LIMIT 1`
  );

  let result;
  if (latestSnap) {
    const [activeResumeRow, liveFolderRows, liveDocRows, rawLockedFolderConfig] = await Promise.all([
      queryOne(
        db,
        `SELECT id, original_filename, display_name, version_label, mime_type, file_size, public_url, notes, state, created_at, updated_at
         FROM resumes
         WHERE is_active = TRUE AND state = 'published'
         LIMIT 1`
      ),
      queryAll(db, "SELECT * FROM finder_folders ORDER BY display_order ASC"),
      queryAll(db, "SELECT * FROM finder_documents ORDER BY display_order ASC"),
      getKv(db, "locked_folder_config", null),
    ]);
    const liveActiveResume = activeResumeRow
      ? {
          id: activeResumeRow.id,
          originalFilename: activeResumeRow.original_filename,
          displayName: activeResumeRow.display_name,
          versionLabel: activeResumeRow.version_label,
          mimeType: activeResumeRow.mime_type,
          fileSize: Number(activeResumeRow.file_size),
          publicUrl: "/api/public/resume/file",
          notes: activeResumeRow.notes,
          state: activeResumeRow.state,
          createdAt: activeResumeRow.created_at,
          updatedAt: activeResumeRow.updated_at,
        }
      : latestSnap.payload_json?.activeResume || null;

    const liveFinder =
      liveFolderRows.length > 0
        ? buildFinderLocations(liveFolderRows, liveDocRows, {
            mode: "published",
            activeResume: liveActiveResume,
          })
        : latestSnap.payload_json?.finder;

    const normalizedSnapMoments = normalizePortfolioMomentsConfig(
      latestSnap.payload_json?.portfolioMoments
    );
    result = {
      ...latestSnap.payload_json,
      activeResume: liveActiveResume,
      finder: liveFinder,
      lockedFolder: rawLockedFolderConfig
        ? {
            enabled: rawLockedFolderConfig.enabled !== false,
            hint: rawLockedFolderConfig.hint || "",
          }
        : latestSnap.payload_json?.lockedFolder || { enabled: true, hint: "" },
      recruiterMode: normalizeRecruiterModeConfig(latestSnap.payload_json?.recruiterMode, {
        profile: latestSnap.payload_json?.profile,
        aboutMeta: latestSnap.payload_json?.about?.meta,
        projects: latestSnap.payload_json?.projects || [],
      }),
      portfolioMoments: {
        ...normalizedSnapMoments,
        moments: normalizedSnapMoments.moments.filter((m) => m.enabled && m.status === "published"),
      },
      publishedVersion: latestSnap.version,
      publishedAt: latestSnap.created_at,
      publishedBy: latestSnap.published_by,
    };
  } else {
    const compiled = await compilePayload(db, { mode: "published" });
    result = {
      ...compiled,
      publishedVersion: 1,
      publishedAt: new Date().toISOString(),
      publishedBy: "system",
    };
  }

  publishedCacheByDb.set(db, result);
  return result;
}

export async function publishAllChanges(db, user, notes = "", context = {}) {
  const published = await runInTransaction(db, async (client) => {
    // Promote any Finder documents that are ready or edited in draft when global publish is triggered
    // (Documents explicitly set to 'archived' remain archived; 'draft' documents with content become 'published')
    await client.query(
      `UPDATE finder_documents
       SET published_content = draft_content,
           status = CASE WHEN status = 'draft' THEN 'published' ELSE status END,
           updated_at = NOW()
       WHERE status IN ('draft', 'published')`
    );

    const prevSnap = await queryOne(
      client,
      `SELECT version, payload_json, created_at
       FROM cms_snapshots
       WHERE scope = 'portfolio' AND state = 'published'
       ORDER BY version DESC
       LIMIT 1`
    );

    const nextVersion = (prevSnap?.version || 0) + 1;
    const payload = await compilePayload(client, { mode: "published" });
    const nowIso = new Date().toISOString();

    await client.query(
      `INSERT INTO cms_snapshots (id, scope, state, version, payload_json, published_by, created_at)
       VALUES ($1, 'portfolio', 'published', $2, $3::jsonb, $4, $5)`,
      [
        `snap-portfolio-pub-${nextVersion}-${crypto.randomUUID().slice(0, 6)}`,
        nextVersion,
        JSON.stringify(payload),
        user?.username || "admin",
        nowIso,
      ]
    );

    await recordVersion(client, {
      entityType: "global_snapshot",
      entityId: `v${nextVersion}`,
      operation: "publish",
      summary: notes || `Published portfolio v${nextVersion}`,
      previous: prevSnap?.payload_json || null,
      next: payload,
      user,
    });

    await recordAudit(client, {
      user,
      action: "cms.publish",
      resourceType: "snapshot",
      resourceId: String(nextVersion),
      ip: context.ip,
      userAgent: context.userAgent,
      details: { version: nextVersion, notes },
    });

    return {
      ...payload,
      publishedVersion: nextVersion,
      publishedAt: nowIso,
      publishedBy: user?.username || "admin",
    };
  });

  invalidatePublishedCache(db);
  return published;
}

export async function issuePreviewToken(db, user) {
  const kv = await getKv(db, "preview_secret", null);
  const secret = kv?.secret || "fallback-ephemeral";
  return signPreviewToken(secret, {
    uid: user.id,
    username: user.username,
    exp: Date.now() + 2 * 3600 * 1000, // 2 hours
  });
}

export async function verifyAdminPreviewToken(db, token) {
  const kv = await getKv(db, "preview_secret", null);
  if (!kv?.secret) return null;
  return verifyPreviewToken(kv.secret, token);
}

export async function getDashboardOverview(db, config) {
  const [
    latestSnap,
    lastAudit,
    projects,
    finderDocs,
    dockApps,
    musicTracks,
    wallpapers,
    resumes,
    mediaAssets,
    socialLinks,
  ] = await Promise.all([
    queryOne(
      db,
      `SELECT version, created_at, published_by
       FROM cms_snapshots
       WHERE scope = 'portfolio' AND state = 'published'
       ORDER BY version DESC LIMIT 1`
    ),
    queryOne(db, "SELECT created_at, action FROM audit_logs ORDER BY created_at DESC LIMIT 1"),
    queryAll(db, "SELECT id, name, slug, live_url, github_url, demo_url, docs_url, thumbnail_url, visible, status FROM projects"),
    queryAll(db, "SELECT id, name, file_type, draft_content, published_content, url_href, image_url, visible, status FROM finder_documents"),
    queryAll(db, "SELECT app_id, visible_in_dock FROM dock_applications"),
    queryAll(db, "SELECT id, title, audio_url, cover_url, visible, status FROM music_tracks"),
    queryAll(db, "SELECT id, name, wallpaper_type, desktop_url, is_default FROM wallpapers"),
    queryAll(db, "SELECT id, display_name, version_label, storage_key, is_active, state, created_at FROM resumes ORDER BY created_at DESC"),
    queryAll(db, "SELECT id, filename, storage_key, public_url FROM media_assets"),
    queryAll(db, "SELECT id, platform, url, visible FROM social_links"),
  ]);

  const activeResume = resumes.find((r) => r.is_active) || null;
  const defaultWallpaper = wallpapers.find((w) => w.is_default) || null;
  const publishedProjects = projects.filter((p) => p.visible && p.status === "published");
  const visibleFinderDocs = finderDocs.filter((d) => d.visible && d.status !== "archived");
  const activeDockApps = dockApps.filter((d) => d.visible_in_dock);
  const activeTracks = musicTracks.filter((t) => t.visible && t.status === "published");

  const warnings = [];

  if (!activeResume) {
    warnings.push({
      severity: "error",
      code: "MISSING_ACTIVE_RESUME",
      title: "No active resume set",
      message: "Upload or activate a PDF resume so visitors can view and download it.",
      section: "resume",
    });
  } else if (!storedAssetExists(config, activeResume.storage_key)) {
    warnings.push({
      severity: "error",
      code: "MISSING_RESUME_FILE",
      title: "Active resume file missing on storage",
      message: `${activeResume.display_name} file could not be located in storage.`,
      section: "resume",
    });
  }

  for (const proj of projects) {
    for (const field of ["live_url", "github_url", "demo_url", "docs_url"]) {
      const val = proj[field];
      if (val && !isSafeUrl(val, { allowRelative: true, allowPortfolio: true })) {
        warnings.push({
          severity: "warning",
          code: "INVALID_PROJECT_URL",
          title: `Invalid ${field.replace("_", " ")} on project "${proj.name}"`,
          message: `URL "${val}" failed validation.`,
          section: "projects",
        });
      }
    }
    if (proj.thumbnail_url && proj.thumbnail_url.startsWith("/") && !storedAssetExists(config, proj.thumbnail_url)) {
      warnings.push({
        severity: "warning",
        code: "MISSING_PROJECT_MEDIA",
        title: `Missing thumbnail for "${proj.name}"`,
        message: `Asset ${proj.thumbnail_url} could not be found.`,
        section: "projects",
      });
    }
  }

  for (const wp of wallpapers) {
    if (
      (wp.wallpaper_type === "image" || wp.wallpaper_type === "dynamic-heic") &&
      wp.desktop_url &&
      wp.desktop_url.startsWith("/") &&
      !storedAssetExists(config, wp.desktop_url)
    ) {
      warnings.push({
        severity: "warning",
        code: "MISSING_WALLPAPER_ASSET",
        title: `Wallpaper asset missing: "${wp.name}"`,
        message: `File ${wp.desktop_url} was not found on disk.`,
        section: "wallpapers",
      });
    }
  }

  for (const doc of finderDocs) {
    if ((doc.file_type === "txt" || doc.file_type === "md") && !doc.draft_content?.trim()) {
      warnings.push({
        severity: "warning",
        code: "EMPTY_FINDER_DOCUMENT",
        title: `Empty Finder document: "${doc.name}"`,
        message: "Visitors opening this document in Finder will see blank content.",
        section: "finder",
      });
    }
  }

  for (const soc of socialLinks) {
    if (!isSafeUrl(soc.url, { allowRelative: false, allowPortfolio: false, allowMailto: true })) {
      warnings.push({
        severity: "warning",
        code: "INVALID_SOCIAL_LINK",
        title: `Invalid social URL for "${soc.platform}"`,
        message: `URL "${soc.url}" is not a valid HTTP/HTTPS link.`,
        section: "contact",
      });
    }
  }

  for (const track of musicTracks) {
    if (track.audio_url?.startsWith("/") && !storedAssetExists(config, track.audio_url)) {
      warnings.push({
        severity: "warning",
        code: "MISSING_AUDIO_FILE",
        title: `Audio file missing for "${track.title}"`,
        message: `Track file ${track.audio_url} could not be loaded.`,
        section: "music",
      });
    }
  }

  for (const asset of mediaAssets) {
    if (!storedAssetExists(config, asset.storage_key)) {
      warnings.push({
        severity: "warning",
        code: "MISSING_MEDIA_FILE",
        title: `Media file missing: "${asset.display_label}"`,
        message: `Stored file ${asset.storage_key} is missing.`,
        section: "media",
      });
    }
  }

  const draftDocsPending = finderDocs.filter(
    (d) => d.status === "draft" || d.draft_content !== d.published_content
  ).length;

  const hasUnpublishedChanges =
    draftDocsPending > 0 ||
    (lastAudit?.created_at &&
      latestSnap?.created_at &&
      new Date(lastAudit.created_at) > new Date(latestSnap.created_at) &&
      lastAudit.action !== "cms.publish" &&
      !lastAudit.action.startsWith("admin."));

  return {
    status: {
      isPublished: Boolean(latestSnap),
      publishedVersion: latestSnap?.version || 0,
      lastPublishedAt: latestSnap?.created_at || null,
      lastContentUpdate: lastAudit?.created_at || latestSnap?.created_at || null,
      hasUnpublishedChanges: Boolean(hasUnpublishedChanges),
      draftDocumentsCount: draftDocsPending,
      activeWallpaper: defaultWallpaper
        ? { id: defaultWallpaper.id, name: defaultWallpaper.name, type: defaultWallpaper.wallpaper_type, previewUrl: defaultWallpaper.desktop_url }
        : null,
      activeResume: activeResume
        ? { id: activeResume.id, displayName: activeResume.display_name, versionLabel: activeResume.version_label, uploadedAt: activeResume.created_at }
        : null,
      counts: {
        publishedProjects: publishedProjects.length,
        totalProjects: projects.length,
        finderDocuments: visibleFinderDocs.length,
        activeDockApps: activeDockApps.length,
        musicTracks: activeTracks.length,
        wallpapers: wallpapers.length,
        resumes: resumes.length,
        mediaAssets: mediaAssets.length,
      },
    },
    health: {
      healthy: warnings.length === 0,
      warningCount: warnings.length,
      warnings,
    },
  };
}

export async function exportFullBackup(db) {
  const draftPayload = await compilePayload(db, { mode: "draft" });
  const latestPublished = await getPublishedPortfolio(db);
  return {
    exportedAt: new Date().toISOString(),
    schemaVersion: 1,
    publishedVersion: latestPublished.publishedVersion || 1,
    draftState: draftPayload,
    publishedState: latestPublished,
  };
}
