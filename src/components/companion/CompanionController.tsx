"use client";

import { useEffect, useRef } from "react";
import { usePathname } from "next/navigation";
import { IllustratedCompanionRenderer } from "./IllustratedCompanionRenderer";
import { mountCompanion } from "./companion-runtime";

export function CompanionController() {
  const route = usePathname();
  const character = useRef<HTMLDivElement>(null);
  const hit = useRef<HTMLButtonElement>(null);
  const runtime = useRef<ReturnType<typeof mountCompanion> | null>(null);

  useEffect(() => {
    const element = character.current;
    const button = hit.current;
    const root = element?.closest<HTMLElement>("#familiar-root");
    if (!root || !element || !button) return;
    const controller = mountCompanion(root, element, button, window.location.pathname);
    runtime.current = controller;
    return () => {
      controller.destroy();
      runtime.current = null;
    };
  }, []);

  useEffect(() => runtime.current?.routeChanged(route), [route]);

  return (
    <div ref={character} className="companion-position" data-pose="IDLE" data-direction="left">
      <IllustratedCompanionRenderer />
      <button ref={hit} className="companion-hit" data-companion-hit type="button" tabIndex={-1}
        aria-label="Interact with the companion" />
    </div>
  );
}
