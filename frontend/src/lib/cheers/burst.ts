/** Where everything of a word over the table goes (CheerBurst.svelte). */
import type { Level } from "./words";

/** A word's letters, each with its place on the arc: from -1 on the left to 1 on the right. */
export function letters(word: string): { char: string; at: number }[] {
  const middle = (word.length - 1) / 2;
  return [...word].map((char, i) => ({ char, at: middle ? (i - middle) / middle : 0 }));
}

export interface Spark {
  /** How far it flies, in letters' heights. */
  x: number;
  y: number;
  /** How much it turns on its way, in degrees. */
  turn: number;
  size: number;
  wait: number;
  /** A lit match; the others are embers. */
  match: boolean;
}

/** How many things fly out with each level. */
const FLYING = { 1: 10, 2: 18, 3: 28 };

/** What flies out of a word: all around it, no two the same, and another way each time. */
export function sparks(level: Level, seed: number): Spark[] {
  const count = FLYING[level];
  const random = (i: number, salt: number) => {
    const n = Math.sin((seed * 31 + i) * 12.9898 + salt * 78.233) * 43758.5453;
    return n - Math.floor(n);
  };
  return Array.from({ length: count }, (_, i) => {
    const angle = ((i + random(i, 1) * 0.8) / count) * 2 * Math.PI;
    const far = 1.4 + random(i, 2) * (0.8 + 0.4 * level);
    return {
      x: Number((Math.cos(angle) * far * 1.5).toFixed(2)),
      y: Number((Math.sin(angle) * far).toFixed(2)),
      turn: Math.round((random(i, 3) - 0.5) * 900),
      size: Number((0.6 + random(i, 4) * 0.7).toFixed(2)),
      wait: Math.round(60 + random(i, 5) * 260),
      match: i % 2 === 0,
    };
  });
}
