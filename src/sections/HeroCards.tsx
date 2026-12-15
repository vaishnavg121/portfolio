"use client";

import { announceCompanion } from "@/components/companion/companion-scene";
import { useRef, useState, type CSSProperties, type PointerEvent } from 'react';
import { MoveRight } from 'lucide-react';
import Link from 'next/link';

function Stamp({ children }: { children: React.ReactNode }) {
  return <svg viewBox="0 0 80 80" fill="none" stroke="currentColor" strokeWidth="1.35" strokeLinejoin="round">
    <circle cx="40" cy="40" r="29" strokeDasharray="1 4" opacity=".6" />
    <g className="stamp-art">{children}</g>
    <path className="stamp-flight" pathLength="1" d="M7 54Q35 76 74 27M65 27h9v9" />
  </svg>;
}

const IconWork = () => <Stamp>
  <path fill="var(--surface)" d="M12 56V25l19-6 8 7 22-6v35l-36 7z"/>
  <path fill="var(--moonlight)" d="M20 47V21l33-9 8 5v31z"/>
  <path fill="var(--surface-elevated)" d="M12 56l9-21 46-9-9 26-33 10z"/>
  <path d="M31 40l20-4m-22 9 12-2"/>
</Stamp>;

const IconKnowledge = () => <Stamp>
  <circle cx="49" cy="27" r="11" fill="var(--accent-stone)"/>
  <path d="M8 52l23-31 13 15 7-4 20 20-31 12z" fill="var(--surface)"/>
  <path d="M31 21l-4 17 6-3 8 6-4-12z" fill="currentColor"/>
  <path d="M14 53l22-9 9 2 10-7M21 57l16-7 11 2 13-8M32 60l8-5 9 2 15-9"/>
</Stamp>;

const IconThriveForce = () => <Stamp>
  <path fill="var(--surface)" d="M16 28l24-13 24 13v26L40 67 16 54z"/>
  <path fill="var(--accent-stone)" d="M16 28l24-13 24 13-24 13z"/>
  <path d="M40 41v26M22 37l12 7m-12-2 12 7m-12-2 12 7"/>
  <ellipse cx="52" cy="47" rx="5" ry="8" transform="skewY(-28) translate(0 28)"/>
</Stamp>;

const IconContact = () => <Stamp>
  <path fill="var(--accent-petal)" d="M10 32l59-15-20 43-14-16-9 7 1-12z"/>
  <path fill="var(--surface)" d="M27 39l42-22-34 27-9 7z"/>
  <path d="M12 46l9-4m-6 14 9-4m-1 9 14-10"/>
</Stamp>;

const CARDS = [
  { id: 'work', title: 'WORK', subtitle: 'SELECTED PROJECTS', num: '01', Icon: IconWork },
  { id: 'knowledge', title: 'KNOWLEDGE', subtitle: 'SKILLS LANDSCAPE', num: '02', Icon: IconKnowledge },
  { id: 'robotics', title: 'THRIVEFORCE', subtitle: 'ROBOTICS STORY', num: '03', Icon: IconThriveForce },
  { id: 'contact', title: 'CONTACT', subtitle: 'LET’S CONNECT', num: '04', Icon: IconContact }
];

// The original deck offset each card across the same stage and fanned its neighbors out on selection.
const RESTING_ROTATIONS = [-2, 1, -1, 2];
const SWIPE_DISTANCE = 36;

type TouchStart = { pointerId: number; x: number; y: number };

export const HeroCards = () => {
  const [hovered, setHovered] = useState<number | null>(null);
  const [focused, setFocused] = useState<number | null>(null);
  const [selected, setSelected] = useState<number | null>(null);
  const touchStart = useRef<TouchStart | null>(null);
  const wasSwipe = useRef(false);
  const active = hovered ?? focused ?? selected;
  const compactActive = active ?? 0;

  const selectCard = (index: number, anchor?: Element) => {
    setHovered(null);
    setFocused(null);
    setSelected(index);
    if (anchor) announceCompanion("card", CARDS[index].id, anchor);
  };

  const startTouch = (event: PointerEvent<HTMLElement>) => {
    if (!event.isPrimary) return;
    wasSwipe.current = false;
    if (event.pointerType === "touch") {
      touchStart.current = { pointerId: event.pointerId, x: event.clientX, y: event.clientY };
    }
  };

  const finishTouch = (event: PointerEvent<HTMLElement>) => {
    const start = touchStart.current;
    if (start?.pointerId !== event.pointerId) return;
    touchStart.current = null;
    const dx = event.clientX - start.x;
    const dy = event.clientY - start.y;
    if (Math.abs(dx) < SWIPE_DISTANCE || Math.abs(dx) < Math.abs(dy) * 1.35) return;

    wasSwipe.current = true;
    const next = compactActive + (dx < 0 ? 1 : -1);
    const index = Math.max(0, Math.min(CARDS.length - 1, next));
    if (index !== compactActive) selectCard(index, event.currentTarget.querySelectorAll(".hero-card")[index]);
  };

  return (
    <nav
      className="hero-deck"
      aria-label="Quick Navigation"
      onPointerLeave={() => setHovered(null)}
      onPointerDown={startTouch}
      onPointerUp={finishTouch}
      onPointerCancel={event => {
        if (touchStart.current?.pointerId === event.pointerId) touchStart.current = null;
      }}
      onClickCapture={event => {
        if (event.detail === 0 || !wasSwipe.current) return;
        wasSwipe.current = false;
        event.preventDefault();
        event.stopPropagation();
      }}
      onBlur={event => {
        if (!event.currentTarget.contains(event.relatedTarget)) setFocused(null);
      }}
      onKeyDown={event => {
        if (event.key !== "Escape") return;
        setHovered(null);
        setFocused(null);
        setSelected(null);
      }}
    >
      {CARDS.map((card, index) => (
        <div
          key={card.id}
          className="hero-card group"
          data-active={active === index ? "" : undefined}
          data-direction={active === null ? undefined : Math.sign(index - active)}
          data-next={active !== null && index === active + 1 ? "" : undefined}
          data-compact-active={compactActive === index ? "" : undefined}
          data-compact-after={index > compactActive ? "" : undefined}
          style={{
            "--deck-order": index,
            "--deck-progress": index / (CARDS.length - 1),
            "--deck-turn": `${RESTING_ROTATIONS[index]}deg`,
            "--deck-settle": index % 2 === 0 ? "6px" : "10px",
          } as CSSProperties}
          onPointerMove={event => {
            if (event.pointerType === "mouse" && window.matchMedia("(width >= 43rem) and (hover: hover) and (pointer: fine)").matches) {
              setHovered(index);
              const card = event.currentTarget;
              const bounds = card.getBoundingClientRect();
              card.style.setProperty("--glint-x", ((event.clientX - bounds.left) / bounds.width * 100).toFixed(1) + "%");
              card.style.setProperty("--glint-y", ((event.clientY - bounds.top) / bounds.height * 100).toFixed(1) + "%");
            }
          }}
        >
          <div className="hero-card-heading">
            <span className="hero-card-number">{card.num}</span>
            <span className="hero-card-title">{card.title}</span>
          </div>
          <div className="hero-card-symbol" aria-hidden="true"><card.Icon /></div>
          <span className="hero-card-subtitle">{card.subtitle}</span>
          <button
            type="button"
            className="hero-card-select"
            aria-label={`Select ${card.title}`}
            aria-pressed={(selected ?? 0) === index}
            onFocus={event => {
              if (event.currentTarget.matches(":focus-visible")) {
                setHovered(null);
                setFocused(index);
              }
            }}
            onClick={event => selectCard(index, event.currentTarget)}
          />
          <Link
            className="hero-card-open"
            href={`#${card.id}`}
            aria-label={`Go to ${card.title}`}
            onFocus={event => {
              if (event.currentTarget.matches(":focus-visible")) {
                setHovered(null);
                setFocused(index);
              }
            }}
            onClick={event => {
              announceCompanion("card", card.id, event.currentTarget);
              setHovered(null);
              setFocused(null);
            }}
          >
            <MoveRight size={16} aria-hidden="true" />
          </Link>
        </div>
      ))}
    </nav>
  );
};
