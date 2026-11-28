"use client";

import { useEffect, useRef } from "react";
import gsap from "gsap";
import { useGSAP } from "@gsap/react";
import { ScrollTrigger } from "gsap/ScrollTrigger";
import { education, experience, extracurricular } from "@/lib/profile";
import styles from "./ExperienceTimeline.module.css";

if (typeof window !== "undefined") gsap.registerPlugin(ScrollTrigger);

const CHAPTERS = [
  {
    title: "PREVIOUS EDUCATION",
    subtitle: "High School & Secondary",
    details: `${education.previous[0].name} (${education.previous[0].score}) | ${education.previous[1].name} (${education.previous[1].score})`
  },
  {
    title: education.university.name.toUpperCase(),
    subtitle: `${education.university.degree} / ${education.university.minor}`,
    details: `${education.university.timeline} | ${education.university.gpa}`
  },
  {
    title: extracurricular.team.toUpperCase(),
    subtitle: extracurricular.role,
    details: extracurricular.description
  },
  {
    title: experience[0].company.toUpperCase(),
    subtitle: experience[0].role,
    details: `${experience[0].timeline} — ${experience[0].description}`
  }
];

export const ExperienceTimeline = () => {
  const containerRef = useRef<HTMLElement>(null);
  const timelineRef = useRef<HTMLDivElement>(null);
  useEffect(() => {
    const timeline = timelineRef.current;
    if (!timeline) return;
    const rows = Array.from(timeline.querySelectorAll("li"));
    const markers = rows.map(row => row.querySelector<HTMLElement>("[data-chapter-marker]")!);
    const fill = timeline.querySelector<HTMLElement>("[data-chapter-progress]")!;
    const preference = window.matchMedia("(prefers-reduced-motion: reduce)");
    let centers: number[] = [];
    let frame = 0, active = -1, visible = false, resizePending = true;

    function paint() {
      frame = 0;
      if (!timeline || document.hidden) return;
      const top = timeline.getBoundingClientRect().top;
      if (resizePending) {
        centers = markers.map(marker => {
          const bounds = marker.getBoundingClientRect();
          return bounds.top + bounds.height / 2 - top;
        });
        timeline.style.setProperty("--rail-start", `${centers[0]}px`);
        timeline.style.setProperty("--rail-length", `${centers[centers.length - 1] - centers[0]}px`);
        resizePending = false;
      }
      const position = window.innerHeight * .52 - top;
      const next = preference.matches ? -1 : centers.findLastIndex(center => center <= position);
      const span = centers[centers.length - 1] - centers[0];
      const progress = preference.matches || span <= 0 ? 0 : Math.min(1, Math.max(0, (position - centers[0]) / span));
      fill.style.setProperty("--rail-progress", progress.toFixed(4));
      if (next !== active) {
        active = next;
        rows.forEach((row, index) => {
          row.toggleAttribute("data-reached", index <= active);
          if (index === active) row.setAttribute("aria-current", "step");
          else row.removeAttribute("aria-current");
        });
      }
    }

    function schedule() {
      if (!frame) frame = requestAnimationFrame(paint);
    }
    function onScroll() {
      if (visible && !preference.matches) schedule();
    }
    function measure() {
      resizePending = true;
      schedule();
    }
    const intersection = new IntersectionObserver(([entry]) => {
      visible = entry.isIntersecting;
      schedule();
    }, { rootMargin: "12% 0px" });
    const resize = new ResizeObserver(measure);
    resize.observe(timeline);
    rows.forEach(row => resize.observe(row));
    intersection.observe(timeline);
    window.addEventListener("scroll", onScroll, { passive: true });
    window.addEventListener("resize", measure, { passive: true });
    preference.addEventListener("change", schedule);
    document.addEventListener("visibilitychange", schedule);
    schedule();
    return () => {
      intersection.disconnect();
      resize.disconnect();
      window.removeEventListener("scroll", onScroll);
      window.removeEventListener("resize", measure);
      preference.removeEventListener("change", schedule);
      document.removeEventListener("visibilitychange", schedule);
      cancelAnimationFrame(frame);
    };
  }, []);

  useGSAP(() => {
    const media = gsap.matchMedia();
    media.add("(prefers-reduced-motion: no-preference)", () => {
      for (const chapter of gsap.utils.toArray<HTMLElement>(".chapter-block")) {
        gsap.from(chapter.querySelector(".chap-content"), {
          opacity: 0.64, y: 12, duration: 0.5, ease: "power3.out", clearProps: "transform,opacity",
          scrollTrigger: { trigger: chapter, start: "top 88%", once: true },
        });
      }
    }, containerRef);
    return () => media.revert();
  }, { scope: containerRef });

  return (
    <section className="portfolio-chapter chapter-divider experience-section overflow-hidden relative" id="about" ref={containerRef}>
      <div className="portfolio-frame relative z-10">
        <h2 className="chapter-heading mb-10 relative z-20 lg:mb-16">
          Experience / Chapters
        </h2>

        <div className={`exp-timeline-container ${styles.timeline}`} ref={timelineRef} data-chapters>
          <div className={styles.rail} aria-hidden="true" data-chapter-rail>
            <div className={styles.progress} data-chapter-progress />
          </div>
          <ol className={styles.list}>
            {CHAPTERS.map((chapter, index) => (
              <li key={chapter.title} className={styles.chapter}>
                <span className={styles.marker} data-chapter-marker aria-hidden="true" />
                <article className="chapter-block">
                  <div className="chap-content relative z-10 grid grid-cols-1 lg:grid-cols-[47%_1fr] gap-2 lg:gap-8 items-start" data-familiar-avoid>
                    <div className="pt-2 lg:pr-20 max-w-full">
                      <div className="font-mono text-accent text-xs tracking-widest mb-2 lg:mb-4">
                        CH.0{index + 1}
                      </div>
                      <h3 className="mobile-card-title lg:text-[clamp(28px,2.8vw,44px)] font-display font-medium text-text-primary mb-2 tracking-tight leading-[1.05] uppercase max-w-full">
                        {chapter.title}
                      </h3>
                    </div>
                    <div className="pt-1 lg:pt-8">
                      <div className="text-text-primary font-mono text-xs tracking-wider mb-2 lg:mb-4 uppercase">
                        {chapter.subtitle}
                      </div>
                      <p className="text-text-muted text-base leading-relaxed max-w-md">
                        {chapter.details}
                      </p>
                    </div>
                  </div>
                </article>
              </li>
            ))}
          </ol>
        </div>
      </div>
    </section>
  );
};
