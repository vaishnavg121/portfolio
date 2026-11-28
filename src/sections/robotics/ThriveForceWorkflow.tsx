"use client";

import Image from "next/image";
import { useEffect, useRef, useState, type PointerEvent } from "react";
import styles from "./ThriveForceWorkflow.module.css";

const render = "/assets/robotics/thriveforce/velociraptor-main.png";
const outlines = "/assets/robotics/thriveforce/velociraptor-inspection-lines.webp";
const sizes = "(min-width: 60rem) 48vw, 88vw";
const modes = [
  { id: "solid", label: "Solid" },
  { id: "inspect", label: "Inspect" },
  { id: "wireframe", label: "Wireframe" },
] as const;
type Mode = typeof modes[number]["id"];

const topics = [
  {
    id: "chassis", label: "Chassis", title: "Chassis and packaging",
    detail: "Velociraptor was designed around a low centre of mass and a symmetrical drivetrain. Within the 3 lb weight class, the modular layout gave the team access to individual assemblies for maintenance.",
    facts: [["Layout", "Low centre of mass, symmetrical drive"], ["Maintenance", "Modular access to assemblies"]],
    point: [516, 213], bend: "260 532 343 296",
  },
  {
    id: "mobility", label: "Drive", title: "Drive and electrical systems",
    detail: "The opposing wheel assemblies sit alongside the side guards in the CAD model. The drivetrain uses onboard battery power and electronic motor control. The wheel and guard outlines show how the mobility system fits into the chassis.",
    facts: [["Mechanical", "Symmetrical wheel arrangement"], ["Electrical", "Battery power and electronic motor control"]],
    point: [652, 299], bend: "475 556 535 379",
  },
  {
    id: "analysis", label: "Analysis", title: "Structural analysis",
    detail: "The Fusion 360 studies evaluated equivalent stress, displacement and material safety margins across static load cases. Each result depends on the assumed loads, supports and material properties. Impact behaviour requires separate physical evidence.",
    facts: [["Study", "Static finite element analysis"], ["Results reviewed", "Von Mises stress, displacement and safety factor"]],
    steps: ["Model assumptions", "Static study", "Results review"],
    point: [405, 160], bend: "498 448 398 341",
  },
  {
    id: "fabrication", label: "Build", title: "Fabrication and assembly",
    detail: "The Fusion 360 assembly brought the chassis and drivetrain into a shared model for checking fit. Fabrication combined CNC machining with custom components. The modular layout carried that assembly planning through to maintenance access.",
    facts: [["Fabrication", "CNC machining and custom components"], ["Design review", "Component fit and access for service"]],
    steps: ["CAD assembly", "Fabrication", "Assembly and service"],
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
  const [preview, setPreview] = useState<number | null>(null);
  const [mode, setMode] = useState<Mode>("inspect");
  const [lines, setLines] = useState<"loading" | "ready" | "unavailable">("loading");
  const [moving, setMoving] = useState(false);
  const diagram = useRef<HTMLDivElement>(null);
  const presented = preview ?? active;
  const topic = topics[presented];
  const requestedMode = preview !== null && mode === "solid" ? "inspect" : mode;
  const visibleMode = lines === "ready" ? requestedMode : "solid";

  function select(index: number) {
    setActive(index);
    if (mode === "solid") setMode("inspect");
  }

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
            {modes.map((item) => (
              <button key={item.id} className="portfolio-control" type="button"
                aria-pressed={requestedMode === item.id} aria-controls="thriveforce-robot"
                disabled={item.id !== "solid" && lines === "unavailable"} onClick={() => setMode(item.id)}>
                {item.label}
              </button>
            ))}
          </div>
          <span className="sr-only" role="status">
            {lines === "unavailable" ? "Exterior wireframe unavailable" : ""}
          </span>
        </div>
        <figure id="thriveforce-robot" className={styles.stage} data-mode={visibleMode}
          onPointerMove={tilt} onPointerLeave={resetTilt} data-familiar-avoid>
          <div className={styles.plane}>
            <div className={styles.art}>
              <Image src={render} className={styles.render} alt={visibleMode === "wireframe" ? "" :
                visibleMode === "inspect" ? "Velociraptor exterior CAD render with the selected region highlighted in linework" :
                "Velociraptor exterior CAD render in three-quarter view"} fill sizes={sizes} />
              <Image src={outlines} className={styles.wire} data-exterior-linework
                alt={visibleMode === "wireframe" ? "Velociraptor exterior silhouette, chassis, wheels and guard linework" : ""}
                fill sizes={sizes} onLoad={() => setLines("ready")} onError={() => {setLines("unavailable"); setMode("solid");}} />
              {topics.map((item, index) => (
                <Image src={outlines} key={item.id} className={styles.highlight} data-part={item.id}
                  data-active={index === presented} alt="" fill sizes={sizes} />
              ))}
            </div>
            <svg className={styles.blueprint} viewBox="0 0 800 600" fill="none" aria-hidden="true">
              {topics.map((item, index) => {
                const selected = index === presented;
                const dock = 100 + index * 200;
                const route = `M${dock} 580 C${item.bend} ${item.point.join(" ")}`;
                return (
                  <g key={item.id} className={styles.link} data-linked={selected}>
                    <path className={styles.route} d={route} vectorEffect="non-scaling-stroke" />
                    {selected && <path className={styles.trace} d={route} pathLength="100" vectorEffect="non-scaling-stroke" />}
                    <circle className={styles.dock} cx={dock} cy="580" r="4.1" vectorEffect="non-scaling-stroke" />
                    <circle className={styles.pin} cx={item.point[0]} cy={item.point[1]} r="4.6" vectorEffect="non-scaling-stroke" />
                    {selected && moving && <circle className={styles.signal} r="4.4">
                      <animateMotion path={route} dur="2.5s" repeatCount="indefinite" />
                    </circle>}
                  </g>
                );
              })}
            </svg>
          </div>
        </figure>
        <div className={styles.topics} role="group" aria-label="Explore engineering topics" data-familiar-protect
          data-familiar-yield onPointerLeave={() => setPreview(null)}>
          {topics.map((item, index) => (
            <button key={item.id} className="portfolio-control" type="button" aria-pressed={active === index}
              aria-controls="thriveforce-topic" data-preview={preview === index}
              onPointerEnter={(event) => { if (event.pointerType === "mouse") setPreview(index); }}
              onClick={() => select(index)}>{item.label}</button>
          ))}
        </div>
      </div>
      <div id="thriveforce-topic" className={styles.readout} data-motion={moving ? "on" : "off"}>
        <span className="sr-only" aria-live="polite">{topics[active].title}</span>
        {topics.map((item, index) => (
          <div key={item.id} className={styles.panel} aria-hidden={index !== presented}>
            <h4>{item.title}</h4>
            <p>{item.detail}</p>
            <dl className={styles.details}>
              {item.facts.map(([name, value]) => <div key={name}><dt>{name}</dt><dd>{value}</dd></div>)}
            </dl>
            {"steps" in item && <ol className={styles.workflow} aria-label={item.id === "analysis" ? "Static study workflow" : "Fabrication workflow"}>
              {item.steps.map((step) => <li key={step}>{step}</li>)}
            </ol>}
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
