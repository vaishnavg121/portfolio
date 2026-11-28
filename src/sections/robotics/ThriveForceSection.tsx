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
            <p>Velociraptor is a 3 lb (1.36 kg) beetleweight combat robot developed by Team ThriveForce at BITS Pilani, Hyderabad Campus. The Fusion 360 project combines compact mechanical packaging, structural simulation and fabrication within the category’s weight constraint.</p>
            <dl className={styles.facts} aria-label="Velociraptor project facts">
              <div><dt>Weight class</dt><dd>Beetleweight · 3 lb</dd></div>
              <div><dt>Design platform</dt><dd>Autodesk Fusion 360</dd></div>
              <div><dt>Design work</dt><dd>Assembly CAD, static analysis and fabrication</dd></div>
            </dl>
          </header>
          <ThriveForceExhibit />
          <section className={styles.team} aria-labelledby="thriveforce-team-title">
            <h3 id="thriveforce-team-title">Designer &amp; Treasurer — Team ThriveForce</h3>
            <div className={styles.teamCopy}>
              <dl className={styles.roles} aria-label="Team ThriveForce responsibilities">
                <div><dt>Design &amp; Engineering</dt><dd>Mechanical CAD, assembly design, structural simulation and fabrication</dd></div>
                <div><dt>Treasury &amp; Operations</dt><dd>Budgeting, technical procurement, sponsorship coordination and team financial management</dd></div>
              </dl>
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
