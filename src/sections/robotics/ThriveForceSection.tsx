"use client";

import Image from "next/image";
import { useState, type PointerEvent } from "react";
import { ChevronDown } from "lucide-react";
import { ThriveForceWorkflow } from "./ThriveForceWorkflow";
import styles from "./ThriveForceSection.module.css";

const asset = "/assets/robotics/velociraptor";
const sizes = "(min-width: 64rem) 55vw, 94vw";

function tiltRobot(event: PointerEvent<HTMLElement>) {
  if (event.pointerType !== "mouse" || window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;
  const figure = event.currentTarget;
  const bounds = figure.getBoundingClientRect();
  const x = (event.clientX - bounds.left) / bounds.width - .5;
  const y = (event.clientY - bounds.top) / bounds.height - .5;
  figure.style.setProperty("--robot-yaw", `${x * 11}deg`);
  figure.style.setProperty("--robot-pitch", `${y * -9}deg`);
  figure.style.setProperty("--light-x", `${50 + x * 36}%`);
}

function centerRobot(event: PointerEvent<HTMLElement>) {
  for (const property of ["--robot-yaw", "--robot-pitch", "--light-x"]) event.currentTarget.style.removeProperty(property);
}

export function ThriveForceSection() {
  const [mode, setMode] = useState<"solid" | "wireframe">("solid");
  const [wireframeReady, setWireframeReady] = useState(false);
  const wireframe = mode === "wireframe" && wireframeReady;

  return (
    <section id="robotics" className={`portfolio-chapter chapter-divider ${styles.section}`} aria-labelledby="thriveforce-title">
      <div className="portfolio-frame">
        <div className={styles.composition}>
          <header className={styles.intro}>
            <p className={styles.role}>Engineer and Treasurer · BITS Pilani Hyderabad</p>
            <h2 id="thriveforce-title" className="chapter-heading">ThriveForce</h2>
            <p>ThriveForce is my campus combat robotics team. Velociraptor gave me a chance to follow a design from a CAD assembly through structural analysis and fabrication.</p>
          </header>
          <div className={styles.showcase}>
            <figure id="thriveforce-robot" className={styles.visual} data-mode={wireframe ? "wireframe" : "solid"}
              onPointerMove={tiltRobot} onPointerLeave={centerRobot} data-familiar-avoid>
              <div className={styles.robotLayers}>
                <Image src={`${asset}/renders/velociraptor-main.png`} className={styles.solid}
                  alt={wireframe ? "" : "Three-quarter exterior CAD rendering of the Velociraptor robot"} fill sizes={sizes} />
                <Image src={`${asset}/technical/velociraptor-chassis-wire.webp`} className={styles.wire}
                  alt={wireframe ? "Wireframe-style linework of the Velociraptor’s exterior chassis, plate and wheels" : ""}
                  fill sizes={sizes} onLoad={() => setWireframeReady(true)} />
              </div>
            </figure>
            <div className={`${styles.controls} ${styles.modes}`} role="group" aria-label="Robot appearance"
              data-familiar-protect data-familiar-yield>
              <button className="portfolio-control" type="button" aria-pressed={mode === "solid"} aria-controls="thriveforce-robot"
                onClick={() => setMode("solid")}>Solid</button>
              <button className="portfolio-control" type="button" aria-pressed={mode === "wireframe"} aria-controls="thriveforce-robot"
                onClick={() => setMode("wireframe")}>Wireframe</button>
            </div>
          </div>
          <div className={styles.inspection}>
            <h3>Velociraptor</h3>
            <dl className={styles.facts} aria-label="Velociraptor project facts">
              <div><dt>Recorded weight</dt><dd>3 lb</dd></div>
              <div><dt>Design work</dt><dd>Mechanical CAD and structural FEA</dd></div>
            </dl>
          </div>
        </div>
        <ThriveForceWorkflow />
        <section className={styles.team} aria-labelledby="thriveforce-team-title">
          <div>
            <p className={styles.role}>Engineer and treasurer</p>
            <h3 id="thriveforce-team-title">Working with the team</h3>
          </div>
          <div className={styles.teamCopy}>
            <p>I contributed to CAD, simulation and fabrication, and handled budgeting, procurement and sponsorship as treasurer. I enjoy seeing how a decision in a model carries through to the part we can actually make.</p>
            <p>Working on both sides of the build taught me to think about fit, fabrication and what the team can source together. I’m still learning how mechanical design, electronics and software come together in a physical system.</p>
            <details className={styles.context}>
              <summary>Team projects and sponsors <ChevronDown size={16} aria-hidden="true" /></summary>
              <p>Velociraptor joined the team’s earlier robots, A7X and Slipknut. Our sponsors included PCBWay, OnlyScrews and Technobotix.</p>
            </details>
          </div>
        </section>
      </div>
    </section>
  );
}
