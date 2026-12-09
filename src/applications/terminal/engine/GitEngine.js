import { OWNER_PROFILE } from "../../../constants/systemData.js";

function shortHash() {
  const chars = "0123456789abcdef";
  let out = "";
  for (let i = 0; i < 7; i += 1) {
    out += chars[Math.floor(Math.random() * chars.length)];
  }
  return out;
}

/**
 * Find nearest enclosing Git repository root from cwd.
 */
export function findGitRoot(vfs, cwd) {
  let curr = vfs.normalizePath(cwd, "/Users/sourav");
  while (true) {
    const gitDir = curr === "/" ? "/.git" : `${curr}/.git`;
    const stateFile = `${gitDir}/state.json`;
    if (vfs.getNode(stateFile)?.type === "file") {
      return curr;
    }
    if (curr === "/") return null;
    const idx = curr.lastIndexOf("/");
    curr = idx <= 0 ? "/" : curr.slice(0, idx);
  }
}

export function getGitBranch(vfs, cwd) {
  const root = findGitRoot(vfs, cwd);
  if (!root) return null;
  const { content } = vfs.readFile(`${root}/.git/state.json`, "/");
  if (!content) return null;
  try {
    const state = JSON.parse(content);
    return state.branch || "main";
  } catch {
    return null;
  }
}

function readGitState(vfs, root) {
  const { content } = vfs.readFile(`${root}/.git/state.json`, "/");
  if (!content) return null;
  try {
    return JSON.parse(content);
  } catch {
    return null;
  }
}

function writeGitState(vfs, root, state) {
  vfs.writeFile(`${root}/.git/state.json`, JSON.stringify(state, null, 2), "/");
  vfs.writeFile(`${root}/.git/HEAD`, `ref: refs/heads/${state.branch}\n`, "/");
}

function collectWorkingFiles(vfs, root) {
  const files = {};
  const walk = (dirPath, relPrefix) => {
    const node = vfs.getNode(dirPath);
    if (!node || node.type !== "dir") return;
    for (const [name, child] of Object.entries(node.children || {})) {
      if (name === ".git") continue;
      const rel = relPrefix ? `${relPrefix}/${name}` : name;
      const full = dirPath === "/" ? `/${name}` : `${dirPath}/${name}`;
      if (child.type === "file") {
        files[rel] = child.content ?? "";
      } else if (child.type === "dir") {
        walk(full, rel);
      }
    }
  };
  walk(root, "");
  return files;
}

function getHeadSnapshot(state) {
  const commits = state.branches?.[state.branch] || [];
  if (commits.length === 0) return {};
  return commits[commits.length - 1].snapshot || {};
}

export function computeGitStatus(vfs, root) {
  const state = readGitState(vfs, root);
  if (!state) return null;
  const working = collectWorkingFiles(vfs, root);
  const head = getHeadSnapshot(state);
  const staged = state.staged || {};

  const stagedChanges = []; // { status, file }
  const unstagedChanges = []; // { status, file }
  const untracked = [];

  const allPaths = new Set([
    ...Object.keys(working),
    ...Object.keys(head),
    ...Object.keys(staged),
  ]);

  for (const file of [...allPaths].sort()) {
    const inWorking = file in working;
    const inHead = file in head;
    const inStaged = file in staged;
    const stagedVal = staged[file]; // string or null (for deleted)

    if (inStaged) {
      if (stagedVal === null && inHead) {
        stagedChanges.push({ status: "deleted", file });
      } else if (!inHead && stagedVal !== null) {
        stagedChanges.push({ status: "new file", file });
      } else if (inHead && stagedVal !== head[file]) {
        stagedChanges.push({ status: "modified", file });
      }

      if (stagedVal !== null) {
        if (!inWorking) {
          unstagedChanges.push({ status: "deleted", file });
        } else if (working[file] !== stagedVal) {
          unstagedChanges.push({ status: "modified", file });
        }
      }
    } else if (inHead) {
      if (!inWorking) {
        unstagedChanges.push({ status: "deleted", file });
      } else if (working[file] !== head[file]) {
        unstagedChanges.push({ status: "modified", file });
      }
    } else if (inWorking) {
      untracked.push(file);
    }
  }

  return {
    branch: state.branch,
    commitsCount: (state.branches?.[state.branch] || []).length,
    stagedChanges,
    unstagedChanges,
    untracked,
    working,
    head,
    state,
  };
}

export function initGitRepo(vfs, cwd) {
  const root = vfs.normalizePath(cwd, "/Users/sourav");
  const existing = readGitState(vfs, root);
  if (existing) {
    return {
      alreadyExists: true,
      root,
      message: `Reinitialized existing Git repository in ${root}/.git/`,
    };
  }
  vfs.mkdir(`${root}/.git`, "/", { recursive: true });
  const state = {
    initialized: true,
    branch: "main",
    branches: { main: [] },
    staged: {},
    remotes: {},
  };
  writeGitState(vfs, root, state);
  return {
    alreadyExists: false,
    root,
    message: `Initialized empty Git repository in ${root}/.git/`,
  };
}

export function gitAdd(vfs, root, cwd, targets) {
  const status = computeGitStatus(vfs, root);
  if (!status) return { error: "fatal: not a git repository" };

  const { state, working, head } = status;
  const relCwd = cwd === root ? "" : cwd.startsWith(`${root}/`) ? cwd.slice(root.length + 1) : "";

  const addAll = targets.some((t) => t === "." || t === "-A" || t === "--all");
  if (addAll) {
    const newStaged = { ...state.staged };
    for (const [file, content] of Object.entries(working)) {
      if (head[file] !== content) {
        newStaged[file] = content;
      } else {
        delete newStaged[file];
      }
    }
    for (const file of Object.keys(head)) {
      if (!(file in working)) {
        newStaged[file] = null;
      }
    }
    state.staged = newStaged;
    writeGitState(vfs, root, state);
    return { error: null };
  }

  for (const target of targets) {
    const absTarget = vfs.normalizePath(target, cwd);
    if (absTarget !== root && !absTarget.startsWith(`${root}/`)) {
      return { error: `fatal: ${target}: '${target}' is outside repository at '${root}'` };
    }
    const rel = absTarget === root ? "" : absTarget.slice(root.length + 1);
    const node = vfs.getNode(absTarget);

    if (!node) {
      if (rel in head) {
        state.staged[rel] = null;
        continue;
      }
      return { error: `fatal: pathspec '${target}' did not match any files` };
    }

    if (node.type === "dir") {
      const prefix = rel ? `${rel}/` : "";
      for (const [file, content] of Object.entries(working)) {
        if (!prefix || file.startsWith(prefix)) {
          if (head[file] !== content) state.staged[file] = content;
        }
      }
    } else {
      const fileRel = rel || (relCwd ? `${relCwd}/${node.name}` : node.name);
      if (head[fileRel] !== working[fileRel]) {
        state.staged[fileRel] = working[fileRel];
      } else {
        delete state.staged[fileRel];
      }
    }
  }

  writeGitState(vfs, root, state);
  return { error: null };
}

export function gitCommit(vfs, root, message) {
  const status = computeGitStatus(vfs, root);
  if (!status) return { error: "fatal: not a git repository" };
  if (status.stagedChanges.length === 0) {
    return { error: "nothing to commit (use 'git add' to stage changes)" };
  }

  const { state, head } = status;
  const nextSnapshot = { ...head };
  for (const [file, val] of Object.entries(state.staged || {})) {
    if (val === null) {
      delete nextSnapshot[file];
    } else {
      nextSnapshot[file] = val;
    }
  }

  const commit = {
    hash: shortHash(),
    message,
    author: `${OWNER_PROFILE.name} <${OWNER_PROFILE.email}>`,
    timestamp: new Date().toISOString(),
    snapshot: nextSnapshot,
  };

  if (!state.branches[state.branch]) state.branches[state.branch] = [];
  state.branches[state.branch].push(commit);
  state.staged = {};
  writeGitState(vfs, root, state);

  return {
    error: null,
    branch: state.branch,
    commit,
    changedCount: status.stagedChanges.length,
    isRootCommit: state.branches[state.branch].length === 1,
  };
}

export function gitBranch(vfs, root, args) {
  const state = readGitState(vfs, root);
  if (!state) return { error: "fatal: not a git repository" };

  if (args.length === 0) {
    return {
      error: null,
      branches: Object.keys(state.branches),
      current: state.branch,
    };
  }

  if (args[0] === "-d" || args[0] === "-D") {
    const target = args[1];
    if (!target) return { error: "fatal: branch name required" };
    if (target === state.branch) return { error: `error: Cannot delete branch '${target}' checked out` };
    if (!state.branches[target]) return { error: `error: branch '${target}' not found.` };
    delete state.branches[target];
    writeGitState(vfs, root, state);
    return { error: null, deleted: target };
  }

  const name = args[0];
  if (!/^[A-Za-z0-9._/-]+$/.test(name)) {
    return { error: `fatal: '${name}' is not a valid branch name.` };
  }
  if (state.branches[name]) {
    return { error: `fatal: a branch named '${name}' already exists` };
  }
  state.branches[name] = [...(state.branches[state.branch] || [])];
  writeGitState(vfs, root, state);
  return { error: null, created: name };
}

export function gitSwitchBranch(vfs, root, branchName, createNew = false) {
  const state = readGitState(vfs, root);
  if (!state) return { error: "fatal: not a git repository" };

  if (createNew) {
    if (state.branches[branchName]) {
      return { error: `fatal: a branch named '${branchName}' already exists` };
    }
    state.branches[branchName] = [...(state.branches[state.branch] || [])];
  } else if (!state.branches[branchName]) {
    return { error: `error: pathspec '${branchName}' did not match any branch known to git` };
  }

  state.branch = branchName;
  writeGitState(vfs, root, state);

  // Sync committed snapshot files into working tree if absent or matching old head
  const snapshot = getHeadSnapshot(state);
  for (const [relPath, content] of Object.entries(snapshot)) {
    const abs = `${root}/${relPath}`;
    const parts = relPath.split("/");
    if (parts.length > 1) {
      vfs.mkdir(`${root}/${parts.slice(0, -1).join("/")}`, "/", { recursive: true });
    }
    vfs.writeFile(abs, content, "/");
  }

  return { error: null, branch: branchName, created: createNew };
}

export function gitRestore(vfs, root, cwd, fileArg, stagedOnly = false) {
  const status = computeGitStatus(vfs, root);
  if (!status) return { error: "fatal: not a git repository" };
  const abs = vfs.normalizePath(fileArg, cwd);
  if (!abs.startsWith(`${root}/`)) {
    return { error: `error: pathspec '${fileArg}' did not match any file(s)` };
  }
  const rel = abs.slice(root.length + 1);
  const { state, head } = status;

  if (stagedOnly) {
    if (!(rel in state.staged)) {
      return { error: null };
    }
    delete state.staged[rel];
    writeGitState(vfs, root, state);
    return { error: null };
  }

  if (rel in head) {
    vfs.writeFile(abs, head[rel], "/");
    return { error: null };
  }
  return { error: `error: pathspec '${fileArg}' did not match any file(s) known to git` };
}

export function gitRm(vfs, root, cwd, fileArg) {
  const status = computeGitStatus(vfs, root);
  if (!status) return { error: "fatal: not a git repository" };
  const abs = vfs.normalizePath(fileArg, cwd);
  if (!abs.startsWith(`${root}/`)) {
    return { error: `fatal: pathspec '${fileArg}' did not match any files` };
  }
  const rel = abs.slice(root.length + 1);
  const res = vfs.rm(abs, "/");
  if (res.error) return { error: `fatal: ${res.error}` };
  if (rel in status.head) {
    status.state.staged[rel] = null;
  } else {
    delete status.state.staged[rel];
  }
  writeGitState(vfs, root, status.state);
  return { error: null, removed: rel };
}

export function gitDiff(vfs, root) {
  const status = computeGitStatus(vfs, root);
  if (!status) return { error: "fatal: not a git repository", diffs: [] };

  const diffs = [];
  for (const change of status.unstagedChanges) {
    const oldContent = (status.state.staged[change.file] ?? status.head[change.file] ?? "").split("\n");
    const newContent = (status.working[change.file] ?? "").split("\n");
    diffs.push({
      file: change.file,
      oldLines: oldContent,
      newLines: newContent,
    });
  }
  return { error: null, diffs };
}
