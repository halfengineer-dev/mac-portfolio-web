import fs from "node:fs";
import path from "node:path";
import { WALLPAPER_CATALOG } from "../../src/applications/settings/config/settingsConfig.js";
import { DOCK_PRIMARY_APPS } from "../../src/constants/dockConfig.js";
import { blogPosts, gallery, locations, socials, techStack } from "../../src/constants/index.js";
import { buildDefaultRecruiterModeConfig } from "../../src/constants/recruiterDefaults.js";
import { buildDefaultPortfolioMomentsConfig } from "../../src/constants/portfolioMomentsDefaults.js";
import { buildDefaultLaunchpadConfig } from "../../src/applications/launchpad/launchpadConfig.js";
import { EDUCATION_ITEMS, EXPERIENCE_ITEMS, OWNER_PROFILE } from "../../src/constants/systemData.js";
import { queryOne, runInTransaction, setKv } from "./db.js";
import { generateRandomToken, hashPassword, sanitizeSlug, sha256Hex } from "./security.js";

function readJsonIfExists(filePath, fallback) {
  try {
    if (fs.existsSync(filePath)) {
      return JSON.parse(fs.readFileSync(filePath, "utf8"));
    }
  } catch {
    // Ignore malformed file
  }
  return fallback;
}

export async function seedCmsIfNeeded(db, config, compilePayloadFn, env = process.env) {
  const now = new Date().toISOString();

  // Ensure preview token signing secret exists (never hardcoded)
  const existingSecret = await queryOne(db, "SELECT value_json FROM cms_kv WHERE key = 'preview_secret'");
  if (!existingSecret) {
    await setKv(db, "preview_secret", { secret: generateRandomToken(32) }, now);
  }

  // Seed admin user ONLY if explicitly configured via env and no admin user exists yet
  const adminCountRow = await queryOne(db, "SELECT COUNT(*)::int AS cnt FROM admin_users");
  if ((adminCountRow?.cnt || 0) === 0 && env.ADMIN_PASSWORD) {
    const email = String(env.ADMIN_EMAIL || "admin@souravdubey.dev").trim().toLowerCase();
    const username = sanitizeSlug(env.ADMIN_USERNAME || "sourav", "admin");
    const rawPhone = String(env.ADMIN_PHONE || "").replace(/[^\d+]/g, "").trim();
    const phone = rawPhone.length >= 6 ? rawPhone : null;
    const displayName = String(env.ADMIN_DISPLAY_NAME || OWNER_PROFILE.name).trim();
    const passwordHash = hashPassword(env.ADMIN_PASSWORD);
    await db.query(
      `INSERT INTO admin_users (id, username, email, phone, display_name, password_hash, role, created_at, updated_at)
       VALUES ($1, $2, $3, $4, $5, $6, 'owner', $7, $7)
       ON CONFLICT DO NOTHING`,
      ["admin-owner-1", username, email, phone, displayName, passwordHash, now]
    );
  }

  // Check if portfolio content has already been seeded
  const profileRow = await queryOne(db, "SELECT key FROM cms_kv WHERE key = 'personal_profile'");
  if (profileRow) {
    await ensureThreeProjectsPortfolio(db, compilePayloadFn, now);
    await ensureDockLayoutSynced(db, compilePayloadFn, now);
    await ensureResumeProfileSynced(db, compilePayloadFn, now);
    await ensurePortfolioMomentsSeeded(db, compilePayloadFn, now);
    await ensureLaunchpadSynced(db, compilePayloadFn, now);
    await ensureLockedFolderSeeded(db, config, compilePayloadFn, now, env);
    return;
  }

  await runInTransaction(db, async (client) => {
    const again = await queryOne(client, "SELECT key FROM cms_kv WHERE key = 'personal_profile'");
    if (again) return;

    const aboutTxt = locations.about.children.find((c) => c.fileType === "txt");
    const nameParts = OWNER_PROFILE.name.split(/\s+/);

    await setKv(
      client,
      "personal_profile",
      {
        fullName: OWNER_PROFILE.name,
        firstName: nameParts[0] || "Sourav",
        lastName: nameParts.slice(1).join(" ") || "Dubey",
        professionalTitle: OWNER_PROFILE.role,
        shortHeadline: "Software Engineer · Full Stack & React Native",
        tagline: "Building fast, cohesive, and deeply intentional products.",
        description:
          "Software Engineer at Nature Forever Sciences Pvt. Ltd. based in Ludhiana, Punjab, India.",
        shortIntroduction: aboutTxt?.description?.[0] || "",
        fullBiography: (aboutTxt?.description || []).join("\n\n"),
        location: OWNER_PROFILE.location,
        country: "India",
        timezone: OWNER_PROFILE.timezone,
        profileImage: "/images/profile.png",
        profileAvatar: "/images/profile.png",
        availabilityStatus: "available",
        currentProfessionalStatus: OWNER_PROFILE.availability,
        email: OWNER_PROFILE.email,
        phone: OWNER_PROFILE.phone,
        website: OWNER_PROFILE.website,
        preferredContactMethod: "Email",
        showEmailPublic: true,
        showPhonePublic: true,
        hero: {
          mainNameText: "SOURAV DUBEY",
          subtitle: "SOFTWARE ENGINEER · FULL STACK · REACT NATIVE",
          professionLabels: [...OWNER_PROFILE.roles],
          welcomeMessage: "Welcome to my macOS Tahoe Portfolio",
          supportingDescription:
            "Interactive desktop showcase featuring mobile app emulators, Finder documents, Safari browser, and live terminal.",
          animatedText: "",
          visible: true,
          alignment: "center",
          animationStyle: "cinematic",
        },
        systemIdentity: {
          portfolioVersion: OWNER_PROFILE.portfolioVersion,
          osName: OWNER_PROFILE.osName,
          chip: OWNER_PROFILE.chip,
          memory: OWNER_PROFILE.memory,
          serialNumber: OWNER_PROFILE.serialNumber,
          latestUpdate: OWNER_PROFILE.latestUpdate,
        },
      },
      now
    );

    await setKv(
      client,
      "about_meta",
      {
        sectionTitle: "About Sourav Dubey",
        shortIntroduction: aboutTxt?.description?.[0] || "",
        detailedBiography: (aboutTxt?.description || []).join("\n\n"),
        careerJourney:
          "Graduated with a B.Tech in CSE from Guru Nanak Dev Engineering College (CGPA 8.07), worked as a Web Developer at ToXsl Technologies, and now builds production web, mobile, and Web3 apps as a Software Engineer at Nature Forever Sciences Pvt. Ltd.",
        educationSummary: "B.Tech in Computer Science and Engineering · Guru Nanak Dev Engineering College (CGPA: 8.07)",
        professionalInterests: [
          "Full Stack Systems",
          "React Native Architecture",
          "Bun.js & Elysia.js",
          "EVM & Blockchain Wallets",
        ],
        personalInterests: ["Competitive Programming", "UI Micro-interactions", "Developer Tooling"],
        achievements: [
          "Global Rank 805 / 29,608 in LeetCode Bi-Weekly Contest 112",
          "Contest rating of 1657 (Max) & 800+ LeetCode questions solved",
          "Specialist at Code Studio (Code360)",
        ],
        certifications: ["Blockchain & Smart Contract Specialization"],
        languages: ["English", "Hindi", "Punjabi"],
        additionalInfo: "",
      },
      now
    );

    const aboutBlocks = [
      {
        id: "about-blk-1",
        sectionKey: "intro",
        blockType: "paragraph",
        title: "Introduction",
        content: {
          paragraphs: [
            aboutTxt?.description?.[0] || "",
            aboutTxt?.description?.[1] || "",
          ].filter(Boolean),
          bullets: [],
          links: [],
          imageUrl: "/images/profile.png",
        },
      },
      {
        id: "about-blk-2",
        sectionKey: "craft",
        blockType: "paragraph",
        title: "Engineering & Craft",
        content: {
          paragraphs: [
            aboutTxt?.description?.[2] || "",
            aboutTxt?.description?.[3] || "",
          ].filter(Boolean),
          bullets: [
            "60 FPS cross-platform React Native & Expo mobile engineering",
            "Type-safe Next.js, Node.js, PostgreSQL, and Redis backends",
            "Solidity smart contract architecture & ethers.js dApp frontends",
          ],
          links: [
            { label: "GitHub Profile", url: OWNER_PROFILE.github },
            { label: "LinkedIn", url: OWNER_PROFILE.linkedin },
          ],
          imageUrl: "/images/adrian-2.jpg",
        },
      },
    ];

    for (let idx = 0; idx < aboutBlocks.length; idx += 1) {
      const blk = aboutBlocks[idx];
      await client.query(
        `INSERT INTO about_blocks (id, section_key, block_type, title, content_json, display_order, visible, status, updated_at)
         VALUES ($1, $2, $3, $4, $5::jsonb, $6, TRUE, 'published', $7)`,
        [blk.id, blk.sectionKey, blk.blockType, blk.title, JSON.stringify(blk.content), idx, now]
      );
    }

    // Experiences
    for (let idx = 0; idx < EXPERIENCE_ITEMS.length; idx += 1) {
      const exp = EXPERIENCE_ITEMS[idx];
      const [startDate, rawEnd] = String(exp.period || "").split(/[–-]/).map((s) => s.trim());
      const isCurrent = /present/i.test(rawEnd || "");
      await client.query(
        `INSERT INTO experiences (id, company, job_title, employment_type, start_date, end_date, is_current, location, logo_url, description, responsibilities_json, technologies_json, company_website, display_order, visible, status, updated_at)
         VALUES ($1, $2, $3, 'Full-time', $4, $5, $6, $7, NULL, $8, $9::jsonb, $10::jsonb, NULL, $11, TRUE, 'published', $12)`,
        [
          exp.id,
          exp.company,
          exp.role,
          startDate || "2024",
          isCurrent ? null : rawEnd || "",
          isCurrent,
          exp.location || "",
          exp.highlights[0] || "",
          JSON.stringify(exp.highlights || []),
          JSON.stringify(exp.tags || []),
          idx,
          now,
        ]
      );
    }

    // Education
    for (let idx = 0; idx < EDUCATION_ITEMS.length; idx += 1) {
      const edu = EDUCATION_ITEMS[idx];
      const parts = String(edu.period || "").split(/[–-]/).map((s) => s.trim());
      await client.query(
        `INSERT INTO educations (id, institution, degree, field_of_study, start_year, end_year, grade, description, logo_url, display_order, visible, status, updated_at)
         VALUES ($1, $2, $3, $4, $5, $6, $7, $8, NULL, $9, TRUE, 'published', $10)`,
        [
          edu.id,
          edu.institution,
          edu.degree,
          edu.focus || "",
          parts[0] || "2020",
          parts[1] || parts[0] || "2024",
          edu.grade || "",
          edu.location || "",
          idx,
          now,
        ]
      );
    }

    // Skills
    let skillOrder = 0;
    for (const group of techStack) {
      const category =
        group.category === "Mobile"
          ? "Mobile Development"
          : group.category === "Database"
          ? "Databases"
          : group.category === "Dev Tools"
          ? "Tools"
          : group.category;
      for (const item of group.items) {
        await client.query(
          `INSERT INTO skills (id, name, category, icon, proficiency, show_proficiency, description, display_order, visible, status, updated_at)
           VALUES ($1, $2, $3, NULL, NULL, FALSE, $4, $5, TRUE, 'published', $6)`,
          [
            `skill-${sanitizeSlug(group.category)}-${sanitizeSlug(item)}`,
            item,
            category,
            `${category} stack`,
            skillOrder++,
            now,
          ]
        );
      }
    }

    // Projects (Unified Finder + Safari + Portfolio Showcase)
    const seededProjects = [
      {
        id: "jikeleza",
        slug: "jikeleza",
        name: "Jikeleza",
        shortDescription: "Cross-platform mobile & web mobility platform with live route tracking and real-time booking.",
        detailedDescription:
          "Jikeleza is a cross-platform mobility and commute app engineered with React Native, Expo, and TypeScript. Designed for real-world reliability: live GPS route updates, offline-resilient booking queues, and sub-second screen transitions.",
        category: "Mobile Apps",
        projectStatus: "Shipped",
        logoUrl: "/images/apps/jikeleza/app-icon.png",
        thumbnailUrl: "/images/jikeleza%20cover%20.png",
        coverImageUrl: "/images/jikeleza%20cover%20.png",
        gallery: ["/images/jikeleza%20cover%20.png", "/images/apps/jikeleza/onboarding1.webp"],
        technologies: ["React Native", "Expo", "TypeScript", "Node.js", "PostgreSQL"],
        frameworks: ["React Native", "Expo"],
        languages: ["TypeScript", "SQL"],
        databaseInfo: "PostgreSQL + Redis",
        infrastructure: "WebSockets + REST APIs",
        architectureSummary: "Offline-resilient mutation queue with real-time driver/rider WebSocket state sync.",
        liveUrl: null,
        githubUrl: OWNER_PROFILE.github,
        featured: true,
        showInFinder: true,
        showOnDesktop: false,
        showInListing: true,
        showInSafari: true,
        keyFeatures: [
          "Real-time GPS route updates and driver/rider state synchronization over WebSockets.",
          "Offline-first booking & mutation queue for unreliable mobile network conditions.",
          "Node.js + PostgreSQL backend with role-based trip workflows.",
        ],
        challenges: "Maintaining 60 FPS map interactions during unreliable mobile connectivity.",
        contribution: "Built end-to-end by Sourav Dubey — from mobile UI architecture to backend deployment.",
        technicalHighlights: ["60 FPS gesture transitions", "Offline mutation queue", "Driver/Passenger dual-mode preview"],
        screenshots: ["/images/jikeleza%20cover%20.png", "/images/apps/jikeleza/onboarding1.webp"],
      },
      {
        id: "ek-pehal",
        slug: "ek-pehal",
        name: "Ek Pehal",
        shortDescription: "Civic social platform ('Voice of Nation') connecting citizens with community feeds, polls, and governance impact.",
        detailedDescription:
          "Ek Pehal ('Voice of Nation') is a civic social platform built to connect citizens, community voices, and transparent public initiatives. Features community feeds, trending topics, polls, verified editorial updates, notifications, and gamified civic impact profiles.",
        category: "Mobile Apps",
        projectStatus: "Shipped",
        logoUrl: "/images/apps/swairaj/app-icon.png",
        thumbnailUrl: "/images/ek%20pehal%20cover.png",
        coverImageUrl: "/images/ek%20pehal%20cover.png",
        gallery: ["/images/ek%20pehal%20cover.png", "/images/apps/swairaj/community-banner.webp"],
        technologies: ["React Native", "TypeScript", "Next.js", "Node.js", "PostgreSQL"],
        frameworks: ["React Native", "Next.js"],
        languages: ["TypeScript"],
        databaseInfo: "PostgreSQL",
        infrastructure: "REST APIs + Mobile Preview",
        architectureSummary: "Interactive civic feed, trending topics, polls, and impact leaderboards across mobile and web.",
        liveUrl: null,
        githubUrl: OWNER_PROFILE.github,
        featured: true,
        showInFinder: true,
        showOnDesktop: false,
        showInListing: true,
        showInSafari: true,
        keyFeatures: [
          "Interactive civic feed, trending topics, community polls, and impact leaderboards.",
          "Role-aware onboarding, push notifications, and real-time search across mobile and web.",
        ],
        challenges: "Multi-device civic engagement workflows and smooth feed pagination.",
        contribution: "Full-stack and React Native mobile engineering.",
        technicalHighlights: ["Interactive civic emulator", "Impact point leaderboards"],
        screenshots: ["/images/ek%20pehal%20cover.png", "/images/apps/swairaj/community-banner.webp"],
      },
      {
        id: "faceonn",
        slug: "faceonn",
        name: "Faceonn",
        shortDescription: "HD video conferencing & virtual meeting platform at faceonn.com with scheduling, host controls, and live rooms.",
        detailedDescription:
          "Faceonn (https://faceonn.com) is a full-stack video conferencing and virtual meeting platform built with React, TypeScript, WebRTC, and Node.js. Includes instant & scheduled meetings, persistent room links, screen sharing, waiting rooms, passcodes, and an enterprise admin control center. Demo credentials: demo@gmail.com / demo@123.",
        category: "Full Stack",
        projectStatus: "Shipped",
        logoUrl: "/images/apps/faceonn/app-icon.png",
        thumbnailUrl: "/images/faceonn%20cover.png.png",
        coverImageUrl: "/images/faceonn%20cover.png.png",
        gallery: ["/images/faceonn%20cover.png.png", "/images/apps/faceonn/preview.jpg"],
        technologies: ["React", "TypeScript", "WebRTC", "Node.js", "PostgreSQL", "Docker"],
        frameworks: ["React", "Express"],
        languages: ["TypeScript", "SQL"],
        databaseInfo: "PostgreSQL",
        infrastructure: "WebRTC SFU + Node.js + Docker",
        architectureSummary: "Multi-party WebRTC rooms with scheduling, host moderation, and enterprise admin telemetry.",
        liveUrl: "https://faceonn.com",
        githubUrl: OWNER_PROFILE.github,
        featured: true,
        showInFinder: true,
        showOnDesktop: false,
        showInListing: true,
        showInSafari: true,
        keyFeatures: [
          "Real-time multi-party HD video/audio rooms, screen sharing, and live chat powered by WebRTC.",
          "Meeting scheduling, persistent room links, waiting rooms, passcodes, and host session controls.",
          "Working demo login at faceonn.com — Email: demo@gmail.com | Password: demo@123.",
        ],
        challenges: "Low-latency WebRTC room lifecycle and backend-authoritative host controls.",
        contribution: "Full-stack architecture, UI/UX, scheduling, auth, and admin control center.",
        technicalHighlights: ["WebRTC SFU rooms", "Enterprise admin dashboard", "Live demo account"],
        screenshots: ["/images/faceonn%20cover.png.png", "/images/apps/faceonn/preview.jpg"],
      },
    ];

    for (let idx = 0; idx < seededProjects.length; idx += 1) {
      const p = seededProjects[idx];
      await client.query(
        `INSERT INTO projects (
          id, slug, name, short_description, detailed_description, category, project_status,
          logo_url, thumbnail_url, cover_image_url, gallery_json, technologies_json, frameworks_json,
          languages_json, database_info, infrastructure, architecture_summary, live_url, github_url,
          play_store_url, app_store_url, demo_url, docs_url, featured, show_in_finder, show_on_desktop,
          show_in_listing, show_in_safari, key_features_json, challenges, contribution, technical_highlights_json,
          screenshots_json, video_url, display_order, visible, status, updated_at
        ) VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9, $10, $11::jsonb, $12::jsonb, $13::jsonb, $14::jsonb, $15, $16, $17, $18, $19, NULL, NULL, NULL, $20, $21, $22, $23, $24, $25, $26::jsonb, $27, $28, $29::jsonb, $30::jsonb, NULL, $31, TRUE, 'published', $32)`,
        [
          p.id,
          p.slug,
          p.name,
          p.shortDescription,
          p.detailedDescription,
          p.category,
          p.projectStatus,
          p.logoUrl || null,
          p.thumbnailUrl || null,
          p.coverImageUrl || null,
          JSON.stringify(p.gallery || []),
          JSON.stringify(p.technologies || []),
          JSON.stringify(p.frameworks || []),
          JSON.stringify(p.languages || []),
          p.databaseInfo || "",
          p.infrastructure || "",
          p.architectureSummary || "",
          p.liveUrl,
          p.githubUrl,
          p.docsUrl || null,
          p.featured,
          p.showInFinder,
          p.showOnDesktop,
          p.showInListing,
          p.showInSafari,
          JSON.stringify(p.keyFeatures || []),
          p.challenges || "",
          p.contribution || "",
          JSON.stringify(p.technicalHighlights || []),
          JSON.stringify(p.screenshots || []),
          idx,
          now,
        ]
      );
    }

    // Seed initial Resume from public/files/resume.pdf into managed storage
    const publicResumePath = path.join(config.projectRoot, "public", "files", "resume.pdf");
    if (fs.existsSync(publicResumePath)) {
      const buf = fs.readFileSync(publicResumePath);
      const storageKey = "resumes/initial-sourav-dubey-resume.pdf";
      const destPath = path.join(config.uploadDir, storageKey);
      fs.mkdirSync(path.dirname(destPath), { recursive: true });
      fs.writeFileSync(destPath, buf);
      const hash = sha256Hex(buf);
      await client.query(
        `INSERT INTO resumes (
          id, original_filename, display_name, version_label, mime_type, file_size,
          storage_key, public_url, sha256, notes, is_active, state, uploaded_by, created_at, updated_at
        ) VALUES ($1, $2, $3, $4, 'application/pdf', $5, $6, '/api/public/resume/file', $7, $8, TRUE, 'published', 'system-seed', $9, $9)`,
        [
          "resume-v1",
          "resume.pdf",
          "Sourav_Dubey_Resume.pdf",
          "v1.0.0",
          buf.length,
          storageKey,
          hash,
          "Initial portfolio resume seeded from repository.",
          now,
        ]
      );
    }

    // Seed Finder Folders & Documents
    const rootFolders = [
      ["folder-work", "projects", null, "Projects", "work", "/icons/work.svg", 0, true, false, null],
      ["folder-about", "about-me", null, "About Me", "about", "/icons/info.svg", 1, true, false, null],
      ["folder-resume", "resume", null, "Resume", "resume", "/icons/file.svg", 2, true, false, null],
      ["folder-trash", "archive", null, "Archive", "trash", "/icons/trash.svg", 3, true, false, null],
    ];
    for (const f of rootFolders) {
      await client.query(
        `INSERT INTO finder_folders (id, slug, parent_id, name, location_type, icon, display_order, visible, is_system, is_locked, project_id, updated_at)
         VALUES ($1, $2, $3, $4, $5, $6, $7, TRUE, $8, $9, $10, $11)`,
        [...f, now]
      );
    }
    await seedLockedFolderIntoClient(client, config, now, env);

    const insertDocSql = `INSERT INTO finder_documents (
      id, slug, folder_id, name, file_type, subtitle, draft_content, published_content,
      mime_type, storage_key, url_href, internal_url, image_url, metadata_json,
      display_order, visible, status, updated_at
    ) VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9, NULL, $10, $11, $12, $13::jsonb, $14, TRUE, 'published', $15)`;

    const aboutContent = (aboutTxt?.description || []).join("\n\n");
    await client.query(insertDocSql, [
      "doc-about-portrait",
      "sourav-portrait-png",
      "folder-about",
      "sourav-portrait.png",
      "img",
      "",
      "",
      "",
      "image/jpeg",
      null,
      null,
      "/images/profile.png",
      JSON.stringify({ position: "top-10 left-5" }),
      0,
      now,
    ]);
    await client.query(insertDocSql, [
      "doc-about-workspace",
      "workspace-png",
      "folder-about",
      "workspace.png",
      "img",
      "",
      "",
      "",
      "image/jpeg",
      null,
      null,
      "/images/adrian-2.jpg",
      JSON.stringify({ position: "top-28 right-72" }),
      1,
      now,
    ]);
    await client.query(insertDocSql, [
      "doc-about-txt",
      "about-sourav-txt",
      "folder-about",
      "about-sourav.txt",
      "txt",
      aboutTxt?.subtitle || `${OWNER_PROFILE.name} — ${OWNER_PROFILE.role}`,
      aboutContent,
      aboutContent,
      "text/plain",
      null,
      null,
      "/images/profile.png",
      JSON.stringify({ position: "top-60 left-5", syncedWithAbout: true }),
      2,
      now,
    ]);

    await client.query(insertDocSql, [
      "doc-resume-pdf",
      "sourav-dubey-resume-pdf",
      "folder-resume",
      "Sourav_Dubey_Resume.pdf",
      "pdf",
      "Active Portfolio Resume",
      "",
      "",
      "application/pdf",
      "/api/public/resume/file",
      "portfolio://resume",
      null,
      JSON.stringify({ syncedWithActiveResume: true }),
      0,
      now,
    ]);

    for (let idx = 0; idx < locations.trash.children.length; idx += 1) {
      const item = locations.trash.children[idx];
      await client.query(insertDocSql, [
        `doc-trash-${item.id}`,
        sanitizeSlug(item.name),
        "folder-trash",
        item.name,
        item.fileType || "img",
        "",
        "",
        "",
        "image/png",
        null,
        null,
        item.imageUrl || null,
        JSON.stringify({ position: item.position || "" }),
        idx,
        now,
      ]);
    }

    for (let pIdx = 0; pIdx < locations.work.children.length; pIdx += 1) {
      const projFolder = locations.work.children[pIdx];
      const matchedProjectId =
        projFolder.name === "Jikeleza"
          ? "jikeleza"
          : projFolder.name === "Ek Pehal"
          ? "ek-pehal"
          : projFolder.name === "Faceonn"
          ? "faceonn"
          : null;
      const folderId = `folder-proj-${matchedProjectId || projFolder.id}`;
      await client.query(
        `INSERT INTO finder_folders (id, slug, parent_id, name, location_type, icon, display_order, visible, is_system, project_id, updated_at)
         VALUES ($1, $2, 'folder-work', $3, 'work', '/images/folder.png', $4, TRUE, FALSE, $5, $6)`,
        [folderId, sanitizeSlug(`project-${projFolder.name}`), projFolder.name, pIdx, matchedProjectId, now]
      );

      const children = projFolder.children || [];
      for (let cIdx = 0; cIdx < children.length; cIdx += 1) {
        const child = children[cIdx];
        const textBody = (child.description || []).join("\n\n");
        await client.query(insertDocSql, [
          `doc-proj-${matchedProjectId || projFolder.id}-${cIdx + 1}`,
          sanitizeSlug(`${projFolder.name}-${child.name}`),
          folderId,
          child.name,
          child.fileType || "txt",
          child.subtitle || "",
          textBody,
          textBody,
          child.fileType === "txt" ? "text/plain" : child.fileType === "img" ? "image/png" : "text/uri-list",
          child.href || null,
          child.internalUrl || null,
          child.imageUrl || null,
          JSON.stringify({
            position: child.position || "",
            ...(child.fileType === "url" && child.icon && child.icon !== "/images/safari.png"
              ? { icon: child.icon }
              : {}),
          }),
          cIdx,
          now,
        ]);
      }
    }

    // Wallpapers & Dynamic Scenes
    const wallpaperLibrary = readJsonIfExists(
      path.join(config.projectRoot, "public", "wallpapers", "wallpapers-library.json"),
      { wallpapers: [] }
    );
    const mergedWallpapers = new Map();
    WALLPAPER_CATALOG.forEach((w) => mergedWallpapers.set(w.id, { ...w }));
    (wallpaperLibrary.wallpapers || []).forEach((w) => {
      if (!w?.id) return;
      mergedWallpapers.set(w.id, { ...(mergedWallpapers.get(w.id) || {}), ...w });
    });

    let wpOrder = 0;
    for (const wp of mergedWallpapers.values()) {
      const isDefault = wp.id === "golden-sunset";
      const lightScene = wp.scenes?.find((s) => s.id === wp.lightSceneId || s.appearance === "light");
      const darkScene = wp.scenes?.find((s) => s.id === wp.darkSceneId || s.appearance === "dark");
      await client.query(
        `INSERT INTO wallpapers (
          id, slug, name, description, category, wallpaper_type, preview_url, desktop_url,
          light_url, dark_url, light_gradient, dark_gradient, solid_color, source_attribution,
          original_storage_key, file_size, resolution_json, is_default, default_mode,
          auto_transition, crossfade_ms, display_order, visible, status, created_at, updated_at
        ) VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9, $10, $11, $12, $13, $14, NULL, 0, $15::jsonb, $16, 'dynamic', TRUE, 2800, $17, TRUE, 'published', $18, $18)`,
        [
          wp.id,
          sanitizeSlug(wp.id),
          wp.name || wp.id,
          wp.description || "",
          wp.category || "Dynamic Desktop",
          wp.type || "image",
          wp.previewSrc || wp.src || lightScene?.src || null,
          wp.src || lightScene?.src || null,
          lightScene?.src || null,
          darkScene?.src || null,
          wp.lightGradient || null,
          wp.darkGradient || null,
          wp.color || null,
          wp.sourceFile || "",
          wp.resolution ? JSON.stringify(wp.resolution) : null,
          isDefault,
          wpOrder++,
          now,
        ]
      );

      if (Array.isArray(wp.scenes)) {
        for (let scIdx = 0; scIdx < wp.scenes.length; scIdx += 1) {
          const sc = wp.scenes[scIdx];
          await client.query(
            `INSERT INTO wallpaper_scenes (id, wallpaper_id, scene_key, label, image_url, start_hour, end_hour, appearance, luma, display_order)
             VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9, $10)`,
            [
              `${wp.id}__${sc.id || scIdx}`,
              wp.id,
              sc.id || `scene-${scIdx}`,
              sc.label || sc.id || `Scene ${scIdx + 1}`,
              sc.src,
              Number.isFinite(Number(sc.startHour)) ? Number(sc.startHour) : 0,
              Number.isFinite(Number(sc.endHour)) ? Number(sc.endHour) : 24,
              sc.appearance === "dark" ? "dark" : "light",
              typeof sc.luma === "number" ? sc.luma : null,
              scIdx,
            ]
          );
        }
      }
    }

    // Dock Applications
    const insertDockSql = `INSERT INTO dock_applications (
      app_id, display_name, icon_url, custom_icon, description, kind,
      visible_in_dock, visible_on_desktop, default_launch, dock_order,
      status_label, rounded_squircle, focus_only_on_reclick, updated_at
    ) VALUES ($1, $2, $3, $4, $5, $6, TRUE, FALSE, FALSE, $7, $8, $9, $10, $11)`;

    for (let idx = 0; idx < DOCK_PRIMARY_APPS.length; idx += 1) {
      const app = DOCK_PRIMARY_APPS[idx];
      await client.query(insertDockSql, [
        app.id,
        app.name,
        app.icon || null,
        app.customIcon || null,
        `${app.name} application`,
        app.kind || "window",
        idx,
        "Installed",
        Boolean(app.roundedSquircle),
        Boolean(app.focusOnlyOnReclick),
        now,
      ]);
    }
    await client.query(insertDockSql, [
      "systemSettings",
      "Settings",
      "/images/settings-dock.png",
      null,
      "macOS System Settings",
      "window",
      DOCK_PRIMARY_APPS.length,
      "System",
      false,
      false,
      now,
    ]);
    await client.query(insertDockSql, [
      "trash",
      "Archive",
      "/images/trash.png",
      null,
      "Portfolio Archive & Legacy Prototypes",
      "trash",
      DOCK_PRIMARY_APPS.length + 1,
      "System",
      false,
      false,
      now,
    ]);

    // Music Tracks & Default Playlist
    const musicLibrary = readJsonIfExists(
      path.join(config.projectRoot, "public", "music", "music-library.json"),
      { songs: [] }
    );
    const seededTrackIds = [];
    const songs = musicLibrary.songs || [];
    for (let idx = 0; idx < songs.length; idx += 1) {
      const song = songs[idx];
      const id = song.id || `track-${idx + 1}`;
      seededTrackIds.push(id);
      await client.query(
        `INSERT INTO music_tracks (
          id, slug, title, artist, album, genre, year, duration, audio_url, cover_url,
          artist_image_url, lyrics_url, storage_key, file_size, mime_type, default_favorite,
          display_order, visible, status, created_at, updated_at
        ) VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9, $10, $11, $12, NULL, 0, 'audio/mpeg', $13, $14, TRUE, 'published', $15, $16)`,
        [
          id,
          sanitizeSlug(id),
          song.title || "Untitled",
          song.artist || "Unknown Artist",
          song.album || "Singles",
          song.genre || "Music",
          song.year || null,
          song.duration || null,
          song.src,
          song.cover || null,
          song.artistImage || null,
          song.lyrics || null,
          Boolean(song.favorite),
          idx,
          song.addedAt || now,
          now,
        ]
      );
    }

    await client.query(
      `INSERT INTO music_playlists (id, name, description, cover_url, track_ids_json, is_default, display_order, visible, updated_at)
       VALUES ($1, $2, $3, $4, $5::jsonb, TRUE, 0, TRUE, $6)`,
      [
        "pl-tahoe-sessions",
        "Tahoe Focus Sessions",
        "Curated ambient & lo-fi tracks featured in Sourav's Portfolio Music app.",
        "/music/covers/midnight-horizon.jpg",
        JSON.stringify(seededTrackIds),
        now,
      ]
    );

    // Safari Favorites & Links
    const safariSeed = [
      { id: "fav-portfolio", title: "Portfolio", url: "portfolio://about", description: "About Sourav Dubey", favicon: "/macbook.png", category: "favorite", accent: "#007aff" },
      { id: "fav-resume", title: "Resume PDF", url: "portfolio://resume", description: "View & download active resume PDF", favicon: "/images/pdf.png", category: "favorite", accent: "#ff3b30" },
      { id: "fav-projects", title: "Projects", url: "portfolio://projects", description: "Browse all portfolio projects", favicon: "/images/folder.png", category: "favorite", accent: "#5856d6" },
      { id: "fav-github", title: "GitHub", url: OWNER_PROFILE.github, description: "Open source repositories", favicon: "/icons/github.svg", category: "github", accent: "#24292f" },
      { id: "fav-linkedin", title: "LinkedIn", url: OWNER_PROFILE.linkedin, description: "Professional profile", favicon: "/icons/linkedin.svg", category: "social", accent: "#0a66c2" },
      { id: "fav-articles", title: "Notes", url: "portfolio://articles", description: "Engineering essays & case studies", favicon: "/images/safari.png", category: "featured", accent: "#34c759" },
      { id: "ref-mdn", title: "MDN Web Docs", url: "https://developer.mozilla.org", description: "Web technology documentation", favicon: "https://developer.mozilla.org/favicon.ico", category: "resource", accent: "#007aff" },
      { id: "ref-react", title: "React Documentation", url: "https://react.dev", description: "Official React 19 docs", favicon: "https://react.dev/favicon.ico", category: "resource", accent: "#0ea5e9" },
    ];
    for (let idx = 0; idx < safariSeed.length; idx += 1) {
      const link = safariSeed[idx];
      await client.query(
        `INSERT INTO safari_links (id, title, url, description, favicon, category, accent, folder_id, display_order, visible, status, updated_at)
         VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9, TRUE, 'published', $10)`,
        [
          link.id,
          link.title,
          link.url,
          link.description,
          link.favicon,
          link.category,
          link.accent,
          link.category === "resource" ? "dev-docs" : "favorites",
          idx,
          now,
        ]
      );
    }

    // Social Links
    for (let idx = 0; idx < socials.length; idx += 1) {
      const s = socials[idx];
      await client.query(
        `INSERT INTO social_links (id, platform, label, url, icon, bg_color, display_order, visible, status, updated_at)
         VALUES ($1, $2, $3, $4, $5, $6, $7, TRUE, 'published', $8)`,
        [`social-${s.id}`, s.text, s.text, s.link, s.icon, s.bg || "#24292f", idx, now]
      );
    }

    await setKv(client, "articles", blogPosts, now);
    await setKv(client, "gallery_items", gallery, now);

    await setKv(
      client,
      "desktop_config",
      {
        welcome: {
          name: "SOURAV DUBEY",
          subtitle: "SOFTWARE ENGINEER · FULL STACK · REACT NATIVE",
          introText: "Interactive macOS Tahoe Portfolio",
          visible: true,
          animationStyle: "cinematic",
        },
        desktopIcons: [
          { id: "mac-hd", label: "Macintosh HD", type: "drive", icon: "/images/macintosh-hd.png", action: "finder-home", visible: true, order: 0 },
          { id: "about-me", label: "About Me", icon: "/images/folder.png", action: "about", visible: true, order: 1 },
          { id: "projects", label: "Projects", icon: "/images/folder.png", action: "projects", visible: true, order: 2 },
          { id: "resume", label: "Resume", icon: "/images/pdf.png", action: "resume", visible: true, order: 3 },
          { id: "contact", label: "Contact", icon: "/images/contact.png", action: "contact", visible: true, order: 4 },
        ],
        menuBar: {
          applicationName: "SouravOS",
          showClock: true,
          showBattery: true,
          showWifi: true,
          showBluetooth: true,
          showFocus: "always",
          showSpotlight: true,
          showControlCenter: true,
          customItems: [],
        },
        widgets: {
          clock: { visible: true, size: "medium", position: "top-left" },
          weather: { visible: true, size: "medium", position: "top-left", city: "Ludhiana, IN", latitude: 30.901, longitude: 75.8573 },
          terminal: { visible: true, size: "medium", position: "bottom-left" },
          music: { visible: true, size: "medium", position: "bottom-right" },
        },
        terminal: {
          promptUsername: "sourav",
          promptHost: "macbook",
          welcomeOutput: "Welcome to my portfolio!",
          welcomeSubtext: "Explore. Learn. Connect.",
          bannerTitle: "Welcome to Sourav's Terminal.",
          helpText: "Type 'help' for commands, 'about' for bio, 'projects' for work, 'skills' for tech stack.",
          demoCommands: ["about", "projects", "skills", "experience", "education", "resume", "contact", "socials"],
        },
      },
      now
    );

    await setKv(
      client,
      "seo_settings",
      {
        pageTitle: "Sourav Dubey",
        metaDescription:
          "Interactive macOS Tahoe-inspired portfolio of Sourav Dubey — Full Stack Developer, React Native Mobile App Developer, and Blockchain Engineer.",
        canonicalUrl: OWNER_PROFILE.website,
        ogTitle: "Sourav Dubey — Full Stack, Mobile & Blockchain Portfolio",
        ogDescription:
          "Explore Sourav Dubey's interactive macOS portfolio with live Finder documents, mobile app emulators, Safari browser, and resume.",
        ogImage: "/images/Golden Coastal Sunset Bridge.png",
        twitterImage: "/images/Golden Coastal Sunset Bridge.png",
        favicon: "/macbook.png",
        siteName: "Sourav Dubey",
        robotsIndex: true,
        robotsFollow: true,
        projectMetadata: {},
      },
      now
    );

    await setKv(
      client,
      "appearance_settings",
      {
        defaultAppearance: "auto",
        defaultWallpaperId: "golden-sunset",
        defaultWallpaperMode: "dynamic",
        defaultAccentColor: "blue",
        defaultHighlightColor: "accent",
        defaultDesktopTheme: "tahoe-glass",
        wallpaperTinting: true,
        reduceMotion: false,
        dockSize: 44,
        dockMagnification: true,
        dockMagnificationSize: 1.36,
        dockPosition: "bottom",
        dockAutoHide: false,
        dockShowRecents: true,
        desktopIconSize: "medium",
        doubleClickWallpaper: "none",
        showStartupAnimation: true,
        startupSound: false,
        lockScreenMessage: "Portfolio of Sourav Dubey — Software Engineer, Full Stack & React Native",
      },
      now
    );

    await setKv(
      client,
      "recruiter_mode",
      buildDefaultRecruiterModeConfig({
        projects: seededProjects,
      }),
      now
    );

    await setKv(
      client,
      "portfolio_moments",
      buildDefaultPortfolioMomentsConfig(),
      now
    );

    await setKv(
      client,
      "launchpad_config",
      buildDefaultLaunchpadConfig(),
      now
    );

    const payload = await compilePayloadFn(client, { mode: "published" });
    await client.query(
      `INSERT INTO cms_snapshots (id, scope, state, version, payload_json, published_by, created_at)
       VALUES ($1, 'portfolio', 'published', 1, $2::jsonb, 'system-seed', $3)`,
      ["snap-portfolio-pub-1", JSON.stringify(payload), now]
    );
  });
}

async function ensureThreeProjectsPortfolio(db, compilePayloadFn, now) {
  const legacyRows = await queryOne(
    db,
    "SELECT id FROM projects WHERE id IN ('chainvault', 'ai-resume-analyzer', 'myastalife', 'swairaj') LIMIT 1"
  );
  const faceonnRow = await queryOne(
    db,
    "SELECT cover_image_url FROM projects WHERE id = 'faceonn'"
  );
  const needsSync =
    Boolean(legacyRows) ||
    faceonnRow?.cover_image_url !== "/images/faceonn%20cover.png.png";
  if (!needsSync) return;

  await runInTransaction(db, async (client) => {
    await client.query(
      "DELETE FROM projects WHERE id IN ('chainvault', 'ai-resume-analyzer', 'myastalife', 'swairaj')"
    );
    await client.query(
      "DELETE FROM finder_documents WHERE folder_id IN ('folder-proj-chainvault', 'folder-proj-ai-resume-analyzer')"
    );
    await client.query(
      "DELETE FROM finder_folders WHERE id IN ('folder-proj-chainvault', 'folder-proj-ai-resume-analyzer')"
    );

    await client.query(
      `UPDATE projects SET
        thumbnail_url = '/images/jikeleza%20cover%20.png',
        cover_image_url = '/images/jikeleza%20cover%20.png',
        gallery_json = '["/images/jikeleza%20cover%20.png","/images/apps/jikeleza/onboarding1.webp"]'::jsonb,
        screenshots_json = '["/images/jikeleza%20cover%20.png","/images/apps/jikeleza/onboarding1.webp"]'::jsonb,
        display_order = 0,
        featured = TRUE,
        show_in_finder = TRUE,
        updated_at = $1
      WHERE id = 'jikeleza'`,
      [now]
    );

    await client.query(
      `UPDATE projects SET
        name = 'Ek Pehal',
        short_description = 'Civic social platform (''Voice of Nation'') connecting citizens with community feeds, polls, and governance impact.',
        detailed_description = 'Ek Pehal (''Voice of Nation'') is a civic social platform built to connect citizens, community voices, and transparent public initiatives. Features community feeds, trending topics, polls, verified editorial updates, notifications, and gamified civic impact profiles.',
        category = 'Mobile Apps',
        logo_url = '/images/apps/swairaj/app-icon.png',
        thumbnail_url = '/images/ek%20pehal%20cover.png',
        cover_image_url = '/images/ek%20pehal%20cover.png',
        gallery_json = '["/images/ek%20pehal%20cover.png","/images/apps/swairaj/community-banner.webp"]'::jsonb,
        technologies_json = '["React Native","TypeScript","Next.js","Node.js","PostgreSQL"]'::jsonb,
        frameworks_json = '["React Native","Next.js"]'::jsonb,
        languages_json = '["TypeScript"]'::jsonb,
        screenshots_json = '["/images/ek%20pehal%20cover.png","/images/apps/swairaj/community-banner.webp"]'::jsonb,
        display_order = 1,
        featured = TRUE,
        show_in_finder = TRUE,
        updated_at = $1
      WHERE id = 'ek-pehal'`,
      [now]
    );

    await client.query(
      `UPDATE projects SET
        thumbnail_url = '/images/faceonn%20cover.png.png',
        cover_image_url = '/images/faceonn%20cover.png.png',
        gallery_json = '["/images/faceonn%20cover.png.png","/images/apps/faceonn/preview.jpg"]'::jsonb,
        screenshots_json = '["/images/faceonn%20cover.png.png","/images/apps/faceonn/preview.jpg"]'::jsonb,
        display_order = 2,
        featured = TRUE,
        show_in_finder = TRUE,
        updated_at = $1
      WHERE id = 'faceonn'`,
      [now]
    );

    // Sync Finder folders & documents for Jikeleza, Ek Pehal, Faceonn
    for (let pIdx = 0; pIdx < locations.work.children.length; pIdx += 1) {
      const projFolder = locations.work.children[pIdx];
      const matchedProjectId =
        projFolder.name === "Jikeleza"
          ? "jikeleza"
          : projFolder.name === "Ek Pehal"
          ? "ek-pehal"
          : projFolder.name === "Faceonn"
          ? "faceonn"
          : null;
      if (!matchedProjectId) continue;
      const folderId = `folder-proj-${matchedProjectId}`;
      await client.query(
        `INSERT INTO finder_folders (id, slug, parent_id, name, location_type, icon, display_order, visible, is_system, project_id, updated_at)
         VALUES ($1, $2, 'folder-work', $3, 'work', '/images/folder.png', $4, TRUE, FALSE, $5, $6)
         ON CONFLICT (id) DO UPDATE SET name = EXCLUDED.name, display_order = EXCLUDED.display_order, visible = TRUE, updated_at = EXCLUDED.updated_at`,
        [folderId, sanitizeSlug(`project-${projFolder.name}`), projFolder.name, pIdx, matchedProjectId, now]
      );

      await client.query("DELETE FROM finder_documents WHERE folder_id = $1", [folderId]);

      const children = projFolder.children || [];
      for (let cIdx = 0; cIdx < children.length; cIdx += 1) {
        const child = children[cIdx];
        const textBody = (child.description || []).join("\n\n");
        await client.query(
          `INSERT INTO finder_documents (
            id, slug, folder_id, name, file_type, subtitle, draft_content, published_content,
            mime_type, storage_key, url_href, internal_url, image_url, metadata_json,
            display_order, visible, status, updated_at
          ) VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9, NULL, $10, $11, $12, $13::jsonb, $14, TRUE, 'published', $15)`,
          [
            `doc-proj-${matchedProjectId}-${cIdx + 1}`,
            sanitizeSlug(`${projFolder.name}-${child.name}`),
            folderId,
            child.name,
            child.fileType || "txt",
            child.subtitle || "",
            textBody,
            textBody,
            child.fileType === "txt" ? "text/plain" : child.fileType === "img" ? "image/png" : "text/uri-list",
            child.href || null,
            child.internalUrl || null,
            child.imageUrl || null,
            JSON.stringify({
              position: child.position || "",
              ...(child.fileType === "url" && child.icon && child.icon !== "/images/safari.png"
                ? { icon: child.icon }
                : {}),
            }),
            cIdx,
            now,
          ]
        );
      }
    }

    await setKv(client, "gallery_items", gallery, now);

    const prevSnap = await queryOne(
      client,
      `SELECT version FROM cms_snapshots WHERE scope = 'portfolio' AND state = 'published' ORDER BY version DESC LIMIT 1`
    );
    const nextVersion = (prevSnap?.version || 0) + 1;
    const payload = await compilePayloadFn(client, { mode: "published" });
    await client.query(
      `INSERT INTO cms_snapshots (id, scope, state, version, payload_json, published_by, created_at)
       VALUES ($1, 'portfolio', 'published', $2, $3::jsonb, 'system-sync', $4)`,
      [`snap-portfolio-pub-${nextVersion}`, nextVersion, JSON.stringify(payload), now]
    );
  });
}

async function ensureDockLayoutSynced(db, compilePayloadFn, now) {
  const legacyDock = await queryOne(
    db,
    "SELECT app_id FROM dock_applications WHERE app_id IN ('vscode', 'notion', 'youtube') LIMIT 1"
  );
  if (!legacyDock) return;

  await runInTransaction(db, async (client) => {
    await client.query(
      "DELETE FROM dock_applications WHERE app_id IN ('vscode', 'notion', 'youtube')"
    );

    const insertDockSql = `INSERT INTO dock_applications (
      app_id, display_name, icon_url, custom_icon, description, kind,
      visible_in_dock, visible_on_desktop, default_launch, dock_order,
      status_label, rounded_squircle, focus_only_on_reclick, updated_at
    ) VALUES ($1, $2, $3, $4, $5, $6, TRUE, FALSE, FALSE, $7, $8, $9, $10, $11)
    ON CONFLICT (app_id) DO UPDATE SET
      display_name = EXCLUDED.display_name,
      icon_url = EXCLUDED.icon_url,
      custom_icon = EXCLUDED.custom_icon,
      kind = EXCLUDED.kind,
      visible_in_dock = TRUE,
      dock_order = EXCLUDED.dock_order,
      rounded_squircle = EXCLUDED.rounded_squircle,
      focus_only_on_reclick = EXCLUDED.focus_only_on_reclick,
      updated_at = EXCLUDED.updated_at`;

    for (let idx = 0; idx < DOCK_PRIMARY_APPS.length; idx += 1) {
      const app = DOCK_PRIMARY_APPS[idx];
      await client.query(insertDockSql, [
        app.id,
        app.name,
        app.icon || null,
        app.customIcon || null,
        `${app.name} application`,
        app.kind || "window",
        idx,
        "Installed",
        Boolean(app.roundedSquircle),
        Boolean(app.focusOnlyOnReclick),
        now,
      ]);
    }

    await client.query(
      `UPDATE dock_applications SET dock_order = $1, updated_at = $2 WHERE app_id = 'systemSettings'`,
      [DOCK_PRIMARY_APPS.length, now]
    );
    await client.query(
      `UPDATE dock_applications SET dock_order = $1, updated_at = $2 WHERE app_id = 'trash'`,
      [DOCK_PRIMARY_APPS.length + 1, now]
    );

    const prevSnap = await queryOne(
      client,
      `SELECT version FROM cms_snapshots WHERE scope = 'portfolio' AND state = 'published' ORDER BY version DESC LIMIT 1`
    );
    const nextVersion = (prevSnap?.version || 0) + 1;
    const payload = await compilePayloadFn(client, { mode: "published" });
    await client.query(
      `INSERT INTO cms_snapshots (id, scope, state, version, payload_json, published_by, created_at)
       VALUES ($1, 'portfolio', 'published', $2, $3::jsonb, 'system-sync', $4)`,
      [`snap-portfolio-pub-${nextVersion}`, nextVersion, JSON.stringify(payload), now]
    );
  });
}

async function ensureResumeProfileSynced(db, compilePayloadFn, now) {
  const existingProfile = await queryOne(
    db,
    "SELECT value_json FROM cms_kv WHERE key = 'personal_profile'"
  );
  const p = existingProfile?.value_json || {};
  const needsSync =
    p.email === "souravdubey.dev@gmail.com" ||
    p.website === "https://souravdubey.dev" ||
    p.profileAvatar === "/images/adrian.jpg";
  if (!needsSync) return;

  await runInTransaction(db, async (client) => {
    const aboutTxt = locations.about.children.find((c) => c.fileType === "txt");
    const aboutContent = (aboutTxt?.description || []).join("\n\n");

    await setKv(
      client,
      "personal_profile",
      {
        ...p,
        fullName: OWNER_PROFILE.name,
        professionalTitle: OWNER_PROFILE.role,
        shortHeadline: "Software Engineer · Full Stack & React Native",
        description:
          "Software Engineer at Nature Forever Sciences Pvt. Ltd. based in Ludhiana, Punjab, India.",
        shortIntroduction: aboutTxt?.description?.[0] || p.shortIntroduction || "",
        fullBiography: aboutContent || p.fullBiography || "",
        location: OWNER_PROFILE.location,
        timezone: OWNER_PROFILE.timezone,
        profileImage: "/images/profile.png",
        profileAvatar: "/images/profile.png",
        currentProfessionalStatus: OWNER_PROFILE.availability,
        email: OWNER_PROFILE.email,
        phone: OWNER_PROFILE.phone,
        website: OWNER_PROFILE.website,
        showEmailPublic: true,
        showPhonePublic: true,
        hero: {
          ...(p.hero || {}),
          mainNameText: "SOURAV DUBEY",
          subtitle: "SOFTWARE ENGINEER · FULL STACK · REACT NATIVE",
          professionLabels: [...OWNER_PROFILE.roles],
        },
      },
      now
    );

    const existingAbout = await queryOne(
      client,
      "SELECT value_json FROM cms_kv WHERE key = 'about_meta'"
    );
    await setKv(
      client,
      "about_meta",
      {
        ...(existingAbout?.value_json || {}),
        sectionTitle: "About Sourav Dubey",
        shortIntroduction: aboutTxt?.description?.[0] || "",
        detailedBiography: aboutContent,
        careerJourney:
          "Graduated with a B.Tech in CSE from Guru Nanak Dev Engineering College (CGPA 8.07), worked as a Web Developer at ToXsl Technologies, and now builds production web, mobile, and Web3 apps as a Software Engineer at Nature Forever Sciences Pvt. Ltd.",
        educationSummary:
          "B.Tech in Computer Science and Engineering · Guru Nanak Dev Engineering College (CGPA: 8.07)",
        achievements: [
          "Global Rank 805 / 29,608 in LeetCode Bi-Weekly Contest 112",
          "Contest rating of 1657 (Max) & 800+ LeetCode questions solved",
          "Specialist at Code Studio (Code360)",
        ],
      },
      now
    );

    await client.query("DELETE FROM experiences");
    for (let idx = 0; idx < EXPERIENCE_ITEMS.length; idx += 1) {
      const exp = EXPERIENCE_ITEMS[idx];
      const [startDate, rawEnd] = String(exp.period || "").split(/[–-]/).map((s) => s.trim());
      const isCurrent = /present/i.test(rawEnd || "");
      await client.query(
        `INSERT INTO experiences (id, company, job_title, employment_type, start_date, end_date, is_current, location, logo_url, description, responsibilities_json, technologies_json, company_website, display_order, visible, status, updated_at)
         VALUES ($1, $2, $3, 'Full-time', $4, $5, $6, $7, NULL, $8, $9::jsonb, $10::jsonb, NULL, $11, TRUE, 'published', $12)`,
        [
          exp.id,
          exp.company,
          exp.role,
          startDate || "2024",
          isCurrent ? null : rawEnd || "",
          isCurrent,
          exp.location || "",
          exp.highlights[0] || "",
          JSON.stringify(exp.highlights || []),
          JSON.stringify(exp.tags || []),
          idx,
          now,
        ]
      );
    }

    await client.query("DELETE FROM educations");
    for (let idx = 0; idx < EDUCATION_ITEMS.length; idx += 1) {
      const edu = EDUCATION_ITEMS[idx];
      const parts = String(edu.period || "").split(/[–-]/).map((s) => s.trim());
      await client.query(
        `INSERT INTO educations (id, institution, degree, field_of_study, start_year, end_year, grade, description, logo_url, display_order, visible, status, updated_at)
         VALUES ($1, $2, $3, $4, $5, $6, $7, $8, NULL, $9, TRUE, 'published', $10)`,
        [
          edu.id,
          edu.institution,
          edu.degree,
          edu.focus || "",
          parts[0] || "2020",
          parts[1] || parts[0] || "2024",
          edu.grade || "",
          edu.location || "",
          idx,
          now,
        ]
      );
    }

    await client.query("DELETE FROM skills");
    let skillOrder = 0;
    for (const group of techStack) {
      for (const item of group.items) {
        await client.query(
          `INSERT INTO skills (id, name, category, icon, proficiency, show_proficiency, description, display_order, visible, status, updated_at)
           VALUES ($1, $2, $3, NULL, NULL, FALSE, $4, $5, TRUE, 'published', $6)`,
          [
            `skill-${sanitizeSlug(group.category)}-${sanitizeSlug(item)}`,
            item,
            group.category,
            `${group.category} stack`,
            skillOrder++,
            now,
          ]
        );
      }
    }

    await client.query("DELETE FROM social_links");
    for (let idx = 0; idx < socials.length; idx += 1) {
      const s = socials[idx];
      await client.query(
        `INSERT INTO social_links (id, platform, label, url, icon, bg_color, display_order, visible, status, updated_at)
         VALUES ($1, $2, $3, $4, $5, $6, $7, TRUE, 'published', $8)`,
        [`social-${s.id}`, s.text, s.text, s.link, s.icon, s.bg || "#24292f", idx, now]
      );
    }

    await client.query(
      `UPDATE safari_links SET url = $1, updated_at = $2 WHERE id = 'fav-github'`,
      [OWNER_PROFILE.github, now]
    );
    await client.query(
      `UPDATE safari_links SET url = $1, updated_at = $2 WHERE id = 'fav-linkedin'`,
      [OWNER_PROFILE.linkedin, now]
    );
    await client.query(
      `UPDATE projects SET github_url = $1, updated_at = $2 WHERE github_url LIKE '%github.com/souravdubey%'`,
      [OWNER_PROFILE.github, now]
    );
    await client.query(
      `UPDATE projects SET live_url = $1, updated_at = $2 WHERE id = 'ek-pehal' AND (live_url IS NULL OR live_url = '')`,
      ["https://apps.apple.com/in/app/ek-pehal/id6781161002", now]
    );
    await client.query(
      `UPDATE finder_documents SET image_url = '/images/profile.png', updated_at = $1 WHERE id = 'doc-about-portrait'`,
      [now]
    );
    await client.query(
      `UPDATE finder_documents SET subtitle = $1, draft_content = $2, published_content = $2, image_url = '/images/profile.png', updated_at = $3 WHERE id = 'doc-about-txt'`,
      [aboutTxt?.subtitle || `${OWNER_PROFILE.name} — ${OWNER_PROFILE.role}`, aboutContent, now]
    );

    const existingSeo = await queryOne(
      client,
      "SELECT value_json FROM cms_kv WHERE key = 'seo_settings'"
    );
    if (existingSeo?.value_json) {
      await setKv(
        client,
        "seo_settings",
        {
          ...existingSeo.value_json,
          canonicalUrl: OWNER_PROFILE.website,
        },
        now
      );
    }

    await setKv(client, "articles", blogPosts, now);

    const prevSnap = await queryOne(
      client,
      `SELECT version FROM cms_snapshots WHERE scope = 'portfolio' AND state = 'published' ORDER BY version DESC LIMIT 1`
    );
    const nextVersion = (prevSnap?.version || 0) + 1;
    const payload = await compilePayloadFn(client, { mode: "published" });
    await client.query(
      `INSERT INTO cms_snapshots (id, scope, state, version, payload_json, published_by, created_at)
       VALUES ($1, 'portfolio', 'published', $2, $3::jsonb, 'system-sync', $4)`,
      [`snap-portfolio-pub-${nextVersion}`, nextVersion, JSON.stringify(payload), now]
    );
  });
}

async function ensurePortfolioMomentsSeeded(db, compilePayloadFn, now) {
  const existing = await queryOne(
    db,
    "SELECT key FROM cms_kv WHERE key = 'portfolio_moments'"
  );
  if (existing) return;

  await runInTransaction(db, async (client) => {
    const again = await queryOne(
      client,
      "SELECT key FROM cms_kv WHERE key = 'portfolio_moments'"
    );
    if (again) return;
    await setKv(client, "portfolio_moments", buildDefaultPortfolioMomentsConfig(), now);

    const prevSnap = await queryOne(
      client,
      `SELECT version FROM cms_snapshots WHERE scope = 'portfolio' AND state = 'published' ORDER BY version DESC LIMIT 1`
    );
    const nextVersion = (prevSnap?.version || 0) + 1;
    const payload = await compilePayloadFn(client, { mode: "published" });
    await client.query(
      `INSERT INTO cms_snapshots (id, scope, state, version, payload_json, published_by, created_at)
       VALUES ($1, 'portfolio', 'published', $2, $3::jsonb, 'system-sync', $4)`,
      [`snap-portfolio-pub-${nextVersion}`, nextVersion, JSON.stringify(payload), now]
    );
  });
}

async function ensureLaunchpadSynced(db, compilePayloadFn, now) {
  const existingLaunchpadDock = await queryOne(
    db,
    "SELECT app_id FROM dock_applications WHERE app_id = 'launchpad'"
  );
  const existingLaunchpadCfg = await queryOne(
    db,
    "SELECT key FROM cms_kv WHERE key = 'launchpad_config'"
  );
  if (existingLaunchpadDock && existingLaunchpadCfg) return;

  await runInTransaction(db, async (client) => {
    const againDock = await queryOne(
      client,
      "SELECT app_id FROM dock_applications WHERE app_id = 'launchpad'"
    );
    if (!againDock) {
      await client.query(
        `UPDATE dock_applications SET dock_order = dock_order + 1 WHERE dock_order >= 1`
      );
      await client.query(
        `INSERT INTO dock_applications (
          app_id, display_name, icon_url, custom_icon, description, kind,
          visible_in_dock, visible_on_desktop, default_launch, dock_order,
          status_label, rounded_squircle, focus_only_on_reclick, updated_at
        ) VALUES ('launchpad', 'Launchpad', NULL, 'launchpad', 'Full-screen application launcher to discover and open apps.', 'overlay', TRUE, FALSE, FALSE, 1, 'System', FALSE, FALSE, $1)
        ON CONFLICT (app_id) DO NOTHING`,
        [now]
      );
    }

    const againCfg = await queryOne(
      client,
      "SELECT key FROM cms_kv WHERE key = 'launchpad_config'"
    );
    if (!againCfg) {
      await setKv(client, "launchpad_config", buildDefaultLaunchpadConfig(), now);
    }

    const prevSnap = await queryOne(
      client,
      `SELECT version FROM cms_snapshots WHERE scope = 'portfolio' AND state = 'published' ORDER BY version DESC LIMIT 1`
    );
    const nextVersion = (prevSnap?.version || 0) + 1;
    const payload = await compilePayloadFn(client, { mode: "published" });
    await client.query(
      `INSERT INTO cms_snapshots (id, scope, state, version, payload_json, published_by, created_at)
       VALUES ($1, 'portfolio', 'published', $2, $3::jsonb, 'system-sync', $4)`,
      [`snap-portfolio-pub-${nextVersion}`, nextVersion, JSON.stringify(payload), now]
    );
  });
}

async function seedLockedFolderIntoClient(client, config, now, env = process.env) {
  const existingFolder = await queryOne(
    client,
    "SELECT id FROM finder_folders WHERE id = 'folder-locked'"
  );
  if (!existingFolder) {
    await client.query(
      `INSERT INTO finder_folders (id, slug, parent_id, name, location_type, icon, display_order, visible, is_system, is_locked, project_id, updated_at)
       VALUES ('folder-locked', 'locked-folder', NULL, 'Locked Folder', 'locked', '/images/folder.png', 4, TRUE, TRUE, TRUE, NULL, $1)
       ON CONFLICT (id) DO NOTHING`,
      [now]
    );
  } else {
    await client.query(
      "UPDATE finder_folders SET is_locked = TRUE WHERE id = 'folder-locked' AND is_locked = FALSE"
    );
  }

  const existingLockCfg = await queryOne(
    client,
    "SELECT key FROM cms_kv WHERE key = 'locked_folder_config'"
  );
  if (!existingLockCfg) {
    const initialPassword = String(env.LOCKED_FOLDER_PASSWORD || "2Quick4u!");
    await setKv(
      client,
      "locked_folder_config",
      {
        enabled: true,
        passwordHash: hashPassword(initialPassword, { minLength: 4 }),
        passwordVersion: 1,
        hint: "",
      },
      now
    );
  }

  // Seed initial documents.pdf only when folder-locked was newly created
  if (!existingFolder) {
    const rootPdf = path.join(config.projectRoot, "documents.pdf");
    const publicPdf = path.join(config.projectRoot, "public", "files", "documents.pdf");
    const sourcePdf = fs.existsSync(rootPdf) ? rootPdf : fs.existsSync(publicPdf) ? publicPdf : null;
    if (sourcePdf) {
      const buf = fs.readFileSync(sourcePdf);
      const storageKey = "locked/initial-documents.pdf";
      const destPath = path.join(config.uploadDir, storageKey);
      fs.mkdirSync(path.dirname(destPath), { recursive: true });
      fs.writeFileSync(destPath, buf);
      const hash = sha256Hex(buf);
      await client.query(
        `INSERT INTO finder_documents (
          id, slug, folder_id, name, file_type, subtitle, draft_content, published_content,
          mime_type, storage_key, url_href, internal_url, image_url, metadata_json,
          display_order, visible, status, updated_at
        ) VALUES ($1, $2, 'folder-locked', $3, 'pdf', $4, '', '', 'application/pdf', $5, $6, NULL, NULL, $7::jsonb, 0, TRUE, 'published', $8)
        ON CONFLICT (id) DO NOTHING`,
        [
          "doc-locked-documents-pdf",
          "documents-pdf",
          "documents.pdf",
          "Protected Document",
          storageKey,
          "/api/public/finder/locked/file/doc-locked-documents-pdf",
          JSON.stringify({ fileSize: buf.length, sha256: hash, isLockedAsset: true }),
          now,
        ]
      );
    }
  }
}

async function ensureLockedFolderSeeded(db, config, compilePayloadFn, now, env = process.env) {
  const existingFolder = await queryOne(
    db,
    "SELECT id, is_locked FROM finder_folders WHERE id = 'folder-locked'"
  );
  const existingCfg = await queryOne(
    db,
    "SELECT key FROM cms_kv WHERE key = 'locked_folder_config'"
  );
  if (existingFolder && existingFolder.is_locked && existingCfg) return;

  await runInTransaction(db, async (client) => {
    await seedLockedFolderIntoClient(client, config, now, env);

    const prevSnap = await queryOne(
      client,
      `SELECT version FROM cms_snapshots WHERE scope = 'portfolio' AND state = 'published' ORDER BY version DESC LIMIT 1`
    );
    const nextVersion = (prevSnap?.version || 0) + 1;
    const payload = await compilePayloadFn(client, { mode: "published" });
    await client.query(
      `INSERT INTO cms_snapshots (id, scope, state, version, payload_json, published_by, created_at)
       VALUES ($1, 'portfolio', 'published', $2, $3::jsonb, 'system-sync', $4)`,
      [`snap-portfolio-pub-${nextVersion}`, nextVersion, JSON.stringify(payload), now]
    );
  });
}
