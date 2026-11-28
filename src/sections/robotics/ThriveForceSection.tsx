"use client";

import Image from "next/image";
import { useState } from "react";
import { ChevronDown } from "lucide-react";
import { ThriveForceWorkflow } from "./ThriveForceWorkflow";
import styles from "./ThriveForceSection.module.css";

const asset = "/assets/robotics/velociraptor";
const sizes = "(min-width: 64rem) 55vw, 94vw";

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
            <p>ThriveForce is my campus combat robotics team. I worked on Velociraptor and helped manage the budget and procurement that got our designs built.</p>
          </header>
          <div className={styles.showcase}>
            <figure id="thriveforce-robot" className={styles.visual} data-mode={wireframe ? "wireframe" : "solid"} data-familiar-avoid>
              <Image src={`${asset}/renders/velociraptor-main.png`} className={styles.solid}
                alt={wireframe ? "" : "Three-quarter exterior CAD rendering of the Velociraptor robot"} fill sizes={sizes} />
              <Image src={`${asset}/technical/velociraptor-chassis-wire.webp`} className={styles.wire}
                alt={wireframe ? "Wireframe-style linework of the Velociraptor’s exterior chassis, plate and wheels" : ""}
                fill sizes={sizes} onLoad={() => setWireframeReady(true)} />
            </figure>
            <div className={`${styles.controls} ${styles.modes}`} role="group" aria-label="Robot appearance">
              <button className="portfolio-control" type="button" aria-pressed={mode === "solid"} aria-controls="thriveforce-robot"
                onClick={() => setMode("solid")}>Solid</button>
              <button className="portfolio-control" type="button" aria-pressed={mode === "wireframe"} aria-controls="thriveforce-robot"
                onClick={() => setMode("wireframe")}>Wireframe</button>
            </div>
          </div>
          <div className={styles.inspection}>
            <h3>Velociraptor</h3>
            <p>I helped take Velociraptor from CAD through simulation and fabrication. As treasurer I also handled budgeting, procurement and sponsorship.</p>
            <details className={styles.context}>
              <summary>Team projects and sponsors <ChevronDown size={16} aria-hidden="true" /></summary>
              <p>Velociraptor joined the team’s earlier robots, A7X and Slipknut. Our sponsors included PCBWay, OnlyScrews and Technobotix.</p>
            </details>
          </div>
        </div>
        <ThriveForceWorkflow />
      </div>
    </section>
  );
}
