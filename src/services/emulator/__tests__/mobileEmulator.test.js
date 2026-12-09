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

test("Swairaj guest feed, polls, comments, and demo-only report isolation work", () => {
  const sStore = useSwairajPreviewStore.getState();
  sStore.resetAll();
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
});

test("Portfolio window manager and Dock register Jikeleza & Swairaj without duplicates", () => {
  assert.ok(WINDOW_CONFIG.jikeleza);
  assert.ok(WINDOW_CONFIG.swairaj);
  assert.equal(WINDOW_CONFIG.jikeleza.isOpen, false);
  assert.equal(WINDOW_CONFIG.swairaj.isOpen, false);

  const desktopStoreSrc = fs.readFileSync(
    path.resolve("src/store/desktopStore.js"),
    "utf8"
  );
  assert.match(desktopStoreSrc, /jikeleza:\s*"Jikeleza"/);
  assert.match(desktopStoreSrc, /swairaj:\s*"Swairaj — Ek Pehal"/);

  const dockSrc = fs.readFileSync(
    path.resolve("src/components/Desktop/Dock.jsx"),
    "utf8"
  );
  assert.match(dockSrc, /id:\s*"jikeleza"/);
  assert.match(dockSrc, /id:\s*"swairaj"/);
  assert.match(dockSrc, /focusOnlyOnReclick:\s*true/);
});
