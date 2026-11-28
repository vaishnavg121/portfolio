import type { Area, Bounds, Context, Intent, Point } from "./companion-behavior";

export type CompanionSignal = {
  context: Context;
  key: string;
  anchor?: Element | null;
  look?: Point;
  intent?: Intent;
  locate?: () => Point | undefined;
};

export function announceCompanion(context: Context, key: string, anchor?: Element | null, locate?: CompanionSignal["locate"], intent?: Intent) {
  window.dispatchEvent(new CustomEvent<CompanionSignal>("portfolio:companion", { detail: { context, key, anchor, locate, intent } }));
}

export function screenCenter(element?: Element | null) {
  const rect = element?.getBoundingClientRect();
  if (rect?.width && rect.height) return { x: rect.left + rect.width / 2, y: rect.top + rect.height / 2 };
}

const areas: [string, Area][] = [
  ["#research-studio", "studio"], ["#github", "github"], ["#work", "work"], ["#knowledge", "knowledge"],
  ["#about", "chapters"], ["#robotics", "robotics"], ["#notes", "notes"], ["#contact", "contact"], ["#hero", "hero"],
];

const controls = "a[href],button,input,select,textarea,[role='tooltip'],[data-companion-critical]";
const attention = "h1,[role='tooltip'],[data-github-tooltip][data-open],#studio-details,.atlas-inspector[data-selection],.chat-panel button,.chat-panel textarea";
const important = `[data-familiar-avoid],[data-familiar-protect],[data-familiar-yield],h1,h2,h3,p,figure,pre,${attention},${controls}`;
const fixed = ".mobile-header,.chat-window[open],#mobile-menu[open],[aria-modal='true'],.portfolio-content > :not(main) > button";
const dialogContent = `h2,h3,p,.chat-heading,form,[aria-live]:not(.sr-only),${controls}`;

export function mapSections(): { node: Element; area: Area }[] {
  return areas.flatMap(([selector, area]) => {
    const node = document.querySelector(selector);
    return node ? [{ node, area }] : [];
  });
}

export function visibleArea(sections: ReturnType<typeof mapSections>, viewport: Bounds, route: string) {
  if (route.startsWith("/work/")) return "project";
  const line = viewport.top + (viewport.bottom - viewport.top) * .47;
  return sections.find(({ node }) => {
    const bounds = node.getBoundingClientRect();
    return bounds.top <= line && bounds.bottom > line;
  })?.area ?? (route.includes("research-studio") ? "studio" : "hero");
}

export function measureViewport(root: HTMLElement): Bounds {
  const viewport = window.visualViewport;
  const { paddingTop, paddingRight, paddingBottom, paddingLeft } = getComputedStyle(root);
  const x = viewport?.offsetLeft ?? 0, y = viewport?.offsetTop ?? 0;
  return {
    left: x + parseFloat(paddingLeft),
    top: y + parseFloat(paddingTop),
    right: x + (viewport?.width ?? innerWidth) - parseFloat(paddingRight),
    bottom: y + (viewport?.height ?? innerHeight) - parseFloat(paddingBottom),
  };
}

export function readProtection(sections: ReturnType<typeof mapSections>, viewport: Bounds, dialog?: HTMLDialogElement) {
  const rectangles: Bounds[] = [];
  const critical: Bounds[] = [];
  const nodes = new Set<Element>();
  if (dialog) {
    for (const node of dialog.querySelectorAll(dialogContent)) nodes.add(node);
  } else {
    for (const node of document.querySelectorAll(fixed)) nodes.add(node);
    const scopes = sections.length ? sections.map(({ node }) => node) : [document.querySelector("main")];
    for (const parent of scopes) {
      if (!parent) continue;
      const bounds = parent.getBoundingClientRect();
      if (bounds.bottom <= viewport.top || bounds.top >= viewport.bottom) continue;
      for (const node of parent.querySelectorAll(important)) nodes.add(node);
    }
    const launcher = document.querySelector('button[aria-label="Ask Vaishnav"]');
    if (launcher) nodes.add(launcher);
  }

  for (const node of nodes) {
    if (node.matches("[data-atlas-marker]:not([data-visible])")) continue;
    const rect = node.getBoundingClientRect();
    if (!rect.width || !rect.height || rect.bottom <= viewport.top || rect.top >= viewport.bottom ||
        rect.right <= viewport.left || rect.left >= viewport.right) continue;
    if (node.matches(".mobile-header") && rect.height < 1) continue;
    const fine = node.matches(controls) && !node.matches(".github-day[tabindex='-1']");
    const space = fine ? 8 : 3;
    const bounds = { left: rect.left - space, top: rect.top - space, right: rect.right + space, bottom: rect.bottom + space };
    rectangles.push(bounds);
    if (fine || node.matches(attention) || node.matches(fixed)) critical.push(bounds);
    if (node.matches("[data-dot-portrait]")) {
      critical.push({
        left: rect.left + rect.width * .28, right: rect.left + rect.width * .72,
        top: rect.top + rect.height * .14, bottom: rect.top + rect.height * .73,
      });
    }
  }
  return { rectangles, critical };
}

export function visibleFocus(signal: CompanionSignal, viewport: Bounds): Point | undefined {
  const target = signal.locate?.() ?? signal.look;
  if (target && target.x >= viewport.left && target.x <= viewport.right && target.y >= viewport.top && target.y <= viewport.bottom) return target;
  if (!signal.anchor) return;
  if (!signal.anchor.isConnected) return;
  const rect = signal.anchor.getBoundingClientRect();
  if (!rect.width || !rect.height || rect.bottom <= viewport.top || rect.top >= viewport.bottom ||
      rect.right <= viewport.left || rect.left >= viewport.right) return;
  return {
    x: (Math.max(rect.left, viewport.left) + Math.min(rect.right, viewport.right)) / 2,
    y: (Math.max(rect.top, viewport.top) + Math.min(rect.bottom, viewport.bottom)) / 2,
  };
}

const landmarks: Record<Area, string[]> = {
  hero: ["[data-dot-portrait]", "#hero .hero-title-block", "#hero .hero-actions", "#hero .hero-deck"],
  studio: ["[data-studio-stage]", "#studio-details", "#research-studio [data-inspect][aria-pressed='true']"],
  github: ["#github .github-calendar-viewport", "#github [aria-pressed='true'][data-github-cell]"],
  work: ["#work .project-scene", "#work .project-sticky"],
  knowledge: ["#knowledge-map", "#knowledge [data-selection]", "#knowledge .atlas-toolbar"],
  chapters: ["[data-chapters] [aria-current='step'] [data-chapter-marker]", "[data-chapters]", "#about h2"],
  robotics: ["#thriveforce-robot [data-linked='true'] [data-companion-pin]", "#thriveforce-robot circle:has(animateMotion)", "#thriveforce-robot", "#thriveforce-topic"],
  notes: ["#notes .rule-item", "#notes h2"],
  contact: ["#contact .contact-actions", "#contact h2"],
  project: [".case-study-visual", "[data-technical-flow] [aria-pressed='true']", "main h1"],
};

export function visibleLandmark(area: Area, viewport: Bounds, variation = 0) {
  const selectors = landmarks[area];
  for (let i = 0; i < selectors.length; i++) {
    const nodes = document.querySelectorAll(selectors[(variation + i) % selectors.length]);
    for (const anchor of nodes) {
      const bounds = anchor.getBoundingClientRect();
      if (bounds.width < 1 || bounds.height < 1 || bounds.bottom < viewport.top + 35 || bounds.top > viewport.bottom - 35 ||
        bounds.right < viewport.left || bounds.left > viewport.right) continue;
      // Favor the rim of large visualizations, keeping the focal point clear.
      const fraction = bounds.width > 220 ? (variation % 3 === 1 ? .24 : .76) : .5;
      const look = { x: bounds.left + bounds.width * fraction, y: bounds.top + bounds.height * .42 };
      if (look.y < viewport.top || look.y > viewport.bottom) return { anchor };
      return { anchor, look };
    }
  }
}

export function activeModal() {
  return Array.from(document.querySelectorAll<HTMLDialogElement>("dialog[open]")).filter(dialog => dialog.matches(":modal")).at(-1);
}

export function elevateOverlay(root: HTMLElement) {
  if (typeof root.showPopover !== "function") return;
  if (root.matches(":popover-open")) root.hidePopover();
  root.showPopover();
}
