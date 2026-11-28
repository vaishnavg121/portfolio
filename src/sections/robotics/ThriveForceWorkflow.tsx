import Image from "next/image";
import { useEffect, useRef, useState, type CSSProperties } from "react";
import styles from "./ThriveForceWorkflow.module.css";

const solid = "/assets/robotics/velociraptor/renders/velociraptor-main.png";
const wire = "/assets/robotics/velociraptor/technical/velociraptor-chassis-wire.webp";
const sizes = "(min-width: 60rem) 34vw, 70vw";

const topics = [
  {
    id: "chassis", label: "Chassis", title: "Fitting the exterior assembly",
    detail: "I worked on the chassis in CAD. Seeing the top plate and side panels in one assembly made it easier to talk through which parts share space and what the team could fabricate.",
    question: "Do the plate and side panels fit together in the space available?",
    point: [507, 185], bend: "292 455 313 177",
  },
  {
    id: "mobility", label: "Mobility", title: "Making room for movement",
    detail: "The exterior CAD shows how the wheels sit beside the chassis. That relationship is something I look for in an assembly view. The body and the parts that move have to fit in the same space.",
    question: "Is there room for the wheels to move beside the body?",
    point: [609, 249], bend: "482 463 475 296",
  },
  {
    id: "analysis", label: "Analysis", title: "Reading a structural result",
    detail: "I used finite element analysis to review how the chassis responded to loads. Where the model is held and how the load is represented both matter when deciding what to revisit in CAD.",
    question: "Which conclusions change when the model’s assumptions change?",
    point: [424, 145], bend: "508 350 379 258",
  },
  {
    id: "fabrication", label: "Build", title: "Taking the design into fabrication",
    detail: "I contributed to fabrication and helped with procurement. Being involved in both gave me a clearer picture of how availability, lead time and what we could actually make feed back into the design.",
    question: "Can we source and make the parts the assembly calls for?",
    point: [568, 313], bend: "698 380 629 384",
  },
] as const;

export function ThriveForceWorkflow() {
  const [active, setActive] = useState(0);
  const [moving, setMoving] = useState(false);
  const diagram = useRef<HTMLDivElement>(null);
  const topic = topics[active];
  const [x, y] = topic.point;
  const highlight = {
    "--spot-x": `${((x - 144) / 552) * 100}%`,
    "--spot-y": `${((y - 25) / 414) * 100}%`,
  } as CSSProperties;

  useEffect(() => {
    const node = diagram.current;
    if (!node || !("IntersectionObserver" in window)) return;
    const reduced = matchMedia("(prefers-reduced-motion: reduce)");
    let visible = false;
    const sync = () => setMoving(visible && !reduced.matches && !document.hidden);
    const observer = new IntersectionObserver(([entry]) => {
      visible = entry.isIntersecting;
      sync();
    }, { threshold: .12 });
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
        <h3 id="thriveforce-workflow-title">How the design came together</h3>
        <p className={styles.caption}>Velociraptor exterior CAD with illustrated inspection paths</p>
      </header>
      <div className={styles.layout}>
        <div className={styles.diagram} ref={diagram} data-motion={moving ? "on" : "off"} data-blueprint={topic.id}>
          <figure className={styles.stage} aria-label="Velociraptor CAD inspection diagram" data-familiar-avoid>
            <div className={styles.diagramArt} style={highlight} aria-hidden="true">
              <Image src={solid} className={styles.render} alt="" fill sizes={sizes} />
              <Image src={wire} className={styles.wire} alt="" fill sizes={sizes} />
              <Image src={wire} className={styles.selectedPlate} alt="" fill sizes={sizes} />
            </div>
            <svg className={styles.blueprint} viewBox="0 0 800 500" fill="none" aria-hidden="true">
              {topics.map((item, index) => {
                const selected = index === active;
                const dock = 100 + index * 200;
                const route = `M${dock} 481 C${item.bend} ${item.point.join(" ")}`;
                return (
                  <g key={item.id} className={styles.link} data-linked={selected}>
                    <path className={styles.route} d={route} vectorEffect="non-scaling-stroke" />
                    {selected && <path className={styles.trace} d={route} pathLength="100" vectorEffect="non-scaling-stroke" />}
                    <circle className={styles.dock} cx={dock} cy="481" r="4.1" vectorEffect="non-scaling-stroke" />
                    <circle className={styles.pin} cx={item.point[0]} cy={item.point[1]} r="4.6" vectorEffect="non-scaling-stroke" />
                    {selected && <circle className={styles.halo} cx={item.point[0]} cy={item.point[1]} r="27" vectorEffect="non-scaling-stroke" />}
                    {selected && moving && <circle className={styles.signal} r="4.4">
                      <animateMotion path={route} dur="2.5s" repeatCount="indefinite" />
                    </circle>}
                  </g>
                );
              })}
            </svg>
          </figure>
          <div className={styles.topics} role="group" aria-label="Explore engineering topics" data-familiar-protect data-familiar-yield>
            {topics.map((item, index) => (
              <button key={item.id} className="portfolio-control" type="button" aria-pressed={active === index}
                aria-controls="thriveforce-topic" onClick={() => setActive(index)}>{item.label}</button>
            ))}
          </div>
        </div>
        <div id="thriveforce-topic" className={styles.readout} aria-live="polite" aria-atomic="true">
          <div key={topic.id}>
            <h4>{topic.title}</h4>
            <p>{topic.detail}</p>
            <dl className={styles.question}><dt>Design question</dt><dd>{topic.question}</dd></dl>
          </div>
        </div>
      </div>
    </section>
  );
}
