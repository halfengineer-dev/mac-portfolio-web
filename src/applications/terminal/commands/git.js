import {
  computeGitStatus,
  findGitRoot,
  gitAdd,
  gitBranch,
  gitCommit,
  gitDiff,
  gitRestore,
  gitRm,
  gitSwitchBranch,
  initGitRepo,
} from "../engine/GitEngine.js";
import { errorLine, infoLine, line, span, successLine, textLines } from "../engine/OutputFormatter.js";

export function createGitCommands() {
  return [
    {
      name: "git",
      category: "git",
      summary: "Virtual Git version control simulator",
      usage: "git <init|status|add|commit|log|branch|checkout|switch|diff|restore|rm|remote>",
      examples: [
        "git init",
        "git status",
        "git add .",
        "git commit -m 'Initial commit'",
        "git log --oneline",
      ],
      manPage: `GIT(1) — Simulated Git version control engine.

SUPPORTED SUBCOMMANDS
  init                  Initialize a virtual repository in cwd
  status                Show working tree, staged, and untracked changes
  add <file | .>        Stage file contents for the next commit
  commit -m "<msg>"     Record staged snapshot to repository history
  log [--oneline] [-n]  Show commit logs
  branch [name | -d]    List, create, or delete branches
  checkout [-b] <br>    Switch branches or create new branch
  switch [-c] <br>      Switch branches
  diff                  Show unstaged file differences
  restore [--staged]    Restore working tree files or unstage
  rm <file>             Remove file from working tree and stage deletion
  remote -v             Show configured remotes`,
      handler: ({ args, getCwd, env, vfs }) => {
        const sub = args[0];
        if (!sub || sub === "--help" || sub === "-h") {
          return {
            exitCode: 0,
            lines: textLines(
              "usage: git [--version] <command> [<args>]\n\nCommon commands:\n  init       Create an empty Git repository\n  status     Show the working tree status\n  add        Add file contents to the index\n  commit     Record changes to the repository\n  log        Show commit logs\n  branch     List, create, or delete branches\n  checkout   Switch branches\n  switch     Switch branches\n  diff       Show changes\n  restore    Restore working tree files\n  rm         Remove files"
            ),
          };
        }

        if (sub === "--version" || sub === "-v") {
          return { exitCode: 0, lines: [line("git version 2.47.1 (Apple Git-154 Simulator)")] };
        }

        const home = env.get("HOME") || "/Users/sourav";
        const cwd = vfs.normalizePath(getCwd(), "/", home);

        if (sub === "init") {
          const res = initGitRepo(vfs, cwd);
          return { exitCode: 0, lines: [successLine(res.message)] };
        }

        const root = findGitRoot(vfs, cwd);
        if (!root) {
          return {
            exitCode: 128,
            lines: [errorLine("fatal: not a git repository (or any of the parent directories): .git")],
          };
        }

        if (sub === "status") {
          const st = computeGitStatus(vfs, root);
          const out = [line([span("On branch ", "default"), span(st.branch, "info")])];
          if (st.commitsCount === 0) out.push(line([span("\nNo commits yet\n", "muted")]));

          if (st.stagedChanges.length > 0) {
            out.push(line("Changes to be committed:"));
            for (const c of st.stagedChanges) {
              out.push(line([span(`\t${c.status}:   ${c.file}`, "success")]));
            }
            out.push(line(""));
          }

          if (st.unstagedChanges.length > 0) {
            out.push(line("Changes not staged for commit:"));
            for (const c of st.unstagedChanges) {
              out.push(line([span(`\t${c.status}:   ${c.file}`, "error")]));
            }
            out.push(line(""));
          }

          if (st.untracked.length > 0) {
            out.push(line("Untracked files:"));
            out.push(line([span(`  (use "git add <file>..." to include in what will be committed)`, "muted")]));
            for (const f of st.untracked) {
              out.push(line([span(`\t${f}`, "error")]));
            }
            out.push(line(""));
          }

          if (
            st.stagedChanges.length === 0 &&
            st.unstagedChanges.length === 0 &&
            st.untracked.length === 0
          ) {
            out.push(line([span("nothing to commit, working tree clean", "muted")]));
          }
          return { exitCode: 0, lines: out };
        }

        if (sub === "add") {
          const targets = args.slice(1);
          if (targets.length === 0) {
            return { exitCode: 1, lines: [errorLine("Nothing specified, nothing added. Try 'git add .'")] };
          }
          const res = gitAdd(vfs, root, cwd, targets);
          if (res.error) return { exitCode: 1, lines: [errorLine(res.error)] };
          return { exitCode: 0, lines: [] };
        }

        if (sub === "commit") {
          let message = null;
          for (let i = 1; i < args.length; i += 1) {
            if ((args[i] === "-m" || args[i] === "-am") && args[i + 1] !== undefined) {
              message = args[i + 1];
              if (args[i] === "-am") {
                gitAdd(vfs, root, cwd, ["."]);
              }
              break;
            }
          }
          if (!message) {
            return { exitCode: 1, lines: [errorLine("error: switch `m` requires a value (git commit -m 'msg')")] };
          }
          const res = gitCommit(vfs, root, message);
          if (res.error) return { exitCode: 1, lines: [errorLine(res.error)] };
          return {
            exitCode: 0,
            lines: [
              line([
                span(`[${res.branch}${res.isRootCommit ? " (root-commit)" : ""} ${res.commit.hash}] `, "info"),
                span(res.commit.message),
              ]),
              line([
                span(` ${res.changedCount} file${res.changedCount === 1 ? "" : "s"} changed`, "muted"),
              ]),
            ],
          };
        }

        if (sub === "log") {
          const st = computeGitStatus(vfs, root);
          const commits = [...(st.state.branches?.[st.branch] || [])].reverse();
          if (commits.length === 0) {
            return { exitCode: 128, lines: [errorLine(`fatal: your current branch '${st.branch}' does not have any commits yet`)] };
          }
          const oneline = args.includes("--oneline");
          const nFlag = args.find((a) => /^-\d+$/.test(a));
          const limit = nFlag ? Number(nFlag.slice(1)) : commits.length;
          const sliced = commits.slice(0, limit);
          const out = [];

          for (const c of sliced) {
            if (oneline) {
              out.push(line([span(`${c.hash} `, "warning"), span(c.message)]));
            } else {
              out.push(line([span(`commit ${c.hash}`, "warning")]));
              out.push(line(`Author: ${c.author}`));
              out.push(line([span(`Date:   ${new Date(c.timestamp).toUTCString()}`, "muted")]));
              out.push(line(""));
              out.push(line(`    ${c.message}`));
              out.push(line(""));
            }
          }
          return { exitCode: 0, lines: out };
        }

        if (sub === "branch") {
          const res = gitBranch(vfs, root, args.slice(1));
          if (res.error) return { exitCode: 1, lines: [errorLine(res.error)] };
          if (res.branches) {
            return {
              exitCode: 0,
              lines: res.branches.map((b) =>
                b === res.current
                  ? line([span(`* ${b}`, "success")])
                  : line(`  ${b}`)
              ),
            };
          }
          if (res.deleted) return { exitCode: 0, lines: [line(`Deleted branch ${res.deleted}.`)] };
          return { exitCode: 0, lines: [successLine(`Created branch ${res.created}`)] };
        }

        if (sub === "checkout" || sub === "switch") {
          const createNew = args.includes("-b") || args.includes("-c");
          const target = args.slice(1).find((a) => !a.startsWith("-"));
          if (!target) return { exitCode: 1, lines: [errorLine(`usage: git ${sub} [-b|-c] <branch>`)] };
          const res = gitSwitchBranch(vfs, root, target, createNew);
          if (res.error) return { exitCode: 1, lines: [errorLine(res.error)] };
          return {
            exitCode: 0,
            lines: [
              infoLine(
                res.created
                  ? `Switched to a new branch '${res.branch}'`
                  : `Switched to branch '${res.branch}'`
              ),
            ],
          };
        }

        if (sub === "diff") {
          const res = gitDiff(vfs, root);
          if (res.error) return { exitCode: 1, lines: [errorLine(res.error)] };
          if (res.diffs.length === 0) return { exitCode: 0, lines: [] };
          const out = [];
          for (const d of res.diffs) {
            out.push(line([span(`diff --git a/${d.file} b/${d.file}`, "info")]));
            const max = Math.max(d.oldLines.length, d.newLines.length);
            for (let i = 0; i < max; i += 1) {
              if (d.oldLines[i] !== d.newLines[i]) {
                if (d.oldLines[i] !== undefined) out.push(line([span(`-${d.oldLines[i]}`, "error")]));
                if (d.newLines[i] !== undefined) out.push(line([span(`+${d.newLines[i]}`, "success")]));
              }
            }
          }
          return { exitCode: 0, lines: out };
        }

        if (sub === "restore") {
          const stagedOnly = args.includes("--staged");
          const fileArg = args.slice(1).find((a) => !a.startsWith("-"));
          if (!fileArg) return { exitCode: 1, lines: [errorLine("fatal: you must specify path(s) to restore")] };
          const res = gitRestore(vfs, root, cwd, fileArg, stagedOnly);
          if (res.error) return { exitCode: 1, lines: [errorLine(res.error)] };
          return { exitCode: 0, lines: [] };
        }

        if (sub === "rm") {
          const fileArg = args.slice(1).find((a) => !a.startsWith("-"));
          if (!fileArg) return { exitCode: 1, lines: [errorLine("usage: git rm <file>")] };
          const res = gitRm(vfs, root, cwd, fileArg);
          if (res.error) return { exitCode: 1, lines: [errorLine(res.error)] };
          return { exitCode: 0, lines: [line(`rm '${res.removed}'`)] };
        }

        if (sub === "remote") {
          const st = computeGitStatus(vfs, root);
          const entries = Object.entries(st.state.remotes || {});
          if (entries.length === 0) return { exitCode: 0, lines: [] };
          return {
            exitCode: 0,
            lines: entries.flatMap(([name, url]) => [
              line(`${name}\t${url} (fetch)`),
              line(`${name}\t${url} (push)`),
            ]),
          };
        }

        return {
          exitCode: 1,
          lines: [errorLine(`git: '${sub}' is not a supported subcommand in this simulator. Run 'man git'.`)],
        };
      },
    },
  ];
}
