import assert from "node:assert/strict";
import test from "node:test";
import { ESSENTIAL_DESKTOP_ASSETS, HELLO_GREETINGS } from "../config/greetings.js";
import { INITIALIZATION_STEPS, STARTUP_STATES } from "../types/startupTypes.js";

test("Startup greetings include expanded multilingual suite with cursive Liquid Glass Latin & RTL scripts", () => {
  const requiredWords = [
    "hello",
    "नमस्ते",
    "ਸਤ ਸ੍ਰੀ ਅਕਾਲ",
    "নমস্কার",
    "வணக்கம்",
    "bonjour",
    "hola",
    "ciao",
    "hallo",
    "olá",
    "merhaba",
    "jambo",
    "привет",
    "γεια σου",
    "مرحباً",
    "שלום",
    "สวัสดี",
    "こんにちは",
    "안녕하세요",
    "你好",
    "welcome",
  ];

  const words = HELLO_GREETINGS.map((g) => g.word);
  for (const w of requiredWords) {
    assert.ok(words.includes(w), `Missing required greeting: ${w}`);
  }

  // Arabic & Hebrew must use RTL writing direction
  for (const rtlId of ["ar", "he"]) {
    const item = HELLO_GREETINGS.find((g) => g.id === rtlId);
    assert.equal(item?.dir, "rtl");
  }

  // Latin greetings use rounded monoline cursive font matching the screenshot
  for (const latinId of ["en-hello", "fr", "es", "it", "de", "pt", "tr", "sw", "en-welcome"]) {
    const item = HELLO_GREETINGS.find((g) => g.id === latinId);
    assert.equal(item?.fontClass, "startup-font-cursive");
  }

  // Finale greeting ("welcome") holds slightly longer
  const finale = HELLO_GREETINGS[HELLO_GREETINGS.length - 1];
  assert.equal(finale.word, "welcome");
  assert.equal(finale.isFinale, true);
  assert.ok(finale.holdDuration >= 0.8);
});

test("Startup initialization steps advance monotonically to 100% without regression", () => {
  assert.equal(INITIALIZATION_STEPS.length, 7);
  let prev = 0;
  for (const step of INITIALIZATION_STEPS) {
    assert.ok(step.pct > prev, `Expected ${step.pct} > ${prev}`);
    assert.ok(step.label.length > 0);
    prev = step.pct;
  }
  assert.equal(prev, 100);

  assert.equal(STARTUP_STATES.BOOTING, "booting");
  assert.equal(STARTUP_STATES.HELLO, "hello");
  assert.equal(STARTUP_STATES.TRANSITIONING, "transitioning");
  assert.equal(STARTUP_STATES.DESKTOP_READY, "desktopReady");
  assert.ok(ESSENTIAL_DESKTOP_ASSETS.length >= 8);
});
