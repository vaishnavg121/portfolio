import test from "node:test";
import assert from "node:assert/strict";
import { CompanionBehavior, SectionFocus, arrive, chooseDock, frameDelta, isTap, overlaps } from "../src/components/companion/companion-behavior.ts";

test("direct interaction interrupts a studio reaction without waking again after it expires", () => {
  const behavior = new CompanionBehavior();
  assert.equal(behavior.react("studio", "finance", 0).pose, "INSPECT");
  assert.equal(behavior.react("nearby", "cursor", 50), null);
  assert.equal(behavior.react("direct", "tap", 90).pose, "WAVE");
  assert.equal(behavior.react("studio", "robotics", 150), null);
  behavior.expire(1100);
  assert.equal(behavior.active, null);
  assert.equal(behavior.react("direct", "tap", 1100).pose, "SURPRISED");
});

test("duplicates cool down while a newly selected workstation can immediately retarget", () => {
  const behavior = new CompanionBehavior();
  behavior.react("studio", "systems", 0);
  assert.equal(behavior.react("studio", "systems", 300), null);
  assert.equal(behavior.react("studio", "finance", 320).context, "studio");
  behavior.cancel();
  assert.equal(behavior.react("studio", "systems", 1400), null);
  assert.ok(behavior.react("studio", "systems", 2700));
});

test("the same movement elapsed at 60 and 120 Hz produces the same arrival", () => {
  const start = { position: { x: 32, y: 51 }, velocity: { x: 0, y: 0 } };
  const end = { x: 302, y: 190 };
  const a = Array.from({ length: 24 }).reduce(body => arrive(body, end, 1 / 60, 8), start);
  const b = Array.from({ length: 48 }).reduce(body => arrive(body, end, 1 / 120, 8), start);
  assert.ok(Math.abs(a.position.x - b.position.x) < .00001);
  assert.ok(Math.abs(a.position.y - b.position.y) < .00001);
  assert.equal(frameDelta(5000), .05);
});

test("retargeting carries velocity and settles at the replacement destination", () => {
  let body = { position: { x: 40, y: 40 }, velocity: { x: 0, y: 0 } };
  for (let i = 0; i < 10; i++) body = arrive(body, { x: 220, y: 40 }, 1 / 60, 8);
  const next = arrive(body, { x: 45, y: 90 }, .001, 8);
  assert.ok(next.velocity.x > 0);
  assert.ok(next.position.x > body.position.x);
  for (let i = 0; i < 160; i++) body = arrive(body, { x: 45, y: 90 }, 1 / 60, 8);
  assert.deepEqual(body, { position: { x: 45, y: 90 }, velocity: { x: 0, y: 0 } });
});

test("docking prefers an already safe position and avoids registered controls", () => {
  const viewport = { left: 0, top: 50, right: 390, bottom: 800 };
  const base = { viewport, radius: 22, compact: true, mobileChat: false };
  const current = { x: 351, y: 747 };
  assert.deepEqual(chooseDock({ ...base, current, protectedAreas: [] }).point, current);
  const blocked = { left: 305, top: 705, right: 390, bottom: 795 };
  const decision = chooseDock({ ...base, current, protectedAreas: [blocked] });
  assert.equal(decision.clear, true);
  assert.equal(overlaps(decision.point, 27, blocked), false);
  assert.equal(chooseDock({ ...base, current, protectedAreas: [viewport] }).clear, false);
});

test("a section must stay relevant through the dwell interval", () => {
  const focus = new SectionFocus();
  assert.equal(focus.consider("hero", 0), true);
  assert.equal(focus.consider("studio", 500), false);
  assert.equal(focus.consider("hero", 660), false);
  assert.equal(focus.consider("studio", 700), false);
  assert.equal(focus.consider("studio", 980), true);
});

test("tap classification rejects scrolling and held gestures", () => {
  const start = { x: 20, y: 42, time: 100 };
  assert.equal(isTap(start, { x: 25, y: 45, time: 200 }), true);
  assert.equal(isTap(start, { x: 20, y: 57, time: 230 }), false);
  assert.equal(isTap(start, { x: 20, y: 42, time: 700 }), false);
});
