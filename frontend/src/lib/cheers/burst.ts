/** The picture of a word over the table and what flies out of it (CheerBurst.svelte). */
import type { Level, Word } from "./words";

/** A word's drawing, whose parts move on their own (`tools/cheers/drawings.py`). */
export interface Drawing {
  /** The `<svg>` itself: an `<img>` would keep its parts to itself. */
  svg: string;
  box: string;
  /** Its width for each unit of height. */
  ratio: number;
  /** The id of the paper's shape in it. */
  paper: string;
}

export function read(word: Word, svg: string): Drawing {
  const box = /viewBox="([^"]+)"/.exec(svg)?.[1] ?? "0 0 1 1";
  const [, , width, height] = box.split(" ").map(Number);
  return { svg, box, ratio: width / height, paper: `paper-${word.toLowerCase()}` };
}

const fetched = new Map<Word, Promise<Drawing | null>>();

/** Fetched once. Null if there is no connection, and asked for again the next time. */
export function drawing(word: Word): Promise<Drawing | null> {
  let one = fetched.get(word);
  if (!one) {
    one = fetch(`/cheers/${word.toLowerCase()}.svg`)
      .then(async (res) => (res.ok ? read(word, await res.text()) : null))
      .catch(() => null)
      .then((found) => {
        if (!found) fetched.delete(word);
        return found;
      });
    fetched.set(word, one);
  }
  return one;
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
