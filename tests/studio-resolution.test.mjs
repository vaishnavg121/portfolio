import assert from "node:assert/strict";
import test from "node:test";
import { studioPixelRatio } from "../src/sections/research-studio/studio-resolution.ts";

test("inspection increases pixel density within viewport-specific budgets", () => {
  for (const [width, height, desktop, budget] of [[1296, 562, true, 1_790_000], [351, 312, false, 580_000]]) {
    const overview = studioPixelRatio(width, height, 2, desktop, false, false);
    const focus = studioPixelRatio(width, height, 2, desktop, true, false);
    const constrained = studioPixelRatio(width, height, 2, desktop, true, true);
    assert.ok(focus > overview && constrained < focus);
    assert.ok(width * height * focus ** 2 <= budget + 1);
  }
});

test("standard density canvases oversample only once a focus is settled", () => {
  assert.equal(studioPixelRatio(1296, 562, 1, true, false, false), 1);
  assert.equal(studioPixelRatio(1296, 562, 1, true, true, false), 1.2);
  assert.equal(studioPixelRatio(1296, 562, 1, true, true, true), 1);
});
