/** The picture of a word over the table and what flies out of it (CheerBurst.svelte). */
import sizes from "./stickers.json";
import type { Level, Word } from "./words";

const SIZES: Readonly<Record<string, number[]>> = sizes;

/** A word's painted sticker (`tools/cheers/stickers.py`) and its shape; no `src` until it has one. */
export function sticker(word: Word): { src: string | null; ratio: number } {
  const id = word.toLowerCase();
  const size = SIZES[id];
  return size
    ? { src: `/cheers/${id}.webp`, ratio: Number((size[0] / size[1]).toFixed(3)) }
    : { src: null, ratio: 2 };
}

export interface Spark {
  /** How far it flies, in fifths of the sticker's width. */
  x: number;
  y: number;
  /** The way it points as it leaves, outwards, and how much it turns on its way, in degrees. */
  angle: number;
  turn: number;
  size: number;
  wait: number;
  /** A lit match; the others are sparks. */
  match: boolean;
}

/** How many things fly out with each level. */
const FLYING = { 1: 8, 2: 14, 3: 22 };

/** What flies out of a word: all around it, no two the same, and another way each time. */
export function sparks(level: Level, seed: number): Spark[] {
  const count = FLYING[level];
  const random = (i: number, salt: number) => {
    const n = Math.sin((seed * 31 + i) * 12.9898 + salt * 78.233) * 43758.5453;
    return n - Math.floor(n);
  };
  return Array.from({ length: count }, (_, i) => {
    const angle = ((i + random(i, 1) * 0.8) / count) * 2 * Math.PI;
    const far = 2.1 + random(i, 2) * 1.2;
    const x = Math.cos(angle) * far * 1.5;
    const y = Math.sin(angle) * far;
    return {
      x: Number(x.toFixed(2)),
      y: Number(y.toFixed(2)),
      angle: Math.round((Math.atan2(y, x) * 180) / Math.PI + 90),
      turn: Math.round((random(i, 3) - 0.5) * 700),
      size: Number((0.6 + random(i, 4) * 0.5).toFixed(2)),
      wait: Math.round(random(i, 5) * 160),
      match: i % 2 === 0,
    };
  });
}
