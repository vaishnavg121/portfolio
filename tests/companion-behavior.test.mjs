import test from "node:test";
import assert from "node:assert/strict";
import { ActivityClock, CompanionBehavior, SectionFocus, arrive, chooseDestination, chooseDock, distance, frameDelta, isTap, overlaps } from "../src/components/companion/companion-behavior.ts";

test("inactivity schedules exploration, short rests, and a temporary nap followed by travel", () => {
  const clock = new ActivityClock();
  clock.resume(0);
  assert.equal(clock.advance(3700, false), null);
  const steps = Array.from({ length: 11 }, () => clock.advance(clock.nextAt, false));
  assert.ok(steps.filter(step => step.kind === "explore").length >= 6);
  assert.ok(steps.some(step => step.kind === "rest"));
  const nap = steps.findIndex(step => step.kind === "nap");
  assert.ok(nap > 0);
  assert.equal(steps[nap + 1].kind, "explore");
  clock.pause();
  assert.equal(clock.advance(120000, false), null);
  clock.resume(120000);
  assert.equal(clock.advance(120500, false), null);
  assert.equal(clock.advance(123750, true), null);
  assert.ok(clock.advance(124650, false));
});

test("a deliberate subsystem selection interrupts a section arrival or ambient visit", () => {
  const behavior = new CompanionBehavior();
  assert.equal(behavior.react("portrait", "rim", 0, "ambient").priority, 1);
  assert.equal(behavior.react("studio", "entry", 40, "arrival").priority, 2);
  assert.equal(behavior.react("robotics", "chassis", 50).travel, "observe");
  assert.equal(behavior.react("contact", "entry", 70, "arrival"), null);
  assert.equal(behavior.react("direct", "pet", 100).travel, "play");
});

test("observation can leave a safe dock and approach an interior landmark without covering a control", () => {
  const current = { x: 1340, y: 805 };
  const focus = { x: 980, y: 382 };
  const control = { left: 999, top: 319, right: 1143, bottom: 411 };
  const outcome = chooseDestination({ viewport: { left:0, top:0, right:1440, bottom:900 },
    radius: 45, current, focus, critical:[control], protectedAreas:[], compact:false, kind:"observe" });
  assert.ok(outcome.x > 250 && outcome.x < 1200);
  assert.ok(distance(outcome, focus) < distance(current, focus));
  assert.equal(overlaps(outcome,49,control), false);
});

test("mobile play stays short and the approach can move through a decorative region", () => {
  const current = { x: 358, y: 765 };
  const viewport = { left:0, top:48, right:390, bottom:828 };
  const control = { left:320, top:699, right:390, bottom:727 };
  const outcome = chooseDestination({ viewport, radius:22, current, focus:{ x:300,y:775 },
    critical:[control], protectedAreas:[viewport], compact:true, kind:"play" });
  assert.ok(distance(outcome,current)>=23 && distance(outcome,current)<=87);
  assert.equal(overlaps(outcome,26,control),false);
});

test("direct interaction interrupts a studio reaction without waking again after it expires", () => {
  const behavior = new CompanionBehavior();
  assert.equal(behavior.react("studio", "finance", 0).pose, "INSPECT");
  assert.equal(behavior.react("nearby", "cursor", 50), null);
  const wave = behavior.react("direct", "tap", 90);
  assert.equal(wave.pose, "WAVE");
  assert.equal(behavior.react("studio", "robotics", 150), null);
  behavior.expire(wave.expires);
  assert.equal(behavior.active, null);
  assert.equal(behavior.react("direct", "tap", wave.expires).pose, "SURPRISED");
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
