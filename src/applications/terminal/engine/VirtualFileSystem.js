import { locations, socials, techStack, blogPosts } from "../../../constants/index.js";
import {
  EDUCATION_ITEMS,
  EXPERIENCE_ITEMS,
  OWNER_PROFILE,
} from "../../../constants/systemData.js";
import { getCmsRuntimeData } from "../../../store/cmsRuntimeBridge.js";
import { TERMINAL_LIMITS, TERMINAL_STORAGE_KEYS } from "../config/terminal.config.js";

const IDB_DB_NAME = "sourav_portfolio_terminal";
const IDB_STORE_NAME = "vfs";
const IDB_KEY = "root_tree_v1";

function createDirNode(name, children = {}, opts = {}) {
  const now = opts.mtime || Date.now();
  return {
    type: "dir",
    name,
    permissions: opts.permissions || "rwxr-xr-x",
    owner: opts.owner || "sourav",
    group: opts.group || "staff",
    ctime: opts.ctime || now,
    mtime: now,
    children,
    meta: opts.meta || null,
  };
}

function createFileNode(name, content = "", opts = {}) {
  const now = opts.mtime || Date.now();
  const text = String(content);
  return {
    type: "file",
    name,
    content: text,
    size: text.length,
    permissions: opts.permissions || "rw-r--r--",
    owner: opts.owner || "sourav",
    group: opts.group || "staff",
    executable: Boolean(opts.executable),
    ctime: opts.ctime || now,
    mtime: now,
    meta: opts.meta || null,
  };
}

function formatProjectsFiles(liveLocations = locations, ownerName = OWNER_PROFILE.name) {
  const projectDirs = {};
  for (const project of (liveLocations?.work?.children || []).filter((c) => c.kind === "folder")) {
    const dirSlug = project.name;
    const overviewTxt = (project.children || []).find((c) => c.fileType === "txt" || c.fileType === "md");
    const descLines =
      overviewTxt?.description ||
      (typeof overviewTxt?.content === "string" ? overviewTxt.content.split("\n") : []);
    const readmeContent = [
      `# ${project.name}`,
      "",
      project.summary || "",
      "",
      `## Tech Stack`,
      ...(project.techStack || []).map((t) => `- ${t}`),
      "",
      ...descLines,
      "",
      `Author: ${ownerName}`,
    ].join("\n");

    const pkgJson = JSON.stringify(
      {
        name: project.name.toLowerCase().replace(/\s+/g, "-"),
        version: "1.0.0",
        private: true,
        description: project.summary || "",
        author: ownerName,
        scripts: {
          dev: "vite",
          build: "vite build",
          lint: "eslint .",
        },
        dependencies: Object.fromEntries(
          (project.techStack || []).map((t) => [
            t.toLowerCase().replace(/[^a-z0-9-]/g, "-"),
            "latest",
          ])
        ),
      },
      null,
      2
    );

    const srcChildren = {};
    if (project.name === "Jikeleza") {
      srcChildren["App.tsx"] = createFileNode(
        "App.tsx",
        `// Jikeleza Mobile Entry\nimport React from 'react';\n\nexport default function JikelezaApp() {\n  return "Jikeleza Mobility — React Native & Expo";\n}\n`
      );
      srcChildren["routeSync.ts"] = createFileNode(
        "routeSync.ts",
        `// Offline-first booking & live GPS sync queue\nexport const SYNC_INTERVAL_MS = 1500;\n`
      );
    } else if (project.name === "Ek Pehal") {
      srcChildren["EkPehalFeed.tsx"] = createFileNode(
        "EkPehalFeed.tsx",
        `// Ek Pehal Civic Social Feed\nimport React from 'react';\n\nexport default function EkPehalFeed() {\n  return "Ek Pehal — Voice of Nation";\n}\n`
      );
      srcChildren["civicImpact.ts"] = createFileNode(
        "civicImpact.ts",
        `// Civic engagement polls & impact points\nexport const CIVIC_BADGES = ["Voice", "Community", "Impact"];\n`
      );
    } else if (project.name === "Faceonn") {
      srcChildren["ConferenceRoom.tsx"] = createFileNode(
        "ConferenceRoom.tsx",
        `// Faceonn HD WebRTC Meeting Room\nimport React from 'react';\n\nexport const FACEONN_URL = "https://faceonn.com";\n\nexport default function ConferenceRoom({ roomName }: { roomName: string }) {\n  return \`Faceonn Room: \${roomName}\`;\n}\n`
      );
      srcChildren["webrtcSignaling.ts"] = createFileNode(
        "webrtcSignaling.ts",
        `// Faceonn SFU & meeting lifecycle signaling\nexport const SIGNALING_ENDPOINT = "https://faceonn.com";\n`
      );
    } else {
      srcChildren["index.ts"] = createFileNode(
        "index.ts",
        `// ${project.name} entry module\nexport const PROJECT_NAME = ${JSON.stringify(project.name)};\n`
      );
    }

    const gitState = {
      initialized: true,
      branch: "main",
      branches: {
        main: [
          {
            hash: "a1b2c3d",
            message: `Initial ${project.name} architecture`,
            author: `${OWNER_PROFILE.name} <${OWNER_PROFILE.email}>`,
            timestamp: "2026-11-12T10:30:00.000Z",
            snapshot: { "README.md": readmeContent, "package.json": pkgJson },
          },
        ],
      },
      staged: {},
      remotes: {
        origin: OWNER_PROFILE.github,
      },
    };

    const children = {
      "README.md": createFileNode("README.md", readmeContent, {
        meta: { finderLocation: "work", finderFolderId: project.id },
      }),
      "package.json": createFileNode("package.json", pkgJson),
      src: createDirNode("src", srcChildren),
      ".git": createDirNode(".git", {
        "state.json": createFileNode("state.json", JSON.stringify(gitState, null, 2)),
        HEAD: createFileNode("HEAD", "ref: refs/heads/main\n"),
      }),
    };

    if (project.name === "Faceonn") {
      children["DEMO_CREDENTIALS.txt"] = createFileNode(
        "DEMO_CREDENTIALS.txt",
        `Faceonn Live Demo Credentials\nURL:      https://faceonn.com\nEmail:    demo@gmail.com\nPassword: demo@123\n`
      );
    }

    for (const item of project.children) {
      if (item.fileType === "txt") {
        children[item.name] = createFileNode(
          item.name,
          [item.subtitle, "", ...(item.description || [])].filter(Boolean).join("\n"),
          { meta: { windowAction: "txtfile", payload: item } }
        );
      } else if (item.fileType === "url") {
        const targetHref = item.href || item.internalUrl || "";
        children[item.name] = createFileNode(
          item.name,
          `[InternetShortcut]\nURL=${targetHref}\n`,
          { meta: { href: targetHref } }
        );
      } else if (item.fileType === "img") {
        children[item.name] = createFileNode(
          item.name,
          `[Image asset: ${item.imageUrl}]\n`,
          { meta: { windowAction: "imgfile", payload: item } }
        );
      }
    }

    projectDirs[dirSlug] = createDirNode(dirSlug, children, {
      meta: { finderLocation: "work", finderFolderId: project.id },
    });
  }
  return projectDirs;
}

export function buildInitialVFSTree() {
  const cms = getCmsRuntimeData();
  const profile = cms?.profile;
  const ownerName = profile?.fullName || OWNER_PROFILE.name;
  const ownerRole = profile?.professionalTitle || OWNER_PROFILE.role;
  const ownerLocation = profile?.location || OWNER_PROFILE.location;
  const ownerEmail =
    profile?.showEmailPublic === false ? "" : profile?.email || OWNER_PROFILE.email;
  const ownerWebsite = profile?.website || OWNER_PROFILE.website;
  const ownerVersion = profile?.systemIdentity?.portfolioVersion || OWNER_PROFILE.portfolioVersion;
  const ownerUsername = cms?.desktopConfig?.terminal?.promptUsername || "sourav";

  const liveLocations = cms?.finder?.locations?.work ? cms.finder.locations : locations;
  const liveTechStack = cms?.techStack?.length ? cms.techStack : techStack;
  const liveExp = cms?.experiences?.length ? cms.experiences : EXPERIENCE_ITEMS;
  const liveEdu = cms?.educations?.length ? cms.educations : EDUCATION_ITEMS;
  const liveArticles = cms?.articles?.length ? cms.articles : blogPosts;
  const liveSocials = cms?.socialLinks?.length
    ? cms.socialLinks.map((s) => ({ text: s.label || s.text || s.platform, link: s.url || s.link }))
    : socials;

  const aboutChildren = liveLocations?.about?.children || locations.about.children;
  const aboutTxt = aboutChildren.find((c) => c.fileType === "txt" || c.fileType === "md");
  const aboutContent =
    typeof aboutTxt?.content === "string" && aboutTxt.content.length > 0
      ? aboutTxt.content
      : [aboutTxt?.subtitle || ownerName, "", ...(aboutTxt?.description || [])].join("\n");

  const skillsText = [
    `# Technical Skills — ${ownerName}`,
    "",
    ...liveTechStack.map((group) => `${group.category}: ${(group.items || []).join(", ")}`),
  ].join("\n");

  const experienceText = [
    `# Work Experience — ${ownerName}`,
    "",
    ...liveExp.flatMap((exp) => {
      const title = exp.jobTitle || exp.role;
      const period =
        exp.period ||
        `${exp.startDate || ""}${exp.isCurrent ? " – Present" : exp.endDate ? ` – ${exp.endDate}` : ""}`;
      const bullets = exp.responsibilities || exp.highlights || [];
      const tags = exp.technologies || exp.tags || [];
      return [
        `${title} | ${exp.company} (${period})`,
        `Location: ${exp.location}`,
        ...bullets.map((h) => `  * ${h}`),
        `Tags: ${tags.join(", ")}`,
        "",
      ];
    }),
  ].join("\n");

  const educationText = [
    `# Education — ${ownerName}`,
    "",
    ...liveEdu.flatMap((edu) => {
      const period = edu.period || [edu.startYear, edu.endYear].filter(Boolean).join(" – ");
      const focus = edu.fieldOfStudy || edu.focus || edu.description || "";
      return [
        `${edu.degree}`,
        `${edu.institution}${edu.location ? ` · ${edu.location}` : ""} (${period})`,
        `Focus: ${focus}`,
        "",
      ];
    }),
  ].join("\n");

  const resumeText = [
    `${ownerName} — ${ownerRole}`,
    [ownerLocation, ownerEmail, ownerWebsite].filter(Boolean).join(" | "),
    "",
    experienceText,
    educationText,
    skillsText,
  ].join("\n");

  const zshrcContent = [
    `# ${ownerName}'s macOS Tahoe zsh configuration`,
    'export EDITOR="vim"',
    'export LANG="en_US.UTF-8"',
    `export PORTFOLIO_OWNER="${ownerName}"`,
    `export PORTFOLIO_USER="${ownerUsername}"`,
    "",
    "# Helpful aliases",
    "alias ll='ls -lah'",
    "alias la='ls -A'",
    "alias cls='clear'",
    "alias c='clear'",
    "alias ..='cd ..'",
    "alias ...='cd ../..'",
    "alias g='git'",
    "alias gs='git status'",
  ].join("\n");

  const gitconfigContent = [
    "[user]",
    `\tname = ${OWNER_PROFILE.name}`,
    `\temail = ${OWNER_PROFILE.email}`,
    "[init]",
    "\tdefaultBranch = main",
    "[core]",
    "\teditor = vim",
  ].join("\n");

  const profileContent = [
    "# ~/.profile — SouravOS Portfolio Shell",
    'export PATH="/usr/local/bin:/opt/homebrew/bin:/usr/bin:/bin"',
  ].join("\n");

  const articlesTxt = liveArticles
    .map((p) => `[${p.date}] ${p.title}\n${p.summary}\n${p.link}\n`)
    .join("\n");

  const socialsTxt = liveSocials
    .map((s) => `${s.text}: ${s.link}`)
    .join("\n");

  const projectDirs = formatProjectsFiles(liveLocations, ownerName);

  const aboutDirFiles = {
    "about-sourav.txt": createFileNode("about-sourav.txt", aboutContent, {
      meta: { windowAction: "txtfile", payload: aboutTxt || locations.about.children[2] },
    }),
  };
  for (const doc of aboutChildren) {
    if (doc.fileType === "txt" || doc.fileType === "md" || doc.fileType === "json") {
      const text =
        typeof doc.content === "string" && doc.content.length > 0
          ? doc.content
          : [doc.subtitle || doc.name, "", ...(doc.description || [])].join("\n");
      aboutDirFiles[doc.name] = createFileNode(doc.name, text, {
        meta: { windowAction: "txtfile", payload: doc },
      });
    }
  }

  const appsMap = {};
  for (const appName of [
    "Safari.app",
    "Visual Studio Code.app",
    "Spotify.app",
    "Terminal.app",
    "System Settings.app",
  ]) {
    appsMap[appName] = createDirNode(appName, {
      Contents: createDirNode("Contents", {
        "Info.plist": createFileNode(
          "Info.plist",
          `<?xml version="1.0" encoding="UTF-8"?>\n<plist><dict><key>CFBundleName</key><string>${appName.replace(".app", "")}</string></dict></plist>\n`
        ),
      }),
    });
  }

  return createDirNode("/", {
    Applications: createDirNode("Applications", appsMap),
    System: createDirNode("System", {
      Library: createDirNode("Library", {
        CoreServices: createDirNode("CoreServices", {
          "SystemVersion.plist": createFileNode(
            "SystemVersion.plist",
            `ProductName: macOS Tahoe\nProductVersion: 26.5.2\nPortfolioBuild: ${ownerVersion}\n`
          ),
        }),
      }),
      Applications: createDirNode("Applications", {
        "Finder.app": createDirNode("Finder.app", {}),
      }),
    }),
    Library: createDirNode("Library", {
      Preferences: createDirNode("Preferences", {}),
    }),
    Volumes: createDirNode("Volumes", {
      "Macintosh HD": createDirNode("Macintosh HD", {
        ".metadata_never_index": createFileNode(".metadata_never_index", ""),
      }),
    }),
    Users: createDirNode("Users", {
      sourav: createDirNode("sourav", {
        Desktop: createDirNode("Desktop", {
          "About Me": createDirNode("About Me", aboutDirFiles, {
            meta: { finderLocation: "about", finderFolderId: null },
          }),
          Projects: createDirNode("Projects", structuredCloneFallback(projectDirs), {
            meta: { finderLocation: "work", finderFolderId: null },
          }),
          "Resume.pdf": createFileNode(
            "Resume.pdf",
            `%PDF-1.4\n% ${cms?.activeResume?.originalFilename || "Sourav_Dubey_Resume.pdf"} — Open with \`open Resume.pdf\` or \`resume\`.\n`,
            { meta: { windowAction: "resume" } }
          ),
          Contact: createDirNode(
            "Contact",
            {
              "contact.txt": createFileNode(
                "contact.txt",
                `${ownerEmail ? `Email: ${ownerEmail}\n` : ""}Location: ${ownerLocation}\n${socialsTxt}\n`,
                { meta: { windowAction: "contact" } }
              ),
            },
            { meta: { windowAction: "contact" } }
          ),
        }),
        Documents: createDirNode("Documents", {
          "resume.txt": createFileNode("resume.txt", resumeText),
          "experience.txt": createFileNode("experience.txt", experienceText),
          "skills.txt": createFileNode("skills.txt", skillsText),
          "education.txt": createFileNode("education.txt", educationText),
          "articles.txt": createFileNode("articles.txt", articlesTxt),
          "notes.txt": createFileNode(
            "notes.txt",
            "React & React Native architecture notes\nSolidity smart contract checklist\nGSAP 60fps desktop interactions\n"
          ),
        }),
        Downloads: createDirNode("Downloads", {
          "Sourav_Dubey_Resume.pdf": createFileNode(
            "Sourav_Dubey_Resume.pdf",
            "%PDF-1.4\n% Sourav Dubey Resume\n",
            { meta: { windowAction: "resume" } }
          ),
        }),
        Pictures: createDirNode("Pictures", {
          "sourav-portrait.png": createFileNode(
            "sourav-portrait.png",
            "[Image: /images/profile.png]\n",
            { meta: { windowAction: "imgfile", payload: locations.about.children[0] } }
          ),
          "workspace.png": createFileNode(
            "workspace.png",
            "[Image: /images/adrian-2.jpg]\n",
            { meta: { windowAction: "imgfile", payload: locations.about.children[1] } }
          ),
        }),
        Music: createDirNode("Music", {
          "Better Days.txt": createFileNode(
            "Better Days.txt",
            "Ambient Synth Track — Available in the Desktop Music Widget & Notification Center.\n"
          ),
        }),
        Projects: createDirNode("Projects", projectDirs, {
          meta: { finderLocation: "work", finderFolderId: null },
        }),
        ".zshrc": createFileNode(".zshrc", zshrcContent),
        ".gitconfig": createFileNode(".gitconfig", gitconfigContent),
        ".profile": createFileNode(".profile", profileContent),
      }),
    }),
  });
}

function structuredCloneFallback(obj) {
  return JSON.parse(JSON.stringify(obj));
}

function countNodes(node) {
  if (!node || node.type !== "dir") return 1;
  let total = 1;
  for (const child of Object.values(node.children || {})) {
    total += countNodes(child);
  }
  return total;
}

const PROTECTED_PATHS = new Set([
  "/",
  "/Users",
  "/Users/sourav",
  "/System",
  "/Applications",
  "/Library",
  "/Volumes",
]);

export class VirtualFileSystem {
  constructor(initialTree = null) {
    this.root = initialTree || buildInitialVFSTree();
    this.saveTimer = null;
    this.onChangeListeners = new Set();
  }

  subscribe(fn) {
    this.onChangeListeners.add(fn);
    return () => this.onChangeListeners.delete(fn);
  }

  notifyChange() {
    this.schedulePersist();
    for (const fn of this.onChangeListeners) {
      try {
        fn(this);
      } catch {
        // ignore listener errors
      }
    }
  }

  async loadPersisted() {
    if (typeof window === "undefined") return false;
    try {
      const idbTree = await readFromIndexedDB();
      if (idbTree && idbTree.type === "dir" && idbTree.children?.Users?.children?.sourav) {
        this.root = idbTree;
        return true;
      }
    } catch {
      // Fallback to localStorage
    }

    try {
      const raw = window.localStorage?.getItem(TERMINAL_STORAGE_KEYS.VFS_FALLBACK);
      if (raw) {
        const parsed = JSON.parse(raw);
        if (parsed && parsed.type === "dir" && parsed.children?.Users?.children?.sourav) {
          this.root = parsed;
          return true;
        }
      }
    } catch {
      // Ignore
    }
    return false;
  }

  schedulePersist() {
    if (typeof window === "undefined") return;
    if (this.saveTimer) clearTimeout(this.saveTimer);
    this.saveTimer = setTimeout(() => {
      this.persistNow();
    }, 250);
  }

  async persistNow() {
    if (typeof window === "undefined") return;
    try {
      await writeToIndexedDB(this.root);
    } catch {
      // Fallback to localStorage
    }
    try {
      const serialized = JSON.stringify(this.root);
      if (serialized.length < 2 * 1024 * 1024) {
        window.localStorage?.setItem(TERMINAL_STORAGE_KEYS.VFS_FALLBACK, serialized);
      }
    } catch {
      // Ignore storage quota errors
    }
  }

  async reset() {
    this.root = buildInitialVFSTree();
    if (typeof window !== "undefined") {
      try {
        await deleteFromIndexedDB();
      } catch {
        // ignore
      }
      try {
        window.localStorage?.removeItem(TERMINAL_STORAGE_KEYS.VFS_FALLBACK);
      } catch {
        // ignore
      }
    }
    this.notifyChange();
  }

  normalizePath(inputPath, cwd = "/Users/sourav", home = "/Users/sourav") {
    let raw = String(inputPath || "").trim();
    if (!raw) return cwd || home;
    if (raw === "~") raw = home;
    else if (raw.startsWith("~/")) raw = `${home}/${raw.slice(2)}`;

    const combined = raw.startsWith("/") ? raw : `${cwd}/${raw}`;
    const parts = combined.split("/");
    const stack = [];
    for (const part of parts) {
      if (!part || part === ".") continue;
      if (part === "..") {
        if (stack.length > 0) stack.pop();
      } else {
        stack.push(part);
      }
    }
    return "/" + stack.join("/");
  }

  splitParent(absPath) {
    if (absPath === "/") return { parentPath: "/", name: "" };
    const idx = absPath.lastIndexOf("/");
    const parentPath = idx === 0 ? "/" : absPath.slice(0, idx);
    const name = absPath.slice(idx + 1);
    return { parentPath, name };
  }

  getNode(absPath) {
    const clean = this.normalizePath(absPath, "/");
    if (clean === "/") return this.root;
    const parts = clean.split("/").filter(Boolean);
    let curr = this.root;
    for (const part of parts) {
      if (!curr || curr.type !== "dir" || !curr.children || !(part in curr.children)) {
        return null;
      }
      curr = curr.children[part];
    }
    return curr;
  }

  exists(path, cwd = "/Users/sourav") {
    return Boolean(this.getNode(this.normalizePath(path, cwd)));
  }

  stat(path, cwd = "/Users/sourav") {
    const absPath = this.normalizePath(path, cwd);
    const node = this.getNode(absPath);
    if (!node) return null;
    return {
      path: absPath,
      name: node.name,
      type: node.type,
      size: node.type === "dir" ? Object.keys(node.children || {}).length * 32 : (node.content?.length || 0),
      permissions: node.permissions || (node.type === "dir" ? "rwxr-xr-x" : "rw-r--r--"),
      owner: node.owner || "sourav",
      group: node.group || "staff",
      executable: Boolean(node.executable),
      ctime: node.ctime || Date.now(),
      mtime: node.mtime || Date.now(),
      childCount: node.type === "dir" ? Object.keys(node.children || {}).length : 0,
      meta: node.meta || null,
    };
  }

  listDir(path, cwd = "/Users/sourav", options = {}) {
    const absPath = this.normalizePath(path || ".", cwd);
    const node = this.getNode(absPath);
    if (!node) return { error: `No such file or directory`, entries: [] };
    if (node.type !== "dir") {
      return {
        error: null,
        isFile: true,
        entries: [this.stat(absPath)],
      };
    }

    const showAll = Boolean(options.all);
    const almostAll = Boolean(options.almostAll);
    const entries = [];

    if (showAll && !almostAll) {
      entries.push({ ...this.stat(absPath), name: ".", type: "dir" });
      const { parentPath } = this.splitParent(absPath);
      entries.push({ ...this.stat(parentPath), name: "..", type: "dir" });
    }

    const keys = Object.keys(node.children || {}).sort((a, b) => a.localeCompare(b));
    for (const name of keys) {
      if (!showAll && !almostAll && name.startsWith(".")) continue;
      const childPath = absPath === "/" ? `/${name}` : `${absPath}/${name}`;
      entries.push(this.stat(childPath));
    }

    return { error: null, isFile: false, entries };
  }

  readFile(path, cwd = "/Users/sourav") {
    const absPath = this.normalizePath(path, cwd);
    const node = this.getNode(absPath);
    if (!node) return { error: `No such file or directory`, content: null };
    if (node.type === "dir") return { error: `Is a directory`, content: null };
    return { error: null, content: node.content ?? "", node };
  }

  writeFile(path, content, cwd = "/Users/sourav", options = {}) {
    const absPath = this.normalizePath(path, cwd);
    if (absPath === "/") return { error: "Is a directory" };
    const text = String(content ?? "");
    if (text.length > TERMINAL_LIMITS.MAX_FILE_SIZE_BYTES) {
      return { error: `File size limit exceeded (max ${TERMINAL_LIMITS.MAX_FILE_SIZE_BYTES} bytes)` };
    }

    const { parentPath, name } = this.splitParent(absPath);
    if (!name || name === "." || name === "..") return { error: "Invalid filename" };

    const parent = this.getNode(parentPath);
    if (!parent) return { error: "No such file or directory" };
    if (parent.type !== "dir") return { error: "Not a directory" };

    const existing = parent.children[name];
    if (existing && existing.type === "dir") {
      return { error: "Is a directory" };
    }

    if (!existing && countNodes(this.root) >= TERMINAL_LIMITS.MAX_VFS_NODES) {
      return { error: "Virtual filesystem node limit reached" };
    }

    const nextContent = options.append && existing ? `${existing.content}${text}` : text;
    if (nextContent.length > TERMINAL_LIMITS.MAX_FILE_SIZE_BYTES) {
      return { error: "File size limit exceeded" };
    }

    if (existing) {
      existing.content = nextContent;
      existing.size = nextContent.length;
      existing.mtime = Date.now();
    } else {
      parent.children[name] = createFileNode(name, nextContent, {
        executable: name.endsWith(".sh"),
        permissions: name.endsWith(".sh") ? "rwxr-xr-x" : "rw-r--r--",
      });
    }
    parent.mtime = Date.now();
    this.notifyChange();
    return { error: null, path: absPath };
  }

  touch(path, cwd = "/Users/sourav") {
    const absPath = this.normalizePath(path, cwd);
    const existing = this.getNode(absPath);
    if (existing) {
      existing.mtime = Date.now();
      this.notifyChange();
      return { error: null, path: absPath };
    }
    return this.writeFile(absPath, "", "/");
  }

  mkdir(path, cwd = "/Users/sourav", options = {}) {
    const absPath = this.normalizePath(path, cwd);
    if (absPath === "/") return { error: "File exists" };

    if (options.recursive) {
      const parts = absPath.split("/").filter(Boolean);
      let curr = this.root;
      for (const part of parts) {
        if (curr.type !== "dir") return { error: "Not a directory" };
        if (!curr.children[part]) {
          if (countNodes(this.root) >= TERMINAL_LIMITS.MAX_VFS_NODES) {
            return { error: "Virtual filesystem node limit reached" };
          }
          curr.children[part] = createDirNode(part, {});
          curr.mtime = Date.now();
        } else if (curr.children[part].type !== "dir") {
          return { error: "File exists" };
        }
        curr = curr.children[part];
      }
      this.notifyChange();
      return { error: null, path: absPath };
    }

    const { parentPath, name } = this.splitParent(absPath);
    const parent = this.getNode(parentPath);
    if (!parent) return { error: "No such file or directory" };
    if (parent.type !== "dir") return { error: "Not a directory" };
    if (parent.children[name]) return { error: "File exists" };
    if (countNodes(this.root) >= TERMINAL_LIMITS.MAX_VFS_NODES) {
      return { error: "Virtual filesystem node limit reached" };
    }

    parent.children[name] = createDirNode(name, {});
    parent.mtime = Date.now();
    this.notifyChange();
    return { error: null, path: absPath };
  }

  rmdir(path, cwd = "/Users/sourav") {
    const absPath = this.normalizePath(path, cwd);
    if (PROTECTED_PATHS.has(absPath)) {
      return { error: "Operation not permitted on protected system directory" };
    }
    const node = this.getNode(absPath);
    if (!node) return { error: "No such file or directory" };
    if (node.type !== "dir") return { error: "Not a directory" };
    if (Object.keys(node.children || {}).length > 0) {
      return { error: "Directory not empty" };
    }
    const { parentPath, name } = this.splitParent(absPath);
    const parent = this.getNode(parentPath);
    delete parent.children[name];
    parent.mtime = Date.now();
    this.notifyChange();
    return { error: null };
  }

  rm(path, cwd = "/Users/sourav", options = {}) {
    const absPath = this.normalizePath(path, cwd);
    if (PROTECTED_PATHS.has(absPath)) {
      return { error: `Refusing to remove protected path '${absPath}'` };
    }
    const node = this.getNode(absPath);
    if (!node) {
      return options.force ? { error: null } : { error: "No such file or directory" };
    }
    if (node.type === "dir" && !options.recursive) {
      return { error: "is a directory" };
    }

    const { parentPath, name } = this.splitParent(absPath);
    const parent = this.getNode(parentPath);
    delete parent.children[name];
    parent.mtime = Date.now();
    this.notifyChange();
    return { error: null };
  }

  cp(srcPath, destPath, cwd = "/Users/sourav", options = {}) {
    const absSrc = this.normalizePath(srcPath, cwd);
    let absDest = this.normalizePath(destPath, cwd);
    const srcNode = this.getNode(absSrc);
    if (!srcNode) return { error: `cp: ${srcPath}: No such file or directory` };
    if (srcNode.type === "dir" && !options.recursive) {
      return { error: `cp: ${srcPath} is a directory (not copied). Use -r.` };
    }

    const destNode = this.getNode(absDest);
    if (destNode && destNode.type === "dir") {
      absDest = absDest === "/" ? `/${srcNode.name}` : `${absDest}/${srcNode.name}`;
    }

    if (absDest.startsWith(`${absSrc}/`)) {
      return { error: `cp: cannot copy a directory into itself` };
    }

    const { parentPath, name } = this.splitParent(absDest);
    const parent = this.getNode(parentPath);
    if (!parent || parent.type !== "dir") {
      return { error: `cp: ${destPath}: No such file or directory` };
    }

    const clone = structuredCloneFallback(srcNode);
    clone.name = name;
    clone.mtime = Date.now();

    if (countNodes(this.root) + countNodes(clone) > TERMINAL_LIMITS.MAX_VFS_NODES) {
      return { error: "Virtual filesystem node limit reached" };
    }

    parent.children[name] = clone;
    parent.mtime = Date.now();
    this.notifyChange();
    return { error: null, path: absDest };
  }

  mv(srcPath, destPath, cwd = "/Users/sourav") {
    const absSrc = this.normalizePath(srcPath, cwd);
    if (PROTECTED_PATHS.has(absSrc)) {
      return { error: `mv: cannot move protected directory '${absSrc}'` };
    }
    let absDest = this.normalizePath(destPath, cwd);
    const srcNode = this.getNode(absSrc);
    if (!srcNode) return { error: `mv: ${srcPath}: No such file or directory` };

    const destNode = this.getNode(absDest);
    if (destNode && destNode.type === "dir") {
      absDest = absDest === "/" ? `/${srcNode.name}` : `${absDest}/${srcNode.name}`;
    }

    if (absSrc === absDest) return { error: null };
    if (absDest.startsWith(`${absSrc}/`)) {
      return { error: `mv: cannot move '${srcPath}' to a subdirectory of itself` };
    }

    const { parentPath: srcParentPath, name: srcName } = this.splitParent(absSrc);
    const { parentPath: destParentPath, name: destName } = this.splitParent(absDest);
    const srcParent = this.getNode(srcParentPath);
    const destParent = this.getNode(destParentPath);
    if (!destParent || destParent.type !== "dir") {
      return { error: `mv: ${destPath}: No such file or directory` };
    }

    const moved = srcParent.children[srcName];
    delete srcParent.children[srcName];
    moved.name = destName;
    moved.mtime = Date.now();
    destParent.children[destName] = moved;
    srcParent.mtime = Date.now();
    destParent.mtime = Date.now();
    this.notifyChange();
    return { error: null, path: absDest };
  }

  chmod(mode, path, cwd = "/Users/sourav") {
    const absPath = this.normalizePath(path, cwd);
    const node = this.getNode(absPath);
    if (!node) return { error: "No such file or directory" };
    if (mode === "+x") {
      node.executable = true;
      node.permissions = "rwxr-xr-x";
    } else if (mode === "-x") {
      node.executable = false;
      node.permissions = node.type === "dir" ? "rwxr-xr-x" : "rw-r--r--";
    } else if (/^[0-7]{3}$/.test(mode)) {
      const map = ["---", "--x", "-w-", "-wx", "r--", "r-x", "rw-", "rwx"];
      node.permissions = mode
        .split("")
        .map((d) => map[Number(d)] || "---")
        .join("");
      node.executable = Number(mode[0]) % 2 === 1;
    } else {
      return { error: `Invalid mode: ${mode}` };
    }
    node.mtime = Date.now();
    this.notifyChange();
    return { error: null };
  }

  find(startPath, cwd = "/Users/sourav", predicate = {}) {
    const absStart = this.normalizePath(startPath || ".", cwd);
    const startNode = this.getNode(absStart);
    if (!startNode) return { error: `find: ${startPath}: No such file or directory`, results: [] };

    const results = [];
    const walk = (node, currentPath) => {
      const matchesType =
        !predicate.type ||
        (predicate.type === "f" && node.type === "file") ||
        (predicate.type === "d" && node.type === "dir");

      const matchesName =
        !predicate.nameRegex || predicate.nameRegex.test(node.name);

      if (matchesType && matchesName) {
        results.push({ path: currentPath, node });
      }

      if (node.type === "dir") {
        for (const name of Object.keys(node.children || {}).sort()) {
          if (name === ".git" && !predicate.includeGit) continue;
          const childPath = currentPath === "/" ? `/${name}` : `${currentPath}/${name}`;
          walk(node.children[name], childPath);
        }
      }
    };

    walk(startNode, absStart);
    return { error: null, results };
  }

  getDiskUsage(path, cwd = "/Users/sourav") {
    const absPath = this.normalizePath(path || ".", cwd);
    const node = this.getNode(absPath);
    if (!node) return { error: "No such file or directory", bytes: 0 };
    const calc = (n) => {
      if (n.type === "file") return Math.max(4096, (n.content?.length || 0));
      let sum = 4096;
      for (const child of Object.values(n.children || {})) {
        sum += calc(child);
      }
      return sum;
    };
    return { error: null, bytes: calc(node) };
  }
}

function openDB() {
  return new Promise((resolve, reject) => {
    if (typeof window === "undefined" || !window.indexedDB) {
      reject(new Error("IndexedDB unavailable"));
      return;
    }
    const req = window.indexedDB.open(IDB_DB_NAME, 1);
    req.onupgradeneeded = () => {
      const db = req.result;
      if (!db.objectStoreNames.contains(IDB_STORE_NAME)) {
        db.createObjectStore(IDB_STORE_NAME);
      }
    };
    req.onsuccess = () => resolve(req.result);
    req.onerror = () => reject(req.error);
  });
}

async function readFromIndexedDB() {
  const db = await openDB();
  return new Promise((resolve, reject) => {
    const tx = db.transaction(IDB_STORE_NAME, "readonly");
    const store = tx.objectStore(IDB_STORE_NAME);
    const req = store.get(IDB_KEY);
    req.onsuccess = () => resolve(req.result || null);
    req.onerror = () => reject(req.error);
  });
}

async function writeToIndexedDB(data) {
  const db = await openDB();
  return new Promise((resolve, reject) => {
    const tx = db.transaction(IDB_STORE_NAME, "readwrite");
    const store = tx.objectStore(IDB_STORE_NAME);
    const req = store.put(data, IDB_KEY);
    req.onsuccess = () => resolve();
    req.onerror = () => reject(req.error);
  });
}

async function deleteFromIndexedDB() {
  const db = await openDB();
  return new Promise((resolve, reject) => {
    const tx = db.transaction(IDB_STORE_NAME, "readwrite");
    const store = tx.objectStore(IDB_STORE_NAME);
    const req = store.delete(IDB_KEY);
    req.onsuccess = () => resolve();
    req.onerror = () => reject(req.error);
  });
}
