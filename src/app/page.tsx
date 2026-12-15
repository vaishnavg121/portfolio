import { Hero } from "@/sections/Hero";
import { SelectedWork } from "@/sections/SelectedWork";
import { SkillsConstellation } from "@/sections/SkillsConstellation";
import { ExperienceTimeline } from "@/sections/ExperienceTimeline";
import { ThriveForceSection } from "@/sections/robotics/ThriveForceSection";
import { EngineeringNotes } from "@/sections/EngineeringNotes";
import { ContactFooter } from "@/sections/ContactFooter";
import { ResearchStudio } from "@/sections/research-studio/ResearchStudio";
import { portfolioDescription, portfolioName, sharingMetadata } from "@/lib/sharing";
import "./atmosphere.css";

export const metadata = sharingMetadata({
  title: portfolioName + " — AI, Finance & Systems",
  description: portfolioDescription,
  pathname: "/",
  artwork: "portfolio",
  artworkVersion: 2,
  alt: "VG / 121 — Vaishnav Gadamsetty beside a red-scarfed companion looking through a magnifying glass.",
});

export default function Home() {
  return (
    <main className="portfolio-atmosphere relative">
      <Hero researchStudio={<ResearchStudio />} />
      <SelectedWork />
      <SkillsConstellation />
      <ExperienceTimeline />
      <ThriveForceSection />
      <EngineeringNotes />
      <ContactFooter />
    </main>
  );
}
