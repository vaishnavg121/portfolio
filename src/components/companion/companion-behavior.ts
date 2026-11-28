import type { CompanionState } from "./companion.types";

export type Point = { x: number; y: number };
export type Bounds = { left: number; top: number; right: number; bottom: number };
export type Area = "hero" | "studio" | "github" | "work" | "knowledge" | "chapters" | "robotics" | "notes" | "contact" | "project";
export type Context = Area | "portrait" | "card" | "chat" | "direct" | "nearby" | "safety";
export type Intent = "selection" | "hover" | "arrival" | "ambient";
type Travel = "observe" | "play" | "none";

type Cue = { pose: CompanionState; priority: number; hold: number; cooldown: number; travel: Travel };
const cues: Record<Context, Cue> = {
  direct: { pose: "WAVE", priority: 6, hold: 1150, cooldown: 0, travel: "play" },
  safety: { pose: "IDLE", priority: 7, hold: 280, cooldown: 0, travel: "none" },
  chat: { pose: "INSPECT", priority: 5, hold: 900, cooldown: 0, travel: "none" },
  studio: { pose: "INSPECT", priority: 4, hold: 1850, cooldown: 2600, travel: "observe" },
  knowledge: { pose: "INSPECT", priority: 4, hold: 1900, cooldown: 2400, travel: "observe" },
  robotics: { pose: "INSPECT", priority: 4, hold: 1530, cooldown: 1900, travel: "observe" },
  project: { pose: "INSPECT", priority: 4, hold: 1540, cooldown: 1500, travel: "observe" },
  card: { pose: "WAVE", priority: 4, hold: 1180, cooldown: 1900, travel: "observe" },
  work: { pose: "INSPECT", priority: 4, hold: 1440, cooldown: 1900, travel: "observe" },
  github: { pose: "INSPECT", priority: 4, hold: 1320, cooldown: 2500, travel: "observe" },
  contact: { pose: "WAVE", priority: 4, hold: 1220, cooldown: 7000, travel: "observe" },
  chapters: { pose: "READ", priority: 4, hold: 1350, cooldown: 2900, travel: "observe" },
  notes: { pose: "READ", priority: 4, hold: 1350, cooldown: 2800, travel: "observe" },
  portrait: { pose: "INSPECT", priority: 4, hold: 1480, cooldown: 3500, travel: "observe" },
  hero: { pose: "IDLE", priority: 4, hold: 1000, cooldown: 1800, travel: "observe" },
  nearby: { pose: "INSPECT", priority: 3, hold: 1000, cooldown: 3600, travel: "play" },
};

const studioPoses: Record<string, CompanionState> = {
  agentic: "READ", markets: "READ", television: "INSPECT", lounge: "SLEEP",
};
const directPoses: CompanionState[] = ["WAVE", "SURPRISED", "INSPECT"];

export const passivePose: Record<Area, CompanionState> = {
  hero: "IDLE", studio: "IDLE", github: "IDLE", work: "IDLE", knowledge: "IDLE",
  chapters: "READ", robotics: "IDLE", notes: "READ", contact: "IDLE", project: "READ",
};

export type Reaction = Cue & { context: Context; intent: Intent; key: string; expires: number };

export class CompanionBehavior {
  active: Reaction | null = null;
  private recent = new Map<string, number>();
  private directPose = 0;

  react(context: Context, key: string, now: number, intent: Intent = "selection") {
    const cue = cues[context];
    const id = `${intent}:${context}:${key}`;
    const priority = intent === "ambient" ? 1 : intent === "arrival" ? 2 : intent === "hover" ? 3 : cue.priority;
    this.expire(now);
    const current = this.active;
    if (current && (priority < current.priority ||
      (current.key === id && context !== "direct" && context !== "safety"))) return null;
    if ((this.recent.get(id) ?? 0) > now) return null;
    for (const [name, until] of this.recent) if (until <= now) this.recent.delete(name);
    if (cue.cooldown) this.recent.set(id, now + cue.cooldown);
    const pose = context === "direct" ? directPoses[this.directPose++ % directPoses.length]
      : context === "studio" && intent === "selection" ? studioPoses[key] ?? cue.pose : cue.pose;
    this.active = { ...cue, priority, pose, context, intent, key: id, expires: now + cue.hold };
    return this.active;
  }

  expire(now: number) {
    if (this.active && this.active.expires <= now) this.active = null;
  }

  cancel() {
    this.active = null;
  }
}

export class ActivityClock {
  nextAt = Infinity;
  private lastInteraction = 0;
  private lastNap = -Infinity;
  private visits = 0;

  resume(now: number, delay = 3750) {
    this.lastInteraction = now;
    this.nextAt = now + delay;
  }

  interact(now: number) {
    this.lastInteraction = now;
    this.nextAt = now + 4600;
  }

  pause() { this.nextAt = Infinity; }

  advance(now: number, busy: boolean) {
    if (now < this.nextAt) return null;
    if (busy) {
      this.nextAt = now + 900;
      return null;
    }
    const visit = this.visits++;
    if (now - this.lastInteraction >= 28500 && now - this.lastNap >= 39000) {
      this.lastNap = now;
      this.nextAt = now + 2600;
      return { kind: "nap", visit } as const;
    }
    if (visit % 5 === 3) {
      this.nextAt = now + 2900;
      return { kind: "rest", visit } as const;
    }
    const pauses = [4900, 6250, 5550, 6800, 5100];
    this.nextAt = now + pauses[visit % pauses.length];
    return { kind: "explore", visit, far: visit % 3 === 2 } as const;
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

export function chooseDestination({
  viewport, radius, current, focus, critical, protectedAreas, compact, kind, variation = 0,
}: {
  viewport: Bounds; radius: number; current: Point; focus?: Point; critical: readonly Bounds[];
  protectedAreas: readonly Bounds[]; compact: boolean; kind: "observe" | "explore" | "play"; variation?: number;
}): Point | undefined {
  const inset = radius + 9;
  const min = kind === "play" ? 23 : compact ? 29 : 42;
  const reach = kind === "play" ? (compact ? 87 : 132)
    : kind === "explore" ? (compact ? 176 : 340) : (compact ? 250 : 615);
  const points: Point[] = [];
  const target = focus ?? current;
  const leg = distance(current, target);
  if (leg > 1) {
    const ratio = Math.min(.76, reach * .82 / leg);
    points.push({ x: current.x + (target.x - current.x) * ratio, y: current.y + (target.y - current.y) * ratio });
  }
  for (const center of [target, current]) {
    for (const ring of [radius + 25, radius * 2 + 44, reach * .76]) {
      for (let turn = 0; turn < 8; turn++) {
        const angle = (turn + variation * .37) * Math.PI / 4;
        points.push({ x: center.x + Math.cos(angle) * ring, y: center.y + Math.sin(angle) * ring * .84 });
      }
    }
  }
  let best: Point | undefined;
  let lowest = Infinity;
  for (const candidate of points) {
    const point = within(candidate, viewport, inset);
    const legs = distance(point, current), offset = distance(point, target);
    if (legs < min || legs > reach || critical.some(rect => overlaps(point, radius + 4, rect))) continue;
    if (focus && offset < radius + 15) continue;
    const busy = protectedAreas.some(rect => overlaps(point, radius + 2, rect));
    const intended = kind === "play" ? reach * .53 : kind === "observe" ? Math.min(leg * .66, reach * .76) : reach * .63;
    const score = Math.abs(legs - intended) * .48 + (focus ? offset * (kind === "play" ? .18 : .64) : 0) +
      (busy ? (compact ? 38 : 69) : 0);
    if (score < lowest) { best = point; lowest = score; }
  }
  return best;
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
