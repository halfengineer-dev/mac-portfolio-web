import assert from "node:assert/strict";
import fs from "node:fs";
import path from "node:path";
import test from "node:test";

import {
  assertPreviewSafeAction,
  getPreviewConfig,
  PREVIEW_SECURITY_LOCKS,
} from "../previewConfig.js";
import {
  createPreviewStorageAdapter,
  deviceInfoAdapter,
  geolocationAdapter,
} from "../nativeAdapters.js";
import {
  disposePreviewRuntime,
  getActiveRuntimeSnapshot,
  initializePreviewRuntime,
} from "../previewRuntime.js";
import { useEmulatorStore } from "../../../stores/emulatorStore.js";
import { calculateJikelezaFare } from "../../../applications/jikeleza/data/jikelezaDemoData.js";
import { useJikelezaPreviewStore } from "../../../applications/jikeleza/store/jikelezaPreviewStore.js";
import { useSwairajPreviewStore } from "../../../applications/swairaj/store/swairajPreviewStore.js";
import { SWAIRAJ_ONBOARDING_SLIDES } from "../../../applications/swairaj/data/swairajDemoData.js";
import { fetchEkPehalPublicFeed } from "../../../applications/swairaj/services/ekPehalApi.js";
import { WINDOW_CONFIG } from "../../../constants/index.js";

test("previewConfig enforces strict isolation locks and guards actions", () => {
  assert.equal(PREVIEW_SECURITY_LOCKS.allowProductionWrites, false);
  assert.equal(PREVIEW_SECURITY_LOCKS.allowRealPayments, false);
  assert.equal(PREVIEW_SECURITY_LOCKS.allowRealOtp, false);
  assert.equal(PREVIEW_SECURITY_LOCKS.allowPublicReports, false);

  const jik = getPreviewConfig("jikeleza");
  const swa = getPreviewConfig("swairaj");
  assert.equal(jik.enabled, true);
  assert.equal(swa.enabled, true);

  const verdict = assertPreviewSafeAction("jikeleza", "request_demo_ride");
  assert.equal(verdict.allowedInSimulation, true);
  assert.equal(verdict.blockedProductionSideEffect, true);

  assert.throws(() => assertPreviewSafeAction("unknown-app", "write"), /unconfigured/);
});

test("nativeAdapters and previewRuntime isolate storage and lifecycle", () => {
  const s1 = createPreviewStorageAdapter("jikeleza");
  const s2 = createPreviewStorageAdapter("swairaj");
  s1.setItem("token", "demo-1");
  assert.equal(s1.getItem("token"), "demo-1");
  assert.equal(s2.getItem("token"), null);
  s1.clearAll();
  assert.equal(s1.getItem("token"), null);

  assert.equal(deviceInfoAdapter.getProfile("iphone").platform, "ios");
  assert.equal(deviceInfoAdapter.getProfile("android").platform, "android");
  assert.equal(geolocationAdapter.getDemoLocation("jikeleza").latitude, -26.2041);

  const rt = initializePreviewRuntime("jikeleza");
  assert.equal(rt.status, "ready");
  assert.ok(getActiveRuntimeSnapshot("jikeleza"));
  disposePreviewRuntime("jikeleza");
  assert.equal(getActiveRuntimeSnapshot("jikeleza"), null);
});

test("emulatorStore manages device frames, boot phases, and session reset", () => {
  const store = useEmulatorStore.getState();
  store.resetDemoSession("jikeleza");
  assert.equal(useEmulatorStore.getState().apps.jikeleza.deviceProfile, "iphone");
  assert.equal(useEmulatorStore.getState().apps.jikeleza.bootPhase, "preview");

  store.toggleDeviceProfile("jikeleza");
  assert.equal(useEmulatorStore.getState().apps.jikeleza.deviceProfile, "android");

  store.setBootPhase("jikeleza", "ready");
  assert.equal(useEmulatorStore.getState().apps.jikeleza.bootPhase, "ready");
  store.restartApp("jikeleza");
  assert.equal(useEmulatorStore.getState().apps.jikeleza.bootPhase, "loading");
});

test("Jikeleza fare calculation and simulated passenger/driver flows work safely", () => {
  const zeroFares = calculateJikelezaFare(0, 0);
  assert.equal(zeroFares.car, 0);

  const fares = calculateJikelezaFare(10, 20, 1.0, 1.0);
  // Math.ceil((20 + 10*16 + 20*1) * 1.1) -> 221 (exact IEEE-754 parity with fare.ts)
  assert.equal(fares.car, 221);
  assert.ok(fares.cabPremium > fares.car);

  const jStore = useJikelezaPreviewStore.getState();
  jStore.resetAll();
  jStore.enterDemoAs("passenger");
  assert.equal(useJikelezaPreviewStore.getState().screen, "home");

  const startBalance = useJikelezaPreviewStore.getState().walletBalance;
  jStore.topUpDemoWallet(100);
  assert.equal(useJikelezaPreviewStore.getState().walletBalance, startBalance + 100);

  jStore.startRideSelection();
  jStore.requestDemoRide();
  assert.equal(useJikelezaPreviewStore.getState().ridePhase, "searching");
  jStore.advanceDemoRidePhase();
  assert.equal(useJikelezaPreviewStore.getState().ridePhase, "driver_assigned");
  jStore.advanceDemoRidePhase();
  assert.equal(useJikelezaPreviewStore.getState().ridePhase, "arrived");
  jStore.advanceDemoRidePhase();
  assert.equal(useJikelezaPreviewStore.getState().ridePhase, "in_progress");
  jStore.advanceDemoRidePhase();
  assert.equal(useJikelezaPreviewStore.getState().ridePhase, "completed");

  // Driver mode flow
  jStore.switchRole("driver");
  jStore.toggleDriverOnline();
  assert.equal(useJikelezaPreviewStore.getState().driverOnline, true);
  jStore.acceptDriverOffer();
  assert.equal(useJikelezaPreviewStore.getState().driverRidePhase, "to_pickup");
});

test("Ek Pehal onboarding, guest feed, polls, comments, and demo-only report isolation work", () => {
  assert.equal(SWAIRAJ_ONBOARDING_SLIDES.length, 3);
  assert.deepEqual(
    SWAIRAJ_ONBOARDING_SLIDES.map((s) => [s.titleLine1, s.titleLine2]),
    [
      ["Raise Your", "Voice"],
      ["Constructive", "Dialogue"],
      ["Be", "Change"],
    ]
  );

  const sStore = useSwairajPreviewStore.getState();
  sStore.resetAll();
  sStore.navigate("onboarding");
  sStore.setOnboardingIndex(2);
  assert.equal(useSwairajPreviewStore.getState().onboardingIndex, 2);
  sStore.completeOnboarding();
  assert.equal(useSwairajPreviewStore.getState().screen, "feed");
  assert.equal(useSwairajPreviewStore.getState().isGuestMode, true);

  sStore.enterGuestFeed();
  assert.equal(useSwairajPreviewStore.getState().screen, "feed");

  const initialCount = useSwairajPreviewStore.getState().posts.length;
  const firstPost = useSwairajPreviewStore.getState().posts[0];
  const initialSupport = firstPost.supportsCount;

  sStore.toggleSupport(firstPost.id);
  assert.equal(
    useSwairajPreviewStore.getState().posts[0].supportsCount,
    initialSupport + 1
  );

  sStore.voteInPoll("post-3", "opt-1");
  const pollPost = useSwairajPreviewStore.getState().posts.find((p) => p.id === "post-3");
  assert.equal(pollPost.poll.userVotedOptionId, "opt-1");

  sStore.addDemoComment(firstPost.id, "Great civic audit!");
  assert.equal(
    useSwairajPreviewStore.getState().posts[0].commentsCount,
    firstPost.commentsCount + 1
  );

  sStore.submitDemoReport({
    title: "Broken Water Valve in Ward 14",
    description: "Needs repair",
    location: "Sarabha Nagar",
    priority: "high",
    reportType: "issue",
  });
  assert.equal(useSwairajPreviewStore.getState().posts.length, initialCount + 1);
  assert.equal(useSwairajPreviewStore.getState().screen, "feed");

  // Demo OTP login & signup flow
  sStore.startDemoOtpFlow({
    mode: "signup",
    method: "phone",
    phone: "9876543210",
    fullName: "Aarav Sharma",
    role: "leader",
  });
  assert.equal(useSwairajPreviewStore.getState().screen, "otp");
  sStore.completeDemoOtp();
  assert.equal(useSwairajPreviewStore.getState().screen, "feed");
  assert.equal(useSwairajPreviewStore.getState().isGuestMode, false);
  assert.equal(useSwairajPreviewStore.getState().demoUser.name, "Aarav Sharma");
  assert.equal(useSwairajPreviewStore.getState().demoUser.role, "leader");

  // Sidebar linked screens navigation
  const sidebarRoutes = [
    "civic-activity",
    "explore-communities",
    "leaderboard",
    "achievements",
    "impact-points",
    "saved-posts",
    "platform-values",
    "help-support",
    "settings",
    "about",
  ];
  for (const route of sidebarRoutes) {
    sStore.navigate(route);
    assert.equal(useSwairajPreviewStore.getState().screen, route);
  }
  assert.equal(sStore.goBack(), true);
  assert.equal(useSwairajPreviewStore.getState().screen, "settings");
});

test("fetchEkPehalPublicFeed maps live API posts and updates preview store safely", async () => {
  const originalFetch = globalThis.fetch;
  globalThis.fetch = async (url) => {
    assert.match(String(url), /^https:\/\/api\.ekpehalwelfare\.org\/api\/posts\?/);
    return {
      ok: true,
      json: async () => ({
        success: true,
        data: [
          {
            id: 221,
            type: "good_work",
            title: "Village dispensary got new medical equipment",
            content: "New ECG machine and ambulance.",
            image: "posts/221/photo.webp",
            location: "Sangrur",
            likesCount: 258,
            commentsCount: 58,
            repostsCount: 0,
            viewsCount: 7645,
            createdAt: "2026-07-21T10:03:22.474Z",
            author: {
              id: 164,
              username: "rajinder_kaur66",
              name: "Rajinder Kaur",
              image: "https://ui-avatars.com/api/?name=Rajinder+Kaur",
              userType: "volunteer",
            },
            isLiked: false,
          },
        ],
      }),
    };
  };

  try {
    const mapped = await fetchEkPehalPublicFeed({ category: "for-you", size: 5 });
    assert.equal(mapped.length, 1);
    assert.equal(mapped[0].id, "live-221");
    assert.equal(
      mapped[0].image,
      "https://pub-fb4d18ca0789496daa7a24a9725af5d3.r2.dev/posts/221/photo.webp"
    );
    assert.equal(mapped[0].author.name, "Rajinder Kaur");

    const sStore = useSwairajPreviewStore.getState();
    sStore.resetAll();
    await sStore.fetchLiveFeed("for-you", { force: true });
    assert.equal(useSwairajPreviewStore.getState().feedSource, "live");
    assert.equal(
      useSwairajPreviewStore.getState().liveFeedByCategory["for-you"][0].id,
      "live-221"
    );
  } finally {
    globalThis.fetch = originalFetch;
  }
});

test("Portfolio window manager and Dock register Jikeleza & Ek Pehal without duplicates", () => {
  assert.ok(WINDOW_CONFIG.jikeleza);
  assert.ok(WINDOW_CONFIG.swairaj);
  assert.equal(WINDOW_CONFIG.jikeleza.isOpen, false);
  assert.equal(WINDOW_CONFIG.swairaj.isOpen, false);

  const desktopStoreSrc = fs.readFileSync(
    path.resolve("src/store/desktopStore.js"),
    "utf8"
  );
  assert.match(desktopStoreSrc, /jikeleza:\s*"Jikeleza"/);
  assert.match(desktopStoreSrc, /swairaj:\s*"Ek Pehal"/);

  const registrySrc = fs.readFileSync(
    path.resolve("src/constants/appRegistry.js"),
    "utf8"
  );
  assert.match(registrySrc, /id:\s*"jikeleza"/);
  assert.match(registrySrc, /id:\s*"swairaj"/);
  assert.match(registrySrc, /name:\s*"Ek Pehal"/);
  assert.match(registrySrc, /focusOnlyOnReclick:\s*true/);
});
