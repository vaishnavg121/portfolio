"use client";

import Image from "next/image";
import { useEffect, useRef, useState, type CSSProperties, type PointerEvent } from "react";
import styles from "./ThriveForceWorkflow.module.css";

const render = "/assets/robotics/velociraptor/renders/velociraptor-main.png";
const outlines = "/assets/robotics/velociraptor/technical/velociraptor-exterior-lines.webp";
const sizes = "(min-width: 60rem) 48vw, 88vw";

const topics = [
  {
    id: "chassis", label: "Chassis", title: "Mechanical architecture",
    detail: "The exterior CAD places the top plate, side assemblies and wheels in a single assembly. The shared model makes it possible to review fit and component packaging within the compact body envelope before fabrication.",
    facts: [["CAD reference", "Top plate and side assemblies"], ["Design constraint", "Available space within the body envelope"]],
    point: [516, 213], bend: "260 532 343 296",
  },
  {
    id: "mobility", label: "Mobility", title: "Wheel and body integration",
    detail: "The marked wheel shows where motion meets the enclosure. The assembly view makes the relationship between wheel clearance and adjacent bodywork visible alongside the rest of the design.",
    facts: [["CAD reference", "Exterior wheel and adjacent side assembly"], ["Review focus", "Clearance around moving parts"]],
    point: [652, 299], bend: "475 556 535 379",
  },
  {
    id: "analysis", label: "Analysis", title: "Structural analysis",
    detail: "Static finite element analysis estimates how a model responds to specified loads and supports. Stress, displacement and safety factor answer different questions. Their interpretation depends on the constraints and material assumptions in the study.",
    facts: [["Von Mises stress", "Equivalent stress under a modeled load"], ["Displacement", "Predicted deflection"], ["Safety factor", "Margin against the selected material limit"]],
    point: [405, 160], bend: "498 448 398 341",
  },
  {
    id: "fabrication", label: "Build", title: "Fabrication and assembly",
    detail: "The CAD assembly provides a shared reference between design and fabrication. The engineering review brings part fit, material availability and lead times into the same discussion as the next design iteration.",
    facts: [["CAD reference", "Exterior side assembly"], ["Team workflow", "CAD, procurement, fabrication and fit review"]],
    point: [597, 384], bend: "697 520 646 470",
  },
] as const;

function tilt(event: PointerEvent<HTMLElement>) {
  if (event.pointerType !== "mouse" || matchMedia("(prefers-reduced-motion: reduce)").matches) return;
  const stage = event.currentTarget;
  const bounds = stage.getBoundingClientRect();
  stage.style.setProperty("--yaw", `${(event.clientX - bounds.left) / bounds.width * 7 - 3.5}deg`);
  stage.style.setProperty("--pitch", `${3 - (event.clientY - bounds.top) / bounds.height * 6}deg`);
}

function resetTilt(event: PointerEvent<HTMLElement>) {
  event.currentTarget.style.removeProperty("--yaw");
  event.currentTarget.style.removeProperty("--pitch");
}

export function ThriveForceExhibit() {
  const [active, setActive] = useState(0);
  const [mode, setMode] = useState<"solid" | "wireframe">("solid");
  const [lines, setLines] = useState<"loading" | "ready" | "unavailable">("loading");
  const [moving, setMoving] = useState(false);
  const diagram = useRef<HTMLDivElement>(null);
  const topic = topics[active];
  const wireframe = mode === "wireframe" && lines === "ready";
  const [x, y] = topic.point;
  const highlight = {
    "--spot-x": `${(x - 32) / 7.36}%`,
    "--spot-y": `${y / 5.52}%`,
  } as CSSProperties;

  useEffect(() => {
    const node = diagram.current;
    if (!node || !("IntersectionObserver" in window)) return;
    const preference = matchMedia("(prefers-reduced-motion: reduce)");
    let visible = false;
    const reconcile = () => setMoving(visible && !preference.matches && !document.hidden);
    const observer = new IntersectionObserver(([entry]) => {
      visible = entry.isIntersecting;
      reconcile();
    }, { threshold: .12 });
    observer.observe(node);
    preference.addEventListener("change", reconcile);
    document.addEventListener("visibilitychange", reconcile);
    return () => {
      observer.disconnect();
      preference.removeEventListener("change", reconcile);
      document.removeEventListener("visibilitychange", reconcile);
    };
  }, []);

  return (
    <section className={styles.exhibit} aria-label="Velociraptor engineering exhibit">
      <div className={styles.diagram} ref={diagram} data-motion={moving ? "on" : "off"} data-blueprint={topic.id}>
        <div className={styles.toolbar} data-familiar-protect data-familiar-yield>
          <p className={styles.caption}>Exterior CAD inspection</p>
          <div className={styles.modes} role="group" aria-label="Robot appearance">
            <button className="portfolio-control" type="button" aria-pressed={mode === "solid"} aria-controls="thriveforce-robot"
              onClick={() => setMode("solid")}>Solid</button>
            <button className="portfolio-control" type="button" aria-pressed={mode === "wireframe"} aria-controls="thriveforce-robot"
              disabled={lines === "unavailable"} onClick={() => setMode("wireframe")}>Wireframe</button>
          </div>
          <span className="sr-only" role="status">
            {lines === "unavailable" ? "Exterior wireframe unavailable" : mode === "wireframe" && lines === "loading" ? "Loading exterior wireframe" : ""}
          </span>
        </div>
        <figure id="thriveforce-robot" className={styles.stage} data-mode={wireframe ? "wireframe" : "solid"}
          onPointerMove={tilt} onPointerLeave={resetTilt} data-familiar-avoid>
          <div className={styles.plane}>
            <div className={styles.art} style={highlight}>
              <Image src={render} className={styles.render}
                alt={wireframe ? "" : "Velociraptor exterior CAD render in three-quarter view"} fill sizes={sizes} />
              <Image src={outlines} className={styles.wire}
                alt={wireframe ? "Outer silhouette and chassis linework from the Velociraptor exterior CAD render" : ""}
                fill sizes={sizes} onLoad={() => setLines("ready")} onError={() => {setLines("unavailable"); setMode("solid");}} />
              <Image src={outlines} className={styles.highlight} alt="" fill sizes={sizes} />
            </div>
            <svg className={styles.blueprint} viewBox="0 0 800 600" fill="none" aria-hidden="true">
              {topics.map((item, index) => {
                const selected = index === active;
                const dock = 100 + index * 200;
                const route = `M${dock} 580 C${item.bend} ${item.point.join(" ")}`;
                return (
                  <g key={item.id} className={styles.link} data-linked={selected}>
                    <path className={styles.route} d={route} vectorEffect="non-scaling-stroke" />
                    {selected && <path className={styles.trace} d={route} pathLength="100" vectorEffect="non-scaling-stroke" />}
                    <circle className={styles.dock} cx={dock} cy="580" r="4.1" vectorEffect="non-scaling-stroke" />
                    <circle className={styles.pin} cx={item.point[0]} cy={item.point[1]} r="4.6" vectorEffect="non-scaling-stroke" />
                    {selected && <circle className={styles.halo} cx={item.point[0]} cy={item.point[1]} r="25" vectorEffect="non-scaling-stroke" />}
                    {selected && moving && <circle className={styles.signal} r="4.4">
                      <animateMotion path={route} dur="2.5s" repeatCount="indefinite" />
                    </circle>}
                  </g>
                );
              })}
            </svg>
          </div>
        </figure>
        <div className={styles.topics} role="group" aria-label="Explore engineering topics" data-familiar-protect data-familiar-yield>
          {topics.map((item, index) => (
            <button key={item.id} className="portfolio-control" type="button" aria-pressed={active === index}
              aria-controls="thriveforce-topic" onClick={() => setActive(index)}>{item.label}</button>
          ))}
        </div>
      </div>
      <div id="thriveforce-topic" className={styles.readout}>
        <span className="sr-only" aria-live="polite">{topic.title}</span>
        {topics.map((item, index) => (
          <div key={item.id} className={styles.panel} aria-hidden={index !== active}>
            <h4>{item.title}</h4>
            <p>{item.detail}</p>
            <dl className={styles.details}>
              {item.facts.map(([name, value]) => <div key={name}><dt>{name}</dt><dd>{value}</dd></div>)}
            </dl>
            {item.id === "analysis" && <a className={styles.reference}
              href="https://help.autodesk.com/cloudhelp/ENU/Fusion-Simulate/files/SIM-STATIC-STRESS-RESULTS-CONCEPT.htm">
              Autodesk guide to static stress results
            </a>}
          </div>
        ))}
      </div>
    </section>
  );
}
