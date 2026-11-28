import type { Area, Bounds, Context, Point } from "./companion-behavior";

export type CompanionSignal = {
  context: Context;
  key: string;
  anchor?: Element | null;
  look?: Point;
};

export function announceCompanion(context: Context, key: string, anchor?: Element | null) {
  window.dispatchEvent(new CustomEvent<CompanionSignal>("portfolio:companion", { detail: { context, key, anchor } }));
}

const areas: [string, Area][] = [
  ["#research-studio", "studio"], ["#github", "github"], ["#work", "work"], ["#knowledge", "knowledge"],
  ["#about", "chapters"], ["#robotics", "robotics"], ["#notes", "notes"], ["#contact", "contact"], ["#hero", "hero"],
];

const controls = "a[href],button,input,select,textarea,[tabindex],[role='tooltip']";
const important = `[data-familiar-avoid],[data-familiar-protect],[data-familiar-yield],h1,h2,h3,p,figure,pre,${controls}`;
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
    const rect = node.getBoundingClientRect();
    if (!rect.width || !rect.height || rect.bottom <= viewport.top || rect.top >= viewport.bottom ||
        rect.right <= viewport.left || rect.left >= viewport.right) continue;
    if (node.matches(".mobile-header") && rect.height < 1) continue;
    const space = node.matches(controls) ? 9 : 3;
    rectangles.push({ left: rect.left - space, top: rect.top - space, right: rect.right + space, bottom: rect.bottom + space });
  }
  return rectangles;
}

export function visibleFocus(signal: CompanionSignal, viewport: Bounds): Point | undefined {
  if (!signal.anchor) return signal.look;
  if (!signal.anchor.isConnected) return;
  const rect = signal.anchor.getBoundingClientRect();
  if (!rect.width || !rect.height || rect.bottom <= viewport.top || rect.top >= viewport.bottom ||
      rect.right <= viewport.left || rect.left >= viewport.right) return;
  return {
    x: (Math.max(rect.left, viewport.left) + Math.min(rect.right, viewport.right)) / 2,
    y: (Math.max(rect.top, viewport.top) + Math.min(rect.bottom, viewport.bottom)) / 2,
  };
}

export function activeModal() {
  return Array.from(document.querySelectorAll<HTMLDialogElement>("dialog[open]")).filter(dialog => dialog.matches(":modal")).at(-1);
}

export function elevateOverlay(root: HTMLElement) {
  if (typeof root.showPopover !== "function") return;
  if (root.matches(":popover-open")) root.hidePopover();
  root.showPopover();
}
