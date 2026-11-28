import { useEffect, useRef, useState } from "react";
import styles from "./ThriveForceSection.module.css";

const topics = [
  {
    id: "cad", label: "CAD", title: "Chassis design",
    detail: "I worked on the chassis in CAD. The model gave the team a shared reference for discussing how the parts would fit and what we could fabricate.",
  },
  {
    id: "analysis", label: "Analysis", title: "Structural analysis",
    detail: "I used finite element analysis to see how the chassis responded to different loads. I could revisit decisions in the model before we moved into fabrication.",
  },
  {
    id: "fabrication", label: "Fabrication", title: "From model to build",
    detail: "I worked on fabrication and helped with procurement. Working on both sides of the build made material availability and lead times part of the design conversation.",
  },
] as const;

const routes = [
  "M140 150 C250 150 312 88 420 150",
  "M420 150 C530 212 587 150 700 150",
];
const locations = [140, 420, 700];

export function ThriveForceWorkflow() {
  const [active, setActive] = useState(0);
  const [moving, setMoving] = useState(false);
  const diagram = useRef<HTMLDivElement>(null);
  const topic = topics[active];

  useEffect(() => {
    const node = diagram.current;
    if (!node || !("IntersectionObserver" in window)) return;
    const reduced = matchMedia("(prefers-reduced-motion: reduce)");
    let visible = false;
    const sync = () => setMoving(visible && !reduced.matches && !document.hidden);
    const observer = new IntersectionObserver(([entry]) => {
      visible = entry.isIntersecting;
      sync();
    }, { threshold: .15 });
    observer.observe(node);
    reduced.addEventListener("change", sync);
    document.addEventListener("visibilitychange", sync);
    return () => {
      observer.disconnect();
      reduced.removeEventListener("change", sync);
      document.removeEventListener("visibilitychange", sync);
    };
  }, []);

  return (
    <section className={styles.workflow} aria-labelledby="thriveforce-workflow-title">
      <header>
        <h3 id="thriveforce-workflow-title">From CAD to fabrication</h3>
        <p className={styles.role}>Illustrated engineering workflow</p>
      </header>
      <div className={styles.diagram} ref={diagram} data-motion={moving ? "on" : "off"}>
        <svg className={styles.blueprint} viewBox="0 0 840 260" fill="none" aria-hidden="true">
          <path className={styles.guides} d="M38 65H802 M38 212H802 M140 28V237 M420 28V237 M700 28V237" />
          <path className={styles.parallel} d="M140 169 C256 176 312 112 420 169 C528 227 584 172 700 169 M140 131 C250 127 312 75 420 131 C530 188 587 122 700 131" />
          {routes.map((route, index) => {
            const linked = active === index || active === index + 1;
            return (
              <g key={route} data-linked={linked}>
                <path className={styles.route} d={route} />
                {linked && moving && <circle className={styles.signal} r="3.2">
                  <animateMotion path={route} dur="2.7s" begin={`${index * .48}s`} repeatCount="indefinite" />
                </circle>}
              </g>
            );
          })}
          {locations.map((x, index) => (
            <g className={styles.station} key={x} transform={`translate(${x} 150)`} data-selected={index === active}>
              <circle className={styles.stationHalo} r="64" />
              <circle className={styles.stationDisc} r="48" />
              <path className={styles.indexMark} d="M-61 0H-56 M56 0H61 M0 -61V-56 M0 56V61" />
              {index === 0 && <g className={styles.stationIcon}>
                <path d="M-25 -14 2 -25 26 -12V13L0 26 -25 12ZM-25 -14 0 -1 26 -12M0 -1V26" />
                <path className={styles.sketch} d="M-13 -14 1 -20 13 -14 0 -8Z" pathLength="100" />
              </g>}
              {index === 1 && <g className={styles.stationIcon}>
                <path className={styles.mesh} d="M-26 17-20-14 -3-21 24-14 26 17 1 26ZM-26 17-11 0-20-14 M-11 0-3-21 11 1 24-14 M11 1 26 17 1 26-11 0 11 1 1 26 M-11 0-26 17" />
              </g>}
              {index === 2 && <g className={styles.stationIcon}>
                <path d="M-28 13 0 24 28 13 0 2ZM-28 13V19L0 30 28 19V13" />
                <path className={styles.plate} d="M-21 5-21-10 0-19 21-10 21 5 M-21-10 0-1 21-10 M0-1V10" />
              </g>}
            </g>
          ))}
        </svg>
        <div className={`${styles.controls} ${styles.topics}`} role="group" aria-label="Explore engineering topics">
          {topics.map((item, index) => <button key={item.id} className="portfolio-control" type="button"
            aria-pressed={active === index} aria-controls="thriveforce-topic" onClick={() => setActive(index)}>{item.label}</button>)}
        </div>
      </div>
      <div id="thriveforce-topic" className={styles.readout} aria-live="polite" aria-atomic="true">
        <div key={topic.id}>
          <h4>{topic.title}</h4>
          <p>{topic.detail}</p>
        </div>
      </div>
    </section>
  );
}
