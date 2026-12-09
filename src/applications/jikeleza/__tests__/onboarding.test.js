import assert from "node:assert/strict";
import fs from "node:fs";
import path from "node:path";
import test from "node:test";

import { ONBOARDING_SLIDES } from "../data/jikelezaDemoData.js";
import { useJikelezaPreviewStore } from "../store/jikelezaPreviewStore.js";

test("ONBOARDING_SLIDES match Jikeleza copy and existing public assets", () => {
  assert.equal(ONBOARDING_SLIDES.length, 3);

  assert.deepEqual(
    ONBOARDING_SLIDES.map((s) => [s.titleTop, s.titleBottom]),
    [
      ["Travel In", "Absolute Comfort"],
      ["Ride with", "Complete Safety"],
      ["Easy Pay", "Zero Hassle"],
    ]
  );

  for (const slide of ONBOARDING_SLIDES) {
    assert.ok(slide.image.startsWith("/images/apps/jikeleza/onboarding"));
    const assetPath = path.resolve("public", slide.image.replace(/^\/+/, ""));
    assert.equal(fs.existsSync(assetPath), true, `Missing asset: ${assetPath}`);
  }
});

test("Jikeleza store onboarding slide navigation, skip/complete, and reset work", () => {
  const store = useJikelezaPreviewStore.getState();
  store.resetAll();
  store.navigate("onboarding");

  assert.equal(useJikelezaPreviewStore.getState().screen, "onboarding");
  assert.equal(useJikelezaPreviewStore.getState().onboardingIndex, 0);

  store.setOnboardingIndex(1);
  assert.equal(useJikelezaPreviewStore.getState().onboardingIndex, 1);

  store.setOnboardingIndex(2);
  assert.equal(useJikelezaPreviewStore.getState().onboardingIndex, 2);

  store.completeOnboarding();
  assert.equal(useJikelezaPreviewStore.getState().screen, "auth");

  store.resetAll();
  assert.equal(useJikelezaPreviewStore.getState().screen, "splash");
  assert.equal(useJikelezaPreviewStore.getState().onboardingIndex, 0);
});

test("Role selection prefills passenger/driver phone and progresses through OTP, verification success, and enable location", () => {
  const store = useJikelezaPreviewStore.getState();
  store.resetAll();
  store.completeOnboarding();

  assert.equal(useJikelezaPreviewStore.getState().screen, "auth");
  assert.equal(useJikelezaPreviewStore.getState().authStep, "role-selection");

  // Passenger flow: 820000001
  store.proceedFromRoleSelection("passenger");
  assert.equal(useJikelezaPreviewStore.getState().role, "passenger");
  assert.equal(useJikelezaPreviewStore.getState().authPhone, "820000001");
  assert.equal(useJikelezaPreviewStore.getState().authStep, "login");

  // Back to role selection and switch to Driver: 820000002
  assert.equal(store.goBack(), true);
  assert.equal(useJikelezaPreviewStore.getState().authStep, "role-selection");

  store.proceedFromRoleSelection("driver");
  assert.equal(useJikelezaPreviewStore.getState().role, "driver");
  assert.equal(useJikelezaPreviewStore.getState().authPhone, "820000002");
  assert.equal(useJikelezaPreviewStore.getState().authStep, "login");

  // Send OTP -> Verification Success -> Enable Location -> Home
  store.sendAuthOtp();
  assert.equal(useJikelezaPreviewStore.getState().authStep, "otp");

  store.completeOtpVerification();
  assert.equal(useJikelezaPreviewStore.getState().authStep, "verification-success");

  store.finishVerificationSuccess();
  assert.equal(useJikelezaPreviewStore.getState().authStep, "enable-location");

  store.finishLocationPrompt(true);
  assert.equal(useJikelezaPreviewStore.getState().locationPermissionGranted, true);
  assert.equal(useJikelezaPreviewStore.getState().isAuthenticated, true);
  assert.equal(useJikelezaPreviewStore.getState().screen, "home");
  assert.equal(useJikelezaPreviewStore.getState().role, "driver");

  // Verify copied auth assets exist
  for (const file of [
    "login_car_bg.webp",
    "login_tick.webp",
    "login_girl.webp",
    "login_driver.webp",
    "login_bottom.webp",
    "login_bg.webp",
    "gift_login.webp",
    "login_security_lock.webp",
    "google_shield_base.webp",
    "referral_people.webp",
    "otp_illustration.webp",
    "google.png",
  ]) {
    assert.equal(
      fs.existsSync(path.resolve("public/images/apps/jikeleza", file)),
      true,
      `Missing auth asset: ${file}`
    );
  }
});
