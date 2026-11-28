import type { CompanionState } from "./companion.types";

export type Point = { x: number; y: number };
export type Bounds = { left: number; top: number; right: number; bottom: number };
export type Area = "hero" | "studio" | "github" | "work" | "knowledge" | "chapters" | "robotics" | "notes" | "contact" | "project";
export type Context = Area | "portrait" | "card" | "chat" | "direct" | "nearby" | "safety";

type Cue = { pose: CompanionState; priority: number; hold: number; cooldown: number; travel: boolean };
const cues: Record<Context, Cue> = {
  direct: { pose: "WAVE", priority: 5, hold: 950, cooldown: 0, travel: false },
  safety: { pose: "IDLE", priority: 5, hold: 280, cooldown: 0, travel: false },
  chat: { pose: "INSPECT", priority: 4, hold: 900, cooldown: 0, travel: false },
  studio: { pose: "INSPECT", priority: 4, hold: 1150, cooldown: 2600, travel: true },
  knowledge: { pose: "INSPECT", priority: 4, hold: 1100, cooldown: 2400, travel: true },
  robotics: { pose: "INSPECT", priority: 4, hold: 950, cooldown: 2100, travel: false },
  project: { pose: "INSPECT", priority: 4, hold: 950, cooldown: 1800, travel: true },
  card: { pose: "WAVE", priority: 3, hold: 650, cooldown: 2400, travel: false },
  work: { pose: "INSPECT", priority: 3, hold: 950, cooldown: 2400, travel: false },
  github: { pose: "INSPECT", priority: 3, hold: 750, cooldown: 3300, travel: false },
  contact: { pose: "WAVE", priority: 2, hold: 850, cooldown: 12000, travel: false },
  chapters: { pose: "READ", priority: 2, hold: 820, cooldown: 3800, travel: false },
  notes: { pose: "READ", priority: 2, hold: 800, cooldown: 2700, travel: false },
  portrait: { pose: "INSPECT", priority: 2, hold: 1050, cooldown: 5200, travel: false },
  hero: { pose: "IDLE", priority: 1, hold: 550, cooldown: 1800, travel: false },
  nearby: { pose: "INSPECT", priority: 1, hold: 650, cooldown: 4250, travel: false },
};

const studioPoses: Record<string, CompanionState> = {
  agentic: "READ", markets: "READ", television: "INSPECT", lounge: "SLEEP",
};
const directPoses: CompanionState[] = ["WAVE", "SURPRISED", "INSPECT"];

export const passivePose: Record<Area, CompanionState> = {
  hero: "IDLE", studio: "IDLE", github: "IDLE", work: "IDLE", knowledge: "IDLE",
  chapters: "READ", robotics: "IDLE", notes: "READ", contact: "IDLE", project: "READ",
};

export type Reaction = Cue & { context: Context; key: string; expires: number };

export class CompanionBehavior {
  active: Reaction | null = null;
  private recent = new Map<string, number>();
  private directPose = 0;

  react(context: Context, key: string, now: number) {
    const cue = cues[context];
    const id = `${context}:${key}`;
    this.expire(now);
    const current = this.active;
    if (current && (cue.priority < current.priority ||
      (current.key === id && context !== "direct" && context !== "safety"))) return null;
    if ((this.recent.get(id) ?? 0) > now) return null;
    for (const [name, until] of this.recent) if (until <= now) this.recent.delete(name);
    if (cue.cooldown) this.recent.set(id, now + cue.cooldown);
    const pose = context === "direct" ? directPoses[this.directPose++ % directPoses.length]
      : context === "studio" ? studioPoses[key] ?? cue.pose : cue.pose;
    this.active = { ...cue, pose, context, key: id, expires: now + cue.hold };
    return this.active;
  }

  expire(now: number) {
    if (this.active && this.active.expires <= now) this.active = null;
  }

  cancel() {
    this.active = null;
  }
}

export const frameDelta = (milliseconds: number) => Math.max(0, Math.min(milliseconds / 1000, .05));
export const distance = (a: Point, b: Point) => Math.hypot(b.x - a.x, b.y - a.y);
const clamp = (value: number, min: number, max: number) => Math.max(min, Math.min(max, value));

export type Movement = { position: Point; velocity: Point };
export function arrive(body: Movement, target: Point, dt: number, frequency: number): Movement {
  const decay = Math.exp(-frequency * dt);
  const coordinates = (position: number, velocity: number, end: number) => {
    const offset = position - end;
    const slope = velocity + frequency * offset;
    return {
      position: end + (offset + slope * dt) * decay,
      velocity: (velocity - frequency * slope * dt) * decay,
    };
  };
  const x = coordinates(body.position.x, body.velocity.x, target.x);
  const y = coordinates(body.position.y, body.velocity.y, target.y);
  const next = { position: { x: x.position, y: y.position }, velocity: { x: x.velocity, y: y.velocity } };
  if (distance(next.position, target) < .6 && Math.hypot(x.velocity, y.velocity) < 7) {
    return { position: target, velocity: { x: 0, y: 0 } };
  }
  return next;
}

export const within = (point: Point, viewport: Bounds, half: number): Point => ({
  x: clamp(point.x, viewport.left + half, Math.max(viewport.left + half, viewport.right - half)),
  y: clamp(point.y, viewport.top + half, Math.max(viewport.top + half, viewport.bottom - half)),
});

export function overlaps(point: Point, half: number, rect: Bounds) {
  return point.x + half > rect.left && point.x - half < rect.right &&
    point.y + half > rect.top && point.y - half < rect.bottom;
}

export function chooseDock({
  viewport, radius, current, focus, protectedAreas, compact, mobileChat,
}: {
  viewport: Bounds; radius: number; current?: Point; focus?: Point;
  protectedAreas: readonly Bounds[]; compact: boolean; mobileChat: boolean;
}) {
  const inset = radius + (compact ? 9 : 13);
  const left = viewport.left + inset, right = viewport.right - inset;
  const floor = viewport.bottom - inset - (mobileChat ? 5 : 0);
  const preferred = { x: right, y: floor - (compact ? 13 : 37) };
  const clear = (point: Point) => !protectedAreas.some(rect => overlaps(point, radius + 5, rect));
  if (current) {
    const clamped = within(current, viewport, inset);
    if (distance(clamped, current) < 2 && clear(current) && !focus) return { point: current, clear: true };
  }
  const candidates = [preferred];
  for (const offset of [0, radius * 2.2, radius * 4.4, radius * 6.6, radius * 8.8]) {
    candidates.push({ x: right, y: floor - offset }, { x: left, y: floor - offset });
  }
  if (current) candidates.push(within(current, viewport, inset));
  const candidatesInFrame = candidates.map(point => within(point, viewport, inset));
  const near = current ?? preferred;
  const score = (point: Point) => distance(point, near) + distance(point, preferred) * .21 +
    (focus ? distance(point, focus) * (compact ? .24 : .6) : 0);
  const best = candidatesInFrame.filter(clear).sort((a, b) => score(a) - score(b))[0];
  if (best) return { point: best, clear: true };
  return { point: within(current ?? preferred, viewport, inset), clear: false };
}

export class SectionFocus {
  current: Area | null = null;
  private pending: Area | null = null;
  private since = 0;

  consider(candidate: Area, now: number, dwell = 270) {
    if (candidate !== this.pending) {
      this.pending = candidate;
      this.since = now;
    }
    if (this.current === candidate || (this.current && now - this.since < dwell)) return false;
    this.current = candidate;
    return true;
  }
}

export const isTap = (start: Point & { time: number }, end: Point & { time: number }) =>
  distance(start, end) <= 9 && end.time - start.time <= 550;
