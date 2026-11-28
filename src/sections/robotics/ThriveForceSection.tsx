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
            <h3 id="thriveforce-team-title">Engineering &amp; Treasury</h3>
            <div className={styles.teamCopy}>
              <dl className={styles.roles} aria-label="Vaishnav's roles on Team ThriveForce">
                <div><dt>Engineer</dt><dd>Mechanical CAD, structural simulation and fabrication</dd></div>
                <div><dt>Treasurer</dt><dd>Budgeting, technical procurement and sponsorship coordination</dd></div>
              </dl>
              <details className={styles.context}>
                <summary>Team projects and sponsors <ChevronDown size={16} aria-hidden="true" /></summary>
                <p>Velociraptor joined the team’s earlier robots, A7X and Slipknut. Sponsors included PCBWay, OnlyScrews and Technobotix.</p>
              </details>
              <details className={styles.context}>
                <summary>Competition context <ChevronDown size={16} aria-hidden="true" /></summary>
                <p>SPARC lists beetleweight at 3 lb (1.36 kg). Organizers set their own event procedures and safety checks.</p>
                <a href="https://sparc.tools/SPARC_Tournament_Procedures_v1.1.pdf">SPARC weight classes and tournament procedures</a>
              </details>
            </div>
          </section>
        </div>
      </div>
    </section>
  );
}
