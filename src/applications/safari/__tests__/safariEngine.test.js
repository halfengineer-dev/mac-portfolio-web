import assert from "node:assert/strict";
import test from "node:test";
import {
  checkExternalPage,
  evaluateEmbedHeaders,
  executeWebSearch,
  sanitizeSearchQuery,
} from "../../../../server/safariApi.js";
import { portfolioResources } from "../config/portfolioResources.js";
import { SAFARI_STORAGE_KEYS, START_PAGE_URL } from "../config/safariConfig.js";
import {
  createMemoryStorage,
  loadPersistedSafariState,
  setSafariStorageForTests,
} from "../engine/BrowserEngine.js";
import { canTabGoBack, canTabGoForward } from "../engine/NavigationManager.js";
import { buildAddressSuggestions, executeTabSearch } from "../engine/SearchManager.js";
import {
  getSecurityInfo,
  isUnsafeProtocol,
  resolveAddressInput,
} from "../engine/URLResolver.js";
import { useSafariStore } from "../store/safariStore.js";

test("Test 1 & 11: URLResolver handles domains, URLs, search queries, portfolio shortcuts, and blocks unsafe schemes", () => {
  const httpsRes = resolveAddressInput("https://github.com/souravdubey");
  assert.equal(httpsRes.kind, "external");
  assert.equal(httpsRes.url, "https://github.com/souravdubey");
  assert.equal(httpsRes.pageType, "external");

  const bareDomain = resolveAddressInput("github.com");
  assert.equal(bareDomain.kind, "external");
  assert.equal(bareDomain.url, "https://github.com/");

  const httpUpgrade = resolveAddressInput("http://example.com/docs");
  assert.equal(httpUpgrade.url, "https://example.com/docs");

  const searchRes = resolveAddressInput("React Native architecture");
  assert.equal(searchRes.kind, "search");
  assert.equal(searchRes.query, "React Native architecture");
  assert.equal(searchRes.pageType, "search");

  const resumeRes = resolveAddressInput("resume");
  assert.equal(resumeRes.kind, "portfolio");
  assert.equal(resumeRes.url, "portfolio://resume");
  assert.equal(resumeRes.pageType, "pdf");

  const jikelezaRes = resolveAddressInput("portfolio://projects/jikeleza");
  assert.equal(jikelezaRes.kind, "portfolio");
  assert.equal(jikelezaRes.url, "portfolio://projects/jikeleza");

  const faceonnAlias = resolveAddressInput("faceonn");
  assert.equal(faceonnAlias.kind, "external");
  assert.equal(faceonnAlias.url, "https://faceonn.com");

  const faceonnCaseStudy = resolveAddressInput("portfolio://projects/faceonn");
  assert.equal(faceonnCaseStudy.kind, "portfolio");
  assert.equal(faceonnCaseStudy.url, "portfolio://projects/faceonn");

  // Security: javascript:, data:, vbscript:, embedded credentials, malformed URLs
  for (const dangerous of [
    "javascript:alert(1)",
    "JAVASCRIPT:void(0)",
    "data:text/html,<script>alert(1)</script>",
    "vbscript:msgbox(1)",
    "file:///etc/passwd",
  ]) {
    assert.equal(isUnsafeProtocol(dangerous), true);
    const blocked = resolveAddressInput(dangerous);
    assert.equal(blocked.kind, "invalid");
    assert.equal(blocked.pageType, "invalid");
  }

  const credsBlocked = resolveAddressInput("https://user:pass@evil.example.com");
  assert.equal(credsBlocked.kind, "invalid");
  assert.equal(credsBlocked.error.code, "UNSAFE_CREDENTIALS");

  const malformed = resolveAddressInput("https://");
  assert.equal(malformed.kind, "invalid");

  assert.equal(getSecurityInfo("https://github.com").isSecure, true);
  assert.equal(getSecurityInfo("http://example.com").isSecure, false);
});

test("Test 2: Search engine endpoint validates queries, returns honest unconfigured fallback, and executes real mockable fetches", async () => {
  assert.equal(sanitizeSearchQuery("  React\u0000 Native  "), "React Native");

  const emptyRes = await executeWebSearch({ query: "   ", env: {} });
  assert.equal(emptyRes.status, 400);

  // When no API key is configured, returns configured: false with no fabricated results
  const unconfigured = await executeWebSearch({
    query: "React Native performance optimization",
    env: {},
  });
  assert.equal(unconfigured.status, 200);
  assert.equal(unconfigured.body.configured, false);
  assert.deepEqual(unconfigured.body.results, []);
  assert.ok(unconfigured.body.fallbackUrl.includes("React%20Native"));

  // SearchManager handles unconfigured JSON response gracefully
  const clientRes = await executeTabSearch({
    tabId: "tab-test-1",
    query: "React Native",
    fetchImpl: async () => ({
      ok: true,
      status: 200,
      headers: { get: () => "application/json" },
      json: async () => unconfigured.body,
    }),
  });
  assert.equal(clientRes.status, "unconfigured");
  assert.deepEqual(clientRes.results, []);

  // SearchManager handles real structured results cleanly
  const okClientRes = await executeTabSearch({
    tabId: "tab-test-2",
    query: "TypeScript",
    fetchImpl: async () => ({
      ok: true,
      status: 200,
      headers: { get: () => "application/json" },
      json: async () => ({
        configured: true,
        provider: "brave",
        providerLabel: "Brave Search",
        page: 1,
        hasMore: false,
        results: [
          {
            title: "TypeScript Documentation",
            url: "https://www.typescriptlang.org",
            displayUrl: "typescriptlang.org",
            siteName: "TypeScript",
            description: "Typed JavaScript at any scale.",
          },
        ],
      }),
    }),
  });
  assert.equal(okClientRes.status, "success");
  assert.equal(okClientRes.results.length, 1);
  assert.equal(okClientRes.results[0].url, "https://www.typescriptlang.org");
});

test("Test 3 & 4: Per-tab navigation history (Back/Forward) and Multi-Tab lifecycle (New/Close/Reopen/Reorder)", async () => {
  const mem = createMemoryStorage();
  setSafariStorageForTests(mem);
  useSafariStore.getState().resetStoreForTests();

  const store = useSafariStore.getState();
  const initialTab = store.getActiveTab();
  assert.equal(initialTab.url, START_PAGE_URL);
  assert.equal(canTabGoBack(initialTab), false);

  await store.navigate("portfolio://about");
  await store.navigate("portfolio://projects/jikeleza");
  await store.navigate("portfolio://resume");

  let active = useSafariStore.getState().getActiveTab();
  assert.equal(active.url, "portfolio://resume");
  assert.equal(canTabGoBack(active), true);
  assert.equal(canTabGoForward(active), false);

  useSafariStore.getState().goBack();
  active = useSafariStore.getState().getActiveTab();
  assert.equal(active.url, "portfolio://projects/jikeleza");
  assert.equal(canTabGoForward(active), true);

  useSafariStore.getState().goForward();
  active = useSafariStore.getState().getActiveTab();
  assert.equal(active.url, "portfolio://resume");

  // Multi-tab isolation & reorder & close/reopen
  const tab2 = useSafariStore.getState().newTab("portfolio://contact");
  const tab3 = useSafariStore.getState().newTab("portfolio://articles");
  assert.equal(useSafariStore.getState().tabs.length, 3);
  assert.equal(useSafariStore.getState().activeTabId, tab3.id);

  // Reorder tab3 (index 2) to index 0
  useSafariStore.getState().reorderTabs(2, 0);
  const reorderedIds = useSafariStore.getState().tabs.map((t) => t.id);
  assert.equal(reorderedIds[0], tab3.id);

  // Close tab2 and reopen it
  useSafariStore.getState().closeTab(tab2.id);
  assert.equal(useSafariStore.getState().tabs.length, 2);
  useSafariStore.getState().reopenClosedTab();
  assert.equal(useSafariStore.getState().tabs.length, 3);
  assert.ok(
    useSafariStore.getState().tabs.some((t) => t.url === "portfolio://contact")
  );
});

test("Test 5 & 6: Portfolio Resource Registry includes Resume PDF and all configured projects", () => {
  assert.equal(portfolioResources.resume.url, "/files/resume.pdf");
  const projectIds = portfolioResources.projects.map((p) => p.id);
  for (const required of [
    "jikeleza",
    "ek-pehal",
    "faceonn",
  ]) {
    assert.ok(projectIds.includes(required), `Missing project ${required}`);
  }
  assert.ok(!projectIds.includes("chainvault"));
  assert.ok(!projectIds.includes("ai-resume-analyzer"));
  const faceonnProj = portfolioResources.projects.find((p) => p.id === "faceonn");
  assert.equal(faceonnProj.liveUrl, "https://faceonn.com");
  assert.equal(faceonnProj.demoCredentials.email, "demo@gmail.com");
  assert.equal(faceonnProj.demoCredentials.password, "demo@123");
});

test("Test 7 & 8: Bookmarks and History persist to storage and reload cleanly", async () => {
  const mem = createMemoryStorage();
  setSafariStorageForTests(mem);
  useSafariStore.getState().resetStoreForTests();

  await useSafariStore.getState().navigate("portfolio://projects/faceonn");
  useSafariStore.getState().addBookmark({
    title: "Faceonn Project",
    url: "portfolio://projects/faceonn",
    folderId: "favorites",
  });

  // Simulate reload from storage
  const reloaded = loadPersistedSafariState();
  assert.ok(
    reloaded.bookmarks.some((b) => b.url === "portfolio://projects/faceonn")
  );
  assert.ok(
    reloaded.history.some((h) => h.url === "portfolio://projects/faceonn")
  );
  assert.ok(
    reloaded.tabs.some((t) => t.url === "portfolio://projects/faceonn")
  );
});

test("Test 9: Private browsing isolates history and never persists private tabs", async () => {
  const mem = createMemoryStorage();
  setSafariStorageForTests(mem);
  useSafariStore.getState().resetStoreForTests();

  const historyBefore = useSafariStore.getState().history.length;
  useSafariStore.getState().switchTabGroup("private");
  await useSafariStore.getState().navigate("portfolio://projects/ek-pehal");

  // Private visit must NOT appear in history
  assert.equal(useSafariStore.getState().history.length, historyBefore);
  assert.ok(
    !useSafariStore
      .getState()
      .history.some((h) => h.url === "portfolio://projects/ek-pehal")
  );

  // Persisted session must NOT contain private tabs
  const rawSession = JSON.parse(mem.getItem(SAFARI_STORAGE_KEYS.session));
  assert.ok(!rawSession.tabs.some((t) => t.isPrivate || t.groupId === "private"));

  // Closing private session removes private tabs cleanly
  useSafariStore.getState().closePrivateSession();
  assert.ok(!useSafariStore.getState().tabs.some((t) => t.isPrivate));
});

test("Test 11b: Backend embed header evaluation & SSRF protection", async () => {
  const makeHeaders = (obj) => ({
    get: (k) => obj[k.toLowerCase()] || null,
  });

  const denyCheck = evaluateEmbedHeaders(makeHeaders({ "x-frame-options": "DENY" }));
  assert.equal(denyCheck.embeddable, false);

  const cspCheck = evaluateEmbedHeaders(
    makeHeaders({ "content-security-policy": "default-src 'self'; frame-ancestors 'self'" })
  );
  assert.equal(cspCheck.embeddable, false);

  const openCheck = evaluateEmbedHeaders(makeHeaders({}));
  assert.equal(openCheck.embeddable, true);

  // SSRF protection rejects private/loopback/metadata addresses
  const loopback = await checkExternalPage("http://127.0.0.1:8080/secret");
  assert.equal(loopback.status, 400);

  const metadata = await checkExternalPage("http://169.254.169.254/latest/meta-data");
  assert.equal(metadata.status, 400);

  const suggestions = buildAddressSuggestions({
    input: "jike",
    history: [],
    bookmarks: useSafariStore.getState().bookmarks,
    frequentlyVisited: [],
  });
  assert.ok(suggestions.some((s) => s.url.includes("jikeleza")));
});
