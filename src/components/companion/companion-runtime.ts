import {
  CompanionBehavior, SectionFocus, arrive, chooseDock, distance, frameDelta, isTap, passivePose, within,
  type Area, type Bounds, type Movement, type Point,
} from "./companion-behavior";
import { activeModal, elevateOverlay, mapSections, measureViewport, readProtection, visibleArea, visibleFocus, type CompanionSignal } from "./companion-scene";
import type { CompanionDirection, CompanionState } from "./companion.types";

const origin = { x: 0, y: 0 };
const areaForContext: Partial<Record<CompanionSignal["context"], Area>> = { portrait: "hero", card: "hero" };
const quietAfter = 24000;

export function mountCompanion(root: HTMLElement, element: HTMLElement, hit: HTMLButtonElement, initialRoute: string) {
  const listeners = new AbortController();
  const options = { signal: listeners.signal, passive: true };
  const reduced = matchMedia("(prefers-reduced-motion: reduce)");
  const coarse = matchMedia("(pointer: coarse)");
  const behavior = new CompanionBehavior();
  const sections = new SectionFocus();
  let nodes = mapSections();
  let route = initialRoute;
  let modal: HTMLDialogElement | undefined;
  let chat = false;
  let hidden = document.hidden;
  let started = false;
  let scrolling = false;
  let flight = false;
  let clear = true;
  let currentSignal: CompanionSignal | null = null;
  let look: Point | undefined;
  let pointer: Point | null = null;
  let pointerAt = 0;
  let direction: CompanionDirection = "left";
  let facingAt = -1000;
  let quietUntil = performance.now() + quietAfter;
  let last = 0;
  let frame = 0;
  let layoutTimer = 0;
  let sectionTimer = 0;
  let wakeTimer = 0;
  let hoverTimer = 0;
  let entranceTimer = 0;
  let geometryTimer = 0;
  let held: (Point & { time: number; id: number }) | null = null;
  let lastTap = -1000;
  let hovered: Element | null = null;
  let previousChapter: Element | null = null;
  let viewport = measureViewport(root);
  let protectedAreas: Bounds[] = [];
  let radius = 22;
  let target: Point | undefined;
  let body: Movement = { position: origin, velocity: origin };

  function dataset(key: string, value: string) {
    if (element.dataset[key] !== value) element.dataset[key] = value;
  }

  function hitability(moving = flight) {
    const enabled = started && clear && !hidden && !scrolling && !modal && !moving;
    if (element.hasAttribute("data-interactive") !== enabled) {
      element.toggleAttribute("data-interactive", enabled);
      hit.tabIndex = enabled ? 0 : -1;
    }
  }

  function place() {
    const speed = Math.hypot(body.velocity.x, body.velocity.y);
    const lean = reduced.matches ? 0 : Math.max(-9, Math.min(9, body.velocity.x * .026));
    const lift = reduced.matches ? 0 : Math.min(coarse.matches ? 3 : 9, speed * .018);
    element.style.transform = `translate3d(${body.position.x.toFixed(2)}px,${(body.position.y - lift).toFixed(2)}px,0) translate(-50%,-50%)`;
    element.style.setProperty("--companion-bank", `${lean.toFixed(2)}deg`);
  }

  function turn(x: number, now: number, deadZone = 22) {
    const dx = x - body.position.x;
    if (Math.abs(dx) < deadZone || now - facingAt < 240) return;
    const next: CompanionDirection = dx < 0 ? "left" : "right";
    if (next === direction) return;
    direction = next;
    facingAt = now;
    dataset("direction", next);
  }

  function updatePose(now: number) {
    behavior.expire(now);
    if (!behavior.active) {
      currentSignal = null;
      look = undefined;
    }
    const area = sections.current ?? "hero";
    const reaction = behavior.active;
    const speed = Math.hypot(body.velocity.x, body.velocity.y);
    const quiet = !chat && !modal && now >= quietUntil;
    const moving = flight && speed > 35;
    let pose: CompanionState = quiet ? "SLEEP" : passivePose[area];
    if (chat || modal) pose = "INSPECT";
    if (moving) pose = speed > 300 && !coarse.matches ? "RUN" : "WALK";
    if (reaction && (!moving || reaction.context === "direct")) pose = reaction.pose;
    dataset("pose", pose);
    dataset("context", reaction?.context ?? (chat ? "chat" : area));
    dataset("area", area);
    dataset("behavior", reaction?.context === "direct" ? "reacting" : flight ? "flying" :
      quiet ? "sleeping" : reaction ? "observing" : "resting");
    dataset("moving", String(flight));
    if (moving) turn(body.position.x + body.velocity.x * .2, now, 18);
    else if (look) turn(look.x, now);
    hitability();
    window.clearTimeout(wakeTimer);
    if (hidden) return;
    const deadline = Math.min(reaction?.expires ?? Infinity, quiet ? Infinity : quietUntil > now ? quietUntil : Infinity);
    if (deadline < Infinity && !flight) wakeTimer = window.setTimeout(() => updatePose(performance.now()), Math.max(12, deadline - now + 4));
  }

  function tick(now: number) {
    frame = 0;
    if (hidden || !target) return;
    const dt = last ? frameDelta(now - last) : 1 / 60;
    last = now;
    body = arrive(body, target, dt, coarse.matches ? 11 : 8.75);
    body.position = within(body.position, viewport, radius + 3);
    flight = distance(body.position, target) > .65 || Math.hypot(body.velocity.x, body.velocity.y) > 7;
    place();
    updatePose(now);
    if (flight) frame = requestAnimationFrame(tick);
    else last = 0;
  }

  function setTarget(point: Point) {
    if (!target || reduced.matches) {
      body = { position: point, velocity: origin };
      flight = false;
      cancelAnimationFrame(frame);
      frame = 0;
      last = 0;
    } else if (distance(body.position, point) > 5 || frame) {
      flight = true;
      if (!frame && !hidden) frame = requestAnimationFrame(tick);
    } else {
      point = body.position;
    }
    target = point;
    place();
    updatePose(performance.now());
  }

  function dock(focus?: Point) {
    const compact = coarse.matches || innerWidth < 640;
    const decision = chooseDock({
      viewport, radius, compact, mobileChat: Boolean(modal && chat),
      current: target ?? undefined, focus, protectedAreas,
    });
    clear = decision.clear;
    element.toggleAttribute("data-yielding", !clear);
    if (started) setTarget(decision.point);
  }

  function acknowledge(signal: CompanionSignal) {
    if (hidden || !started) return;
    const now = performance.now();
    const next = behavior.react(signal.context, signal.key, now);
    if (!next) return;
    quietUntil = now + quietAfter;
    currentSignal = signal;
    look = visibleFocus(signal, viewport);
    if (next.travel !== "none" && look) {
      window.clearTimeout(geometryTimer);
      geometryTimer = window.setTimeout(() => {
        if (behavior.active !== next || !currentSignal) return;
        look = visibleFocus(currentSignal, viewport);
        refresh(false, look);
      }, signal.context === "knowledge" || signal.context === "studio" ? 300 : 120);
    }
    if (look) turn(look.x, now);
    updatePose(now);
  }

  function refresh(considerSection = true, focus?: Point) {
    if (hidden || !started) return;
    viewport = measureViewport(root);
    const pixels = parseFloat(getComputedStyle(element).width) || 44;
    radius = pixels * .5;
    const nextModal = activeModal();
    if (nextModal !== modal) {
      modal = nextModal;
      elevateOverlay(root);
    }
    protectedAreas = readProtection(nodes, viewport, modal);
    const area = visibleArea(nodes, viewport, route);
    const now = performance.now();
    if (considerSection) {
      if (sections.consider(area, now)) {
        if (area !== "hero") quietUntil = now + quietAfter;
        const signal = currentSignal;
        const contextArea = signal ? areaForContext[signal.context] ?? signal.context : null;
        if (signal && signal.context !== "direct" && signal.context !== "chat" &&
          (signal.anchor ? !visibleFocus(signal, viewport) : contextArea !== area)) {
          behavior.cancel();
          currentSignal = null;
        }
        if (area === "contact") acknowledge({ context: "contact", key: "arrival" });
      } else if (sections.current !== area) {
        window.clearTimeout(sectionTimer);
        sectionTimer = window.setTimeout(() => refresh(), 285);
      }
      if (sections.current === "chapters" && area === "chapters") {
        const chapter = document.querySelector('[data-chapters] [aria-current="step"]');
        if (chapter && chapter !== previousChapter) {
          previousChapter = chapter;
          acknowledge({ context: "chapters", key: chapter.querySelector("h3")?.textContent ?? "timeline", anchor: chapter });
        }
      }
    }
    if (currentSignal?.anchor && !visibleFocus(currentSignal, viewport)) {
      behavior.cancel();
      currentSignal = null;
    }
    // During a scroll we keep the existing dock and re-evaluate once the viewport settles.
    scrolling = false;
    dock(focus);
  }

  function refreshSoon(delay = 90) {
    if (hidden) return;
    window.clearTimeout(layoutTimer);
    layoutTimer = window.setTimeout(() => refresh(), delay);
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
    refresh();
    if (target && !reduced.matches) {
      const dock = target;
      body = { position: within({ x: dock.x + 8, y: dock.y + 12 }, viewport, radius + 3), velocity: origin };
      setTarget(dock);
    }
    element.toggleAttribute("data-ready", true);
  }

  const loaderObserver = new MutationObserver(() => entry());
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
    acknowledge({ context: next.startsWith("/work/") ? "project" : "work", key: next, anchor: document.querySelector(".case-study-visual") });
    refreshSoon(125);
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
      if (chat) acknowledge({ context: "chat", key: "open", anchor: document.querySelector(".chat-heading") });
      refresh(false, chat ? undefined : { x: viewport.right, y: viewport.bottom });
    } else if (type === "studio-glance" && behavior.active?.context === "studio") {
      const x = (data as { x?: number } | undefined)?.x;
      if (typeof x === "number" && Number.isFinite(x)) turn(x, performance.now());
    } else if (type === "notes-open") {
      acknowledge({ context: "notes", key: String(data ?? "note"), anchor });
    } else if (type === "command-trigger" && data === "hamster") {
      acknowledge({ context: "direct", key: "command" });
    }
  }

  function hover(event: PointerEvent) {
    if (event.pointerType !== "mouse" || !(event.target instanceof Element)) return;
    const node = event.target.closest("[data-dot-portrait],[data-companion-hit]");
    if (!node || hovered === node || window.getSelection()?.type === "Range") return;
    hovered = node;
    window.clearTimeout(hoverTimer);
    const direct = node === hit;
    hoverTimer = window.setTimeout(() => {
      if (hovered === node && node.isConnected) {
        acknowledge({ context: direct ? "nearby" : "portrait", key: direct ? "character" : "portrait", anchor: node });
      }
    }, direct ? 35 : 430);
  }

  function leave(event: PointerEvent) {
    if (hovered && event.target instanceof Node && hovered.contains(event.target) &&
        !(event.relatedTarget instanceof Node && hovered.contains(event.relatedTarget))) {
      hovered = null;
      window.clearTimeout(hoverTimer);
    }
  }

  function glance(event: PointerEvent) {
    if (event.pointerType !== "mouse" || hidden || reduced.matches || !started || flight) return;
    const now = performance.now();
    if (now - pointerAt < 120) return;
    const next = { x: event.clientX, y: event.clientY };
    pointerAt = now;
    pointer = pointer ? { x: pointer.x * .36 + next.x * .64, y: pointer.y * .36 + next.y * .64 } : next;
    if (distance(pointer, body.position) < 112 && !behavior.active) turn(pointer.x, now, 24);
  }

  function clicked(event: MouseEvent) {
    if (event.target instanceof Element) {
      const portrait = event.target.closest("[data-dot-portrait]");
      if (portrait) acknowledge({ context: "portrait", key: "portrait", anchor: portrait });
    }
  }

  hit.addEventListener("pointerdown", event => {
    held = { x: event.clientX, y: event.clientY, time: performance.now(), id: event.pointerId };
  }, options);
  hit.addEventListener("pointerup", event => {
    if (held?.id !== event.pointerId) return;
    const now = performance.now();
    lastTap = isTap(held, { x: event.clientX, y: event.clientY, time: now }) ? now : -1000;
    held = null;
  }, options);
  hit.addEventListener("pointercancel", () => { held = null; lastTap = -1000; }, options);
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
  reduced.addEventListener("change", () => { if (started) refresh(false); }, options);
  document.addEventListener("visibilitychange", () => {
    hidden = document.hidden;
    element.toggleAttribute("data-suspended", hidden);
    hitability();
    if (hidden) {
      cancelAnimationFrame(frame);
      frame = 0;
      last = 0;
      window.clearTimeout(wakeTimer);
      window.clearTimeout(hoverTimer);
      hovered = null;
      behavior.cancel();
    } else if (!started) entry();
    else refreshSoon(25);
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
      for (const timer of [wakeTimer, layoutTimer, sectionTimer, hoverTimer, entranceTimer, geometryTimer]) window.clearTimeout(timer);
      if (typeof root.hidePopover === "function" && root.matches(":popover-open")) root.hidePopover();
    },
  };
}
