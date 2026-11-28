import type { CSSProperties } from "react";
import styles from "./EntrySequence.module.css";

type Point = [x: number, y: number];

function line(from: Point, to: Point, count: number): Point[] {
  return Array.from({ length: count }, (_, index) => {
    const along = index / (count - 1);
    return [from[0] + (to[0] - from[0]) * along, from[1] + (to[1] - from[1]) * along];
  });
}

const signature: Point[] = [
  ...line([208, 117], [254, 216], 24),
  ...line([255, 214], [299, 117], 24),
  ...Array.from({ length: 55 }, (_, index): Point => {
    const angle = (-39 - index / 54 * 302) * Math.PI / 180;
    return [361 + 51 * Math.cos(angle), 165 + 51 * Math.sin(angle)];
  }),
  ...line([409, 181], [409, 166], 5),
  ...line([409, 165], [369, 165], 10),
];

function variation(seed: number) {
  const value = Math.sin(seed * 97.413 + 17.23) * 14311.378;
  return value - Math.floor(value);
}

const dots = signature.flatMap(([x, y], index) => [0, 1].map((layer) => {
  const seed = index * 2 + layer;
  return {
    x: +(x + (variation(seed + 14) - .5) * 9).toFixed(1),
    y: +(y + (variation(seed + 49) - .5) * 9).toFixed(1),
    radius: +(.72 + variation(seed + 48) * (layer ? .65 : 1.12)).toFixed(2),
    alpha: layer ? .46 : .95,
    rose: (seed + Math.floor(seed / 10)) % 6 === 0,
  };
}));

const clouds = Array.from({ length: 10 }, (_, index) => {
  const angle = index * Math.PI / 5;
  const reach = .42 + .58 * variation(index + 40);
  const direction = (offset: number) => ({
    x: +(Math.cos(angle + offset) * reach).toFixed(2),
    y: +(Math.sin(angle + offset) * reach * .62).toFixed(2),
  });
  const origin = direction(0);
  const turn = direction(.76);
  const drift = direction(-.42);
  return {
    dots: dots.filter((_, dot) => dot % 10 === index),
    motion: {
      "--from-x": origin.x, "--from-y": origin.y,
      "--turn-x": turn.x, "--turn-y": turn.y,
      "--drift-x": drift.x, "--drift-y": drift.y,
      "--delay": `${Math.round(variation(index + 9) * 86)}ms`,
    } as CSSProperties,
  };
});

const filaments = [
  "M47 195C181 86 401 72 554 154",
  "M37 226C172 135 316 208 568 106",
  "M65 252C241 235 462 98 545 192",
  "M82 259C231 152 394 282 526 218",
  "M106 283C274 241 333 273 509 231",
];

export function EntrySequence() {
  return (
    <div id="portfolio-entry" className={styles.entry} aria-hidden="true">
      <div className={styles.sequence}>
        <svg className={styles.filaments} viewBox="0 0 620 355" focusable="false">
          {filaments.map((path) => <path key={path} d={path} pathLength="1" />)}
        </svg>
        {clouds.map(({ dots, motion }, index) => (
          <div key={index} className={styles.cloud} style={motion}>
            <svg viewBox="0 0 620 355" focusable="false">
              {dots.map(({ x, y, radius, alpha, rose }, dot) => (
                <circle key={dot} cx={x} cy={y} r={radius} opacity={alpha} className={rose ? styles.rose : undefined} />
              ))}
            </svg>
          </div>
        ))}
        <span className={styles.name}>VAISHNAV GADAMSETTY</span>
      </div>
    </div>
  );
}
