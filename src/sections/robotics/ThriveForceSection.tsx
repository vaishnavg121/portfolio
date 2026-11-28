import { ChevronDown } from "lucide-react";
import { ThriveForceExhibit } from "./ThriveForceWorkflow";
import styles from "./ThriveForceSection.module.css";

export function ThriveForceSection() {
  return (
    <section id="robotics" className={`portfolio-chapter chapter-divider ${styles.section}`} aria-labelledby="thriveforce-title">
      <div className="portfolio-frame">
        <div className={styles.content}>
          <header className={styles.intro}>
            <div>
              <h2 id="thriveforce-title" className="chapter-heading">ThriveForce</h2>
              <h3>Velociraptor</h3>
            </div>
            <p>Velociraptor is a competition robot developed by Team ThriveForce at BITS Pilani, Hyderabad Campus. The project brings mechanical assembly design, structural analysis and fabrication into one engineering workflow.</p>
            <dl className={styles.facts} aria-label="Velociraptor project facts">
              <div><dt>Recorded weight</dt><dd>3 lb</dd></div>
              <div><dt>Design platform</dt><dd>Autodesk Fusion 360</dd></div>
              <div><dt>Design work</dt><dd>Mechanical CAD and structural FEA</dd></div>
            </dl>
          </header>
          <ThriveForceExhibit />
          <section className={styles.team} aria-labelledby="thriveforce-team-title">
            <h3 id="thriveforce-team-title">Team contribution</h3>
            <div className={styles.teamCopy}>
              <p>Vaishnav contributed to CAD, simulation and fabrication as an engineer. As treasurer, he handled budgeting, technical procurement and sponsorship for the team.</p>
              <details className={styles.context}>
                <summary>Team projects and sponsors <ChevronDown size={16} aria-hidden="true" /></summary>
                <p>Velociraptor joined the team’s earlier robots, A7X and Slipknut. Sponsors included PCBWay, OnlyScrews and Technobotix.</p>
              </details>
            </div>
          </section>
        </div>
      </div>
    </section>
  );
}
