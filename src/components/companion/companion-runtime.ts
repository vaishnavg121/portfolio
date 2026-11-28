import {
  ActivityClock, CompanionBehavior, SectionFocus, arrive, chooseDestination, chooseDock, distance, frameDelta, isTap,
  overlaps, passivePose, within, type Bounds, type Movement, type Point, type Reaction,
} from "./companion-behavior";
import {
  activeModal, elevateOverlay, mapSections, measureViewport, readProtection, visibleArea, visibleFocus, visibleLandmark,
  type CompanionSignal,
} from "./companion-scene";
import type { CompanionDirection, CompanionState } from "./companion.types";

const origin: Point = { x: 0, y: 0 };
type Activity = "settled" | "exploring" | "resting" | "napping";

export function mountCompanion(root: HTMLElement, element: HTMLElement, hit: HTMLButtonElement, initialRoute: string) {
  const listeners = new AbortController();
  const options = { signal: listeners.signal, passive: true };
  const reduced = matchMedia("(prefers-reduced-motion: reduce)");
  const coarse = matchMedia("(pointer: coarse)");
  const behavior = new CompanionBehavior();
  const sections = new SectionFocus();
  const clock = new ActivityClock();

  let nodes = mapSections(), route = initialRoute;
  let modal: HTMLDialogElement | undefined;
  let chat = false, hidden = document.hidden, started = false, scrolling = false;
  let flight = false, activity: Activity = "settled";
  let currentSignal: CompanionSignal | null = null;
  let look: Point | undefined;
  let returnPoint: Point | undefined;
  let visitUntil = 0, visitNumber = 0;

  let direction: CompanionDirection = "left", facingAt = -1000;
  let last = 0, frame = 0, layoutTimer = 0, sectionTimer = 0, wakeTimer = 0;
  let hoverTimer = 0, pointerTimer = 0, entranceTimer = 0, geometryTimer = 0;
  let previousChapter: Element | null = null, hovered: Element | null = null;
  let pointer: Point | null = null, pointerAt = 0, pointerSpeed = 0;
  let held: (Point & { time: number; id: number }) | null = null;
  let lastTap = -1000;

  let viewport = measureViewport(root), radius = 22;
  let protectedAreas: Bounds[] = [], critical: Bounds[] = [];
  let target: Point | undefined;
  let position: Point = origin, lift = 0, span = 0;
  let body: Movement = { position: origin, velocity: origin };
  const compact = () => coarse.matches || innerWidth < 640;
  const blocked = (point: Point, padding = 4) => critical.some(rect => overlaps(point, radius + padding, rect));
  const canExplore = () => started && !hidden && !reduced.matches && !chat && !modal;

  function dataset(key: string, value: string) {
    if (element.dataset[key] !== value) element.dataset[key] = value;
  }

  function hitability() {
    const enabled = started && !hidden && !scrolling && !modal && !blocked(position);
    if (element.hasAttribute("data-interactive") !== enabled) {
      element.toggleAttribute("data-interactive", enabled);
      hit.tabIndex = enabled ? 0 : -1;
    }
  }

  function place() {
    position = within({ x: body.position.x, y: body.position.y - lift }, viewport, radius + 3);
    const lean = reduced.matches ? 0 : Math.max(-14, Math.min(14, body.velocity.x * .042));
    element.style.transform = `translate3d(${position.x.toFixed(2)}px,${position.y.toFixed(2)}px,0) translate(-50%,-50%)`;
    element.style.setProperty("--companion-bank", `${lean.toFixed(2)}deg`);
  }

  function turn(x: number, now: number, deadZone = 22) {
    const dx = x - position.x;
    if (Math.abs(dx) < deadZone || now - facingAt < 260) return;
    const next: CompanionDirection = dx < 0 ? "left" : "right";
    if (next === direction) return;
    direction = next;
    facingAt = now;
    dataset("direction", next);
  }

  function show(now: number) {
    const area = sections.current ?? "hero";
    const reaction = behavior.active;
    const speed = Math.hypot(body.velocity.x, body.velocity.y);
    const flying = flight && speed > 25;
    let pose: CompanionState = passivePose[area];
    if (chat || modal) pose = "INSPECT";
    else if (activity === "napping") pose = "SLEEP";
    if (flying) pose = speed > 265 && !compact() ? "RUN" : "WALK";
    if (reaction && (!flying || reaction.context === "direct")) pose = reaction.pose;
    if (pose === "SLEEP" && reaction?.context === "studio" && activity !== "napping") pose = "READ";
    dataset("pose", pose);
    dataset("context", reaction?.context ?? (chat ? "chat" : area));
    dataset("area", area);
    dataset("activity", activity);
    dataset("behavior", reaction?.context === "direct" ? "reacting" : activity === "exploring" ? "exploring" :
      flight ? "flying" : activity === "napping" ? "sleeping" : reaction ? "observing" : "resting");
    dataset("moving", String(flight));
    if (flying) turn(position.x + body.velocity.x * .22, now, 12);
    else if (look) turn(look.x, now);
    hitability();
  }

  function schedule(now = performance.now()) {
    window.clearTimeout(wakeTimer);
    if (hidden || !started) return;
    const deadline = Math.min(behavior.active?.expires ?? Infinity, visitUntil || Infinity, canExplore() ? clock.nextAt : Infinity);
    if (deadline < Infinity) wakeTimer = window.setTimeout(service, Math.max(10, deadline - now + 4));
  }

  function tick(now: number) {
    frame = 0;
    if (hidden || !target) return;
    const dt = last ? frameDelta(now - last) : 1 / 60;
    last = now;
    body = arrive(body, target, dt, compact() ? 8.9 : 7.7);
    body.position = within(body.position, viewport, radius + 3);
    const remaining = distance(body.position, target);
    const ratio = span ? Math.max(0, 1 - remaining / span) : 1;
    const crest = Math.min(compact() ? 24 : 56, span * .23) * Math.sin(Math.PI * ratio);
    lift += (crest - lift) * (1 - Math.exp(-16 * dt));
    flight = remaining > .65 || Math.hypot(body.velocity.x, body.velocity.y) > 7 || lift > .5;
    if (!flight) { lift = 0; last = 0; }
    place();
    show(now);
    if (flight) frame = requestAnimationFrame(tick);
  }

  function setTarget(point: Point) {
    if (target && distance(point, target) < 2 && flight && !reduced.matches) {
      if (!frame && !hidden) frame = requestAnimationFrame(tick);
      return;
    }
    span = distance(body.position, point);
    if (!target || reduced.matches) {
      body = { position: point, velocity: origin };
      lift = 0;
      flight = false;
      cancelAnimationFrame(frame);
      frame = 0;
      last = 0;
    } else if (span > 5 || frame) {
      flight = true;
      if (!frame && !hidden) frame = requestAnimationFrame(tick);
    } else {
      point = body.position;
    }
    target = point;
    place();
    show(performance.now());
  }

  function dock(preferred?: Point) {
    const decision = chooseDock({
      viewport, radius, compact: compact(), mobileChat: Boolean(modal && chat),
      current: preferred ?? target, protectedAreas,
    });
    element.toggleAttribute("data-yielding", !decision.clear);
    setTarget(decision.point);
  }

  function endVisit(preferred?: Point) {
    visitUntil = 0;
    const resume = preferred ?? returnPoint;
    returnPoint = undefined;
    dock(resume);
  }

  function visit(kind: "observe" | "explore" | "play", focus: Point | undefined, until: number, variation: number) {
    const point = chooseDestination({
      viewport, radius, current: position, focus, critical, protectedAreas, compact: compact(), kind, variation,
    });
    if (!point) return false;
    if (kind === "play") returnPoint ??= target;
    else returnPoint = undefined;
    visitUntil = until;
    element.removeAttribute("data-yielding");
    setTarget(point);
    return true;
  }

  function service() {
    const now = performance.now();
    behavior.expire(now);
    if (!behavior.active) { currentSignal = null; look = undefined; }
    if (visitUntil && visitUntil <= now) {
      endVisit();
      if (activity === "exploring") activity = "settled";
    }
    if (canExplore() && !held) {
      const next = clock.advance(now, scrolling || Boolean(behavior.active) || flight);
      if (next?.kind === "nap" || next?.kind === "rest") {
        activity = next.kind === "nap" ? "napping" : "resting";
        endVisit();
      } else if (next?.kind === "explore") {
        const area = sections.current ?? "hero";
        activity = "exploring";
        const landmark = visibleLandmark(area, viewport, next.visit);
        const roamingFocus = landmark ? visibleFocus({ context: area, key: "landmark", ...landmark }, viewport) : undefined;
        const moved = visit(next.far ? "observe" : "explore", roamingFocus, now + (next.far ? 2700 : 2100), next.visit);
        if (moved && landmark) {
          behavior.react(area, "visit-" + (next.visit % 5), now, "ambient");
          look = roamingFocus;
        }
      }
    }
    show(now);
    if (held && clock.nextAt <= now) {
      // A press may become a page scroll. Let the gesture settle before moving again.
      window.clearTimeout(wakeTimer);
      wakeTimer = window.setTimeout(service, 250);
      return;
    }
    schedule(now);
  }

  function approach(signal: CompanionSignal, reaction: Reaction, variation: number) {
    if (!canExplore() || behavior.active !== reaction) return;
    if (scrolling) {
      geometryTimer = window.setTimeout(() => approach(signal, reaction, variation), 155);
      return;
    }
    look = visibleFocus(signal, viewport);
    if (reaction.travel === "play") {
      visit("play", look, reaction.expires + 160, variation);
    } else if (reaction.travel === "observe" && look) {
      visit("observe", look, reaction.expires + 250, variation);
    }
    show(performance.now());
    schedule();
  }

  function acknowledge(signal: CompanionSignal) {
    if (hidden || !started || (modal && signal.context !== "chat")) return;
    const now = performance.now();
    const reaction = behavior.react(signal.context, signal.key, now, signal.intent);
    if (!reaction) return;
    if (reaction.intent === "selection" || reaction.intent === "hover") clock.interact(now);
    if (signal.context !== "chat") activity = "settled";
    currentSignal = signal;
    look = visibleFocus(signal, viewport);
    if (look) turn(look.x, now);
    show(now);
    window.clearTimeout(geometryTimer);
    if (reaction.travel !== "none" && signal.key !== "character" && canExplore()) {
      const variation = visitNumber++;
      const delay = signal.context === "studio" ? 220 : signal.context === "knowledge" ? 290 :
        signal.context === "project" || signal.context === "work" ? 130 : 52;
      geometryTimer = window.setTimeout(() => approach(signal, reaction, variation), delay);
    }
    schedule(now);
  }

  function refresh(considerSection = true) {
    if (hidden || !started) return;
    viewport = measureViewport(root);
    radius = (parseFloat(getComputedStyle(element).width) || 44) * .5;
    const nextModal = activeModal();
    if (nextModal !== modal) {
      modal = nextModal;
      elevateOverlay(root);
      if (modal) { clock.pause(); endVisit(); activity = "resting"; }
      else if (!chat && !reduced.matches) clock.resume(performance.now(), 2500);
    }
    ({ rectangles: protectedAreas, critical } = readProtection(nodes, viewport, modal));
    const area = visibleArea(nodes, viewport, route);
    const now = performance.now();
    const remainingSignal = currentSignal;
    if (remainingSignal?.anchor && !visibleFocus(remainingSignal, viewport)) {
      behavior.cancel();
      currentSignal = null;
      look = undefined;
      endVisit();
    }
    scrolling = false;
    if (!visitUntil || !target || blocked(target) || distance(target, within(target, viewport, radius + 5)) > 2) endVisit();
    if (considerSection && sections.consider(area, now)) {
      if (target && !behavior.active && area !== "hero") {
        const landmark = visibleLandmark(area, viewport);
        if (landmark) acknowledge({ context: area, key: "arrival", intent: "arrival", ...landmark });
      }
    } else if (considerSection && sections.current !== area) {
      window.clearTimeout(sectionTimer);
      sectionTimer = window.setTimeout(refresh, 280);
    }
    if (sections.current === "chapters" && area === "chapters") {
      const chapter = document.querySelector('[data-chapters] [aria-current="step"]');
      if (chapter && chapter !== previousChapter) {
        previousChapter = chapter;
        const marker = chapter.querySelector("[data-chapter-marker]");
        acknowledge({ context: "chapters", key: chapter.querySelector("h3")?.textContent ?? "timeline", intent: "arrival", anchor: marker ?? chapter });
      }
    } else previousChapter = null;
    show(now);
    schedule(now);
  }

  function refreshSoon(delay = 90) {
    if (hidden) return;
    window.clearTimeout(layoutTimer);
    layoutTimer = window.setTimeout(refresh, delay);
  }

  function onScroll() {
    scrolling = true;
    hitability();
    refreshSoon(155);
  }

  function entry() {
    if (started || hidden || document.documentElement.hasAttribute("data-entry-pending")) return;
    started = true;
    elevateOverlay(root);
    if (canExplore()) clock.resume(performance.now());
    refresh();
    if (target && canExplore()) {
      const dockPoint = target;
      body = { position: within({ x: dockPoint.x + (compact() ? 13 : 27), y: dockPoint.y + 26 }, viewport, radius + 3), velocity: origin };
      setTarget(dockPoint);
    }
    element.toggleAttribute("data-ready", true);
  }

  const loaderObserver = new MutationObserver(entry);
  loaderObserver.observe(document.documentElement, { attributes: true, attributeFilter: ["data-entry-pending"] });
  const dialogs = new MutationObserver(() => {
    if (!started || hidden) return;
    if (activeModal() !== modal) refresh(false);
    else refreshSoon();
  });
  dialogs.observe(document.body, { subtree: true, attributes: true, attributeFilter: ["open"] });
  const intersection = new IntersectionObserver(() => refreshSoon(), { rootMargin: "-38% 0px -38% 0px" });
  const resize = new ResizeObserver(() => refreshSoon());
  for (const { node } of nodes) intersection.observe(node);
  const layout = document.querySelector(".portfolio-content");
  if (layout) resize.observe(layout);

  function routeChanged(next: string) {
    if (next === route) return;
    route = next;
    nodes = mapSections();
    intersection.disconnect();
    for (const { node } of nodes) intersection.observe(node);
    behavior.cancel();
    currentSignal = null;
    refresh();
    acknowledge({ context: next.startsWith("/work/") ? "project" : "work", key: next, anchor: document.querySelector(".case-study-visual, #work") });
  }

  function contextEvent(event: Event) {
    const signal = (event as CustomEvent<CompanionSignal>).detail;
    if (signal) acknowledge(signal);
    refreshSoon();
  }

  function legacyEvent(event: Event) {
    const { type, target: anchor, data } = (event as CustomEvent<{ type: string; target?: Element; data?: unknown }>).detail ?? {};
    if (type === "chat-open" || type === "chat-close") {
      chat = type === "chat-open";
      behavior.cancel();
      currentSignal = null;
      visitUntil = 0;
      returnPoint = undefined;
      if (chat) clock.pause();
      else if (!reduced.matches) clock.resume(performance.now(), 2450);
      refresh(false);
      if (chat) acknowledge({ context: "chat", key: "open", anchor: document.querySelector(".chat-heading") });
    } else if (type === "studio-glance") {
      const point = data as (Point & { guided?: boolean; key?: string }) | undefined;
      if (!point || !Number.isFinite(point.x) || !Number.isFinite(point.y)) return;
      if (behavior.active?.context === "studio" && !point.guided && currentSignal) {
        const signal = currentSignal;
        signal.look = point;
        look = point;
        turn(point.x, performance.now());
      } else if (point.guided) {
        acknowledge({ context: "studio", key: "packet-" + point.key, anchor: document.querySelector("[data-studio-stage]"), look: point, intent: "arrival" });
      }
    } else if (type === "notes-open") {
      acknowledge({ context: "notes", key: String(data ?? "note"), anchor });
    } else if (type === "command-trigger" && data === "hamster") {
      acknowledge({ context: "direct", key: "command" });
    }
  }

  function hover(event: PointerEvent) {
    if (event.pointerType !== "mouse" || !(event.target instanceof Element)) return;
    const node = event.target.closest("[data-dot-portrait],.hero-card,.rule-item,[data-companion-hit]");
    if (!node || hovered === node || window.getSelection()?.type === "Range") return;
    hovered = node;
    window.clearTimeout(hoverTimer);
    const direct = node === hit;
    function inspect() {
      if (hovered !== node || !node?.isConnected) return;
      if (scrolling) {
        hoverTimer = window.setTimeout(inspect, 160);
        return;
      }
      const context = direct ? "nearby" : node.matches(".hero-card") ? "card" : node.matches(".rule-item") ? "notes" : "portrait";
      const key = direct ? "character" : node.querySelector("[aria-label]")?.getAttribute("aria-label") ?? context;
      const locate = context === "portrait" ? () => portraitRim(node, pointer ?? event) : undefined;
      acknowledge({ context, key, anchor: node, locate, intent: "hover" });
    }
    hoverTimer = window.setTimeout(inspect, direct ? 80 : 430);
  }

  function leave(event: PointerEvent) {
    if (hovered && event.target instanceof Node && hovered.contains(event.target) &&
        !(event.relatedTarget instanceof Node && hovered.contains(event.relatedTarget))) {
      hovered = null;
      window.clearTimeout(hoverTimer);
    }
  }

  function glance(event: PointerEvent) {
    if (event.pointerType !== "mouse" || !canExplore() || scrolling) return;
    const now = performance.now(), delta = now - pointerAt;
    if (delta < 68) return;
    const next = { x: event.clientX, y: event.clientY };
    pointerSpeed = pointer ? distance(pointer, next) * 1000 / Math.min(delta, 350) : 0;
    pointerAt = now;
    pointer = pointer && delta < 500 ? { x: pointer.x * .28 + next.x * .72, y: pointer.y * .28 + next.y * .72 } : next;
    const gap = distance(pointer, position);
    if (gap < 230 && !behavior.active && !flight) turn(pointer.x, now, 20);
    if (gap < radius + 12 || gap > (compact() ? 140 : 245) || pointerSpeed > 950) {
      window.clearTimeout(pointerTimer);
      pointerTimer = 0;
    } else if (!pointerTimer && !held && !flight) {
      pointerTimer = window.setTimeout(() => {
        pointerTimer = 0;
        if (pointer && canExplore() && !scrolling && distance(pointer, position) < 250) {
          acknowledge({ context: "nearby", key: "cursor", look: pointer, intent: "hover" });
        }
      }, 360);
    }
  }

  function clicked(event: MouseEvent) {
    if (event.target instanceof Element) {
      const portrait = event.target.closest("[data-dot-portrait]");
      if (portrait) acknowledge({ context: "portrait", key: "portrait", anchor: portrait, locate: () => portraitRim(portrait, event) });
    }
  }

  function portraitRim(portrait: Element, input: Point) {
    const rect = portrait.getBoundingClientRect();
    if (!rect.width || !rect.height) return;
    const side = input.x < rect.left + rect.width * .5 ? .16 : .84;
    const y = Math.max(rect.top + rect.height * .22, Math.min(input.y, rect.bottom - rect.height * .18));
    return { x: rect.left + rect.width * side, y };
  }

  hit.addEventListener("pointerdown", event => {
    held = { x: event.clientX, y: event.clientY, time: performance.now(), id: event.pointerId };
    if (event.pointerType === "mouse") hit.setPointerCapture(event.pointerId);
  }, options);
  hit.addEventListener("pointerup", event => {
    if (held?.id !== event.pointerId) return;
    const now = performance.now();
    lastTap = isTap(held, { x: event.clientX, y: event.clientY, time: now }) ? now : -1000;
    held = null;
  }, options);
  hit.addEventListener("pointercancel", () => { held = null; lastTap = -1000; }, options);
  hit.addEventListener("lostpointercapture", () => { held = null; }, options);
  hit.addEventListener("click", event => {
    if (event.detail === 0 || performance.now() - lastTap < 450) acknowledge({ context: "direct", key: "activate" });
    lastTap = -1000;
  }, options);
  window.addEventListener("scroll", onScroll, options);
  window.addEventListener("resize", () => refreshSoon(30), options);
  window.visualViewport?.addEventListener("resize", () => refreshSoon(45), options);
  window.visualViewport?.addEventListener("scroll", onScroll, options);
  window.addEventListener("portfolio:companion", contextEvent, options);
  window.addEventListener("companionInteract", legacyEvent, options);
  window.addEventListener("pointerover", hover, options);
  window.addEventListener("pointerout", leave, options);
  window.addEventListener("pointermove", glance, options);
  window.addEventListener("click", clicked, options);
  coarse.addEventListener("change", () => refreshSoon(30), options);
  reduced.addEventListener("change", () => {
    if (!started) return;
    if (reduced.matches) { clock.pause(); activity = "settled"; visitUntil = 0; }
    else if (canExplore()) clock.resume(performance.now());
    refresh(false);
  }, options);
  document.addEventListener("visibilitychange", () => {
    hidden = document.hidden;
    element.toggleAttribute("data-suspended", hidden);
    hitability();
    if (hidden) {
      cancelAnimationFrame(frame);
      frame = 0;
      last = 0;
      for (const timer of [wakeTimer, hoverTimer, pointerTimer, geometryTimer]) window.clearTimeout(timer);
      pointerTimer = 0;
      hovered = null;
      held = null;
      activity = "settled";
      visitUntil = 0;
      returnPoint = undefined;
      behavior.cancel();
      currentSignal = null;
      clock.pause();
    } else if (!started) entry();
    else {
      if (canExplore()) clock.resume(performance.now(), 2400);
      refreshSoon(25);
    }
  }, options);
  entranceTimer = window.setTimeout(entry, 85);
  return {
    routeChanged,
    destroy() {
      listeners.abort();
      resize.disconnect();
      intersection.disconnect();
      loaderObserver.disconnect();
      dialogs.disconnect();
      cancelAnimationFrame(frame);
      for (const timer of [wakeTimer, layoutTimer, sectionTimer, hoverTimer, pointerTimer, entranceTimer, geometryTimer]) window.clearTimeout(timer);
      if (typeof root.hidePopover === "function" && root.matches(":popover-open")) root.hidePopover();
    },
  };
}
