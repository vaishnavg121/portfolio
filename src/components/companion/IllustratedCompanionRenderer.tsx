"use client";

import Image from "next/image";
import type { CompanionDirection, CompanionState } from "./companion.types";

const poses: Record<CompanionState, string> = {
  IDLE: "idle", WALK: "walk", RUN: "run", SLEEP: "sleep", READ: "read", SURPRISED: "surprised",
  WIND_BLOWN: "wind-blown", INSPECT: "inspect", WAVE: "wave",
};

export function IllustratedCompanionRenderer({ state, direction }: { state?: CompanionState; direction?: CompanionDirection }) {
  return (
    <span className="companion-preview" data-pose={state} data-direction={direction} aria-hidden="true">
      <span className="companion-bank">
        <span className="companion-art">
          {Object.entries(poses).map(([pose, file]) => (
            <span key={pose} className="companion-pose" data-clip={pose}>
              <Image src={`/assets/mascot/display/${file}.webp`} alt="" width={272} height={272} unoptimized
                loading="eager" fetchPriority={pose === "IDLE" ? "auto" : "low"}
                onLoad={event => event.currentTarget.parentElement?.setAttribute("data-decoded", "")}
                onError={event => {
                  const image = event.currentTarget;
                  if (!image.src.endsWith(`/poses/${file}.png`)) image.src = `/assets/mascot/poses/${file}.png`;
                }} />
            </span>
          ))}
        </span>
      </span>
    </span>
  );
}
