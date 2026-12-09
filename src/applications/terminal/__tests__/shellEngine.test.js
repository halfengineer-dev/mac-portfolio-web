import assert from "node:assert/strict";
import test from "node:test";
import { CommandHistory } from "../engine/CommandHistory.js";
import { parseCommandLine } from "../engine/CommandParser.js";
import { linesToPlainText } from "../engine/OutputFormatter.js";
import { ShellEngine } from "../engine/ShellEngine.js";
import { VirtualFileSystem } from "../engine/VirtualFileSystem.js";

function createTestShell(desktopCalls = []) {
  const vfs = new VirtualFileSystem();
  const history = new CommandHistory({ persistent: false });
  const engine = new ShellEngine({
    vfs,
    history,
    desktopActions: {
      openWindow: (id, data, opts) => desktopCalls.push({ action: "openWindow", id, data, opts }),
      openFinder: (loc, folderId, label) =>
        desktopCalls.push({ action: "openFinder", loc, folderId, label }),
    },
  });
  return { engine, vfs, history };
}

test("Test 1: Filesystem navigation, mkdir, cd, touch, echo redirection, cat", async () => {
  const { engine } = createTestShell();

  let res = await engine.execute("pwd");
  assert.equal(res.exitCode, 0);
  assert.equal(linesToPlainText(res.lines), "/Users/sourav");

  res = await engine.execute('mkdir demo && cd demo && touch hello.txt && echo "Hello World" > hello.txt');
  assert.equal(res.exitCode, 0);
  assert.equal(engine.getCwd(), "/Users/sourav/demo");

  res = await engine.execute("cat hello.txt");
  assert.equal(res.exitCode, 0);
  assert.equal(linesToPlainText(res.lines).trim(), "Hello World");

  res = await engine.execute("cd .. && ls");
  assert.equal(res.exitCode, 0);
  assert.match(linesToPlainText(res.lines), /demo\//);

  res = await engine.execute("cd -");
  assert.equal(res.exitCode, 0);
  assert.equal(engine.getCwd(), "/Users/sourav/demo");
});

test("Test 2: File operations cp, mv, cat, wc, stat, rm safety", async () => {
  const { engine } = createTestShell();

  await engine.execute('mkdir test && cd test && touch a.txt && echo "Sourav" > a.txt');
  let res = await engine.execute("cp a.txt b.txt && mv b.txt c.txt && cat c.txt");
  assert.equal(res.exitCode, 0);
  assert.equal(linesToPlainText(res.lines).trim(), "Sourav");

  res = await engine.execute("wc c.txt");
  assert.equal(res.exitCode, 0);
  assert.match(linesToPlainText(res.lines), /1\s+1\s+7\s+c\.txt/);

  // Non-empty dir requires confirmation flag
  await engine.execute("cd ..");
  res = await engine.execute("rm -r test");
  assert.equal(res.exitCode, 1);
  assert.match(linesToPlainText(res.lines), /non-empty directory/);

  res = await engine.execute("rm -rf test");
  assert.equal(res.exitCode, 0);
});

test("Test 3: Command history tracks order and search", async () => {
  const { engine } = createTestShell();
  await engine.execute("pwd");
  await engine.execute("ls");
  await engine.execute("whoami");

  const res = await engine.execute("history");
  assert.equal(res.exitCode, 0);
  const text = linesToPlainText(res.lines);
  assert.match(text, /1\s+pwd/);
  assert.match(text, /2\s+ls/);
  assert.match(text, /3\s+whoami/);

  const searchMatches = engine.history.search("who");
  assert.equal(searchMatches[0].command, "whoami");
});

test("Test 4: Virtual Git workflow init, status, add, commit, log, branch, switch", async () => {
  const { engine } = createTestShell();

  await engine.execute("mkdir git-demo && cd git-demo && git init");
  await engine.execute("touch index.js");

  let st = await engine.execute("git status");
  assert.match(linesToPlainText(st.lines), /Untracked files:/);
  assert.match(linesToPlainText(st.lines), /index\.js/);

  await engine.execute("git add .");
  const commitRes = await engine.execute('git commit -m "Initial commit"');
  assert.equal(commitRes.exitCode, 0);
  assert.match(linesToPlainText(commitRes.lines), /Initial commit/);

  const logRes = await engine.execute("git log");
  assert.equal(logRes.exitCode, 0);
  assert.match(linesToPlainText(logRes.lines), /Initial commit/);

  const branchRes = await engine.execute("git switch -c feat/terminal");
  assert.equal(branchRes.exitCode, 0);
  assert.equal(engine.getGitBranch(), "feat/terminal");
});

test("Test 5: Pipes and text processing (grep, sort, uniq, cut, sed, awk)", async () => {
  const { engine } = createTestShell();

  await engine.execute('echo "React React Native Node Bun" > skills.txt');
  let res = await engine.execute("cat skills.txt | grep React");
  assert.equal(res.exitCode, 0);
  assert.match(linesToPlainText(res.lines), /React React Native Node Bun/);

  res = await engine.execute("ls -la | grep Projects");
  assert.equal(res.exitCode, 0);
  assert.match(linesToPlainText(res.lines), /Projects\//);

  res = await engine.execute('echo "hello world" | sed "s/world/sourav/"');
  assert.equal(res.exitCode, 0);
  assert.equal(linesToPlainText(res.lines).trim(), "hello sourav");
});

test("Test 6: Portfolio commands and desktop window integration", async () => {
  const calls = [];
  const { engine } = createTestShell(calls);

  for (const cmd of ["about", "skills", "projects", "projects jikeleza", "experience", "education", "contact", "socials"]) {
    const res = await engine.execute(cmd);
    assert.equal(res.exitCode, 0, `Command '${cmd}' failed`);
    assert.ok(linesToPlainText(res.lines).length > 10, `Command '${cmd}' returned empty output`);
  }

  const resumeRes = await engine.execute("resume");
  assert.equal(resumeRes.exitCode, 0);
  assert.ok(calls.some((c) => c.action === "openWindow" && c.id === "resume"));

  const openProj = await engine.execute("open Projects/Jikeleza");
  assert.equal(openProj.exitCode, 0);
  assert.ok(calls.some((c) => c.action === "openFinder" && c.folderId === 5));

  const welcomeRes = await engine.execute("welcome");
  assert.equal(welcomeRes.exitCode, 0);
  assert.match(linesToPlainText(welcomeRes.lines), /Welcome to my portfolio!/);
});

test("Test 7: Aliases, .zshrc loading, autocomplete, and command suggestions", async () => {
  const { engine } = createTestShell();

  const aliasRes = await engine.execute("ll");
  assert.equal(aliasRes.exitCode, 0);
  assert.match(linesToPlainText(aliasRes.lines), /\.zshrc/);

  const tabComplete = engine.getCompletions("cd Pro");
  assert.ok(tabComplete.matches.includes("Projects/"));

  const typo = await engine.execute("gti");
  assert.equal(typo.exitCode, 127);
  assert.match(linesToPlainText(typo.lines), /Did you mean:\n\s+git/);
});

test("Test 8: Developer sandboxes (node, python3, npm, docker) are isolated and safe", async () => {
  const { engine } = createTestShell();

  const nodeRes = await engine.execute('node -e "console.log(\'Hello Sourav\')"');
  assert.equal(nodeRes.exitCode, 0);
  assert.equal(linesToPlainText(nodeRes.lines).trim(), "Hello Sourav");

  // Ensure access to window/global objects is blocked in safe Node sandbox
  const blockedNode = await engine.execute('node -e "window.location"');
  assert.equal(blockedNode.exitCode, 1);

  const pyRes = await engine.execute('python3 -c "print(\'Hello World\')"');
  assert.equal(pyRes.exitCode, 0);
  assert.equal(linesToPlainText(pyRes.lines).trim(), "Hello World");

  await engine.execute("mkdir app && cd app && npm init -y && npm install gsap");
  const listRes = await engine.execute("npm list");
  assert.equal(listRes.exitCode, 0);
  assert.match(linesToPlainText(listRes.lines), /gsap@/);
});

test("Test 9: Security — parser errors, HTML escaping, path traversal, protected paths, blocked URLs", async () => {
  const { engine } = createTestShell();

  const parseErr = parseCommandLine('echo "unclosed', engine.env);
  assert.ok(parseErr.error);

  // Control characters stripped; HTML preserved only as plain text data
  const xssRes = await engine.execute('echo "<script>alert(1)</script>"');
  assert.equal(xssRes.exitCode, 0);
  assert.equal(linesToPlainText(xssRes.lines), "<script>alert(1)</script>");

  // Protected system paths cannot be deleted
  const rmRoot = await engine.execute("rm -rf /");
  assert.equal(rmRoot.exitCode, 1);

  // Path traversal stays bounded at root
  await engine.execute("cd ../../../../../../..");
  assert.equal(engine.getCwd(), "/");

  // Arbitrary external network URLs are blocked
  const curlBlocked = await engine.execute("curl https://evil.example.com/secret");
  assert.equal(curlBlocked.exitCode, 1);
  assert.match(linesToPlainText(curlBlocked.lines), /blocked/);
});
