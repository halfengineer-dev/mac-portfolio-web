import assert from "node:assert/strict";
import test from "node:test";
import {
  DEFAULT_DOCK_ORDER,
  areDockOrdersEqual,
  normalizeDockOrder,
  reorderDockOrder,
} from "../dockConfig.js";

test("normalizeDockOrder deduplicates, strips unknown IDs, and appends missing defaults", () => {
  const normalized = normalizeDockOrder([
    "terminal",
    "unknown-app",
    "safari",
    "terminal",
    123,
  ]);

  assert.equal(normalized[0], "terminal");
  assert.equal(normalized[1], "safari");
  assert.equal(normalized.length, DEFAULT_DOCK_ORDER.length);
  assert.equal(new Set(normalized).size, DEFAULT_DOCK_ORDER.length);
  assert.ok(!normalized.includes("unknown-app"));
  assert.ok(normalized.includes("finder"));
});

test("reorderDockOrder moves items accurately and guards invalid indices", () => {
  const sample = ["a", "b", "c", "d"];

  assert.deepEqual(reorderDockOrder(sample, 0, 2), ["b", "c", "a", "d"]);
  assert.deepEqual(reorderDockOrder(sample, 3, 1), ["a", "d", "b", "c"]);
  assert.equal(reorderDockOrder(sample, 1, 1), sample);
  assert.equal(reorderDockOrder(sample, -1, 2), sample);
  assert.equal(reorderDockOrder(sample, 1, 99), sample);
});

test("areDockOrdersEqual compares order arrays strictly", () => {
  assert.equal(areDockOrdersEqual(["a", "b"], ["a", "b"]), true);
  assert.equal(areDockOrdersEqual(["a", "b"], ["b", "a"]), false);
  assert.equal(areDockOrdersEqual(["a"], ["a", "b"]), false);
});

test("DEFAULT_DOCK_ORDER excludes vscode/notion/youtube and centers major projects", () => {
  assert.ok(!DEFAULT_DOCK_ORDER.includes("vscode"));
  assert.ok(!DEFAULT_DOCK_ORDER.includes("notion"));
  assert.ok(!DEFAULT_DOCK_ORDER.includes("youtube"));

  const jIdx = DEFAULT_DOCK_ORDER.indexOf("jikeleza");
  const sIdx = DEFAULT_DOCK_ORDER.indexOf("swairaj");
  const fIdx = DEFAULT_DOCK_ORDER.indexOf("faceonn");
  assert.ok(jIdx > 0 && sIdx === jIdx + 1 && fIdx === sIdx + 1);
});
