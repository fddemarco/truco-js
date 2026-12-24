/**
 * Lettering laid out with matches: each letter is a few sticks on a grid one match wide and two
 * tall, a little crooked, as a hand leaves them on a table.
 */

/** A match from its bare end to its head, in matches (1 = a match's length). */
export interface Match {
  x1: number;
  y1: number;
  x2: number;
  y2: number;
}

/** A match's flame, in matches: its foot is on the head, a little under (0, 0). */
export const FLAME = {
  outer:
    "M0 .13C-.2 .1-.2-.12-.09-.26C-.05-.36 0-.42 .01-.56C.12-.42 .22-.2 .17-.02C.14 .09 .08 .13 0 .13Z",
  inner:
    "M0 .1C-.1 .08-.1-.05-.03-.14C0-.2 .02-.24 .03-.3C.1-.2 .13-.07 .09 .02C.07 .08 .04 .1 0 .1Z",
};

type Stick = readonly [number, number, number, number];
interface Glyph {
  width: number;
  sticks: readonly Stick[];
  /** A head on its own: the dot of a question mark. */
  dot?: readonly [number, number];
}

const LEFT: Stick[] = [[0, 2, 0, 1], [0, 1, 0, 0]]; // prettier-ignore
const RIGHT: Stick[] = [[1, 0, 1, 1], [1, 1, 1, 2]]; // prettier-ignore

// prettier-ignore
const GLYPHS: Record<string, Glyph> = {
  A: { width: 1, sticks: [[0, 2, 0, 1], [0, 1, 0.5, 0], [1, 1, 0.5, 0], [1, 2, 1, 1], [0, 1, 1, 1]] },
  C: { width: 0.9, sticks: [[0, 0, 0.9, 0], ...LEFT, [0, 2, 0.9, 2]] },
  D: { width: 1, sticks: [...LEFT, [0, 0, 0.75, 0.2], [0.75, 0.2, 1, 1], [1, 1, 0.75, 1.8], [0, 2, 0.75, 1.8]] },
  E: { width: 0.9, sticks: [...LEFT, [0, 0, 0.9, 0], [0, 1, 0.8, 1], [0, 2, 0.9, 2]] },
  É: { width: 0.9, sticks: [...LEFT, [0, 0, 0.9, 0], [0, 1, 0.8, 1], [0, 2, 0.9, 2], [0.2, -0.28, 0.85, -0.68]] },
  F: { width: 0.85, sticks: [...LEFT, [0, 0, 0.9, 0], [0, 1, 0.8, 1]] },
  G: { width: 1, sticks: [[0, 0, 0.95, 0], ...LEFT, [0, 2, 1, 2], [1, 2, 1, 1.05], [1, 1.05, 0.45, 1.05]] },
  H: { width: 1, sticks: [...LEFT, [0, 1, 1, 1], ...RIGHT] },
  I: { width: 0, sticks: LEFT },
  J: { width: 0.9, sticks: [[0.9, 1, 0.9, 0], [0.9, 2, 0.9, 1], [0.9, 2, 0, 2], [0, 2, 0, 1.35]] },
  L: { width: 0.85, sticks: [...LEFT, [0, 2, 0.9, 2]] },
  M: { width: 1.3, sticks: [...LEFT, [0.65, 0.85, 0, 0], [0.65, 0.85, 1.3, 0], [1.3, 0, 1.3, 1], [1.3, 1, 1.3, 2]] },
  N: { width: 1.1, sticks: [...LEFT, [0.55, 1, 0, 0], [0.55, 1, 1.1, 2], [1.1, 1, 1.1, 0], [1.1, 1, 1.1, 2]] },
  O: { width: 1, sticks: [...LEFT, [0, 0, 1, 0], ...RIGHT, [1, 2, 0, 2]] },
  Q: { width: 1, sticks: [...LEFT, [0, 0, 1, 0], ...RIGHT, [1, 2, 0, 2], [0.5, 1.4, 1.2, 2.25]] },
  R: { width: 1, sticks: [...LEFT, [0, 0, 0.9, 0], [0.9, 0, 0.9, 1], [0, 1, 0.9, 1], [0.4, 1.05, 1, 2]] },
  S: { width: 0.95, sticks: [[0, 0, 0.95, 0], [0, 1, 0, 0], [0, 1, 0.95, 1], [0.95, 1, 0.95, 2], [0.95, 2, 0, 2]] },
  T: { width: 1.1, sticks: [[0.55, 0, 0, 0], [0.55, 0, 1.1, 0], [0.55, 1, 0.55, 0.05], [0.55, 2, 0.55, 1]] },
  U: { width: 1, sticks: [[0, 1, 0, 0], [0, 2, 0, 1], [0, 2, 1, 2], [1, 2, 1, 1], [1, 1, 1, 0]] },
  W: { width: 1.3, sticks: [[0, 1, 0, 0], [0, 2, 0, 1], [0, 2, 0.65, 1.15], [1.3, 2, 0.65, 1.15], [1.3, 2, 1.3, 1], [1.3, 1, 1.3, 0]] },
  "!": { width: 0.1, sticks: [[0.05, 1.4, 0.05, 0]], dot: [0.05, 2] },
  "¡": { width: 0.25, sticks: [[0.05, 0.6, 0.05, 2]], dot: [0.05, 0] },
  "?": { width: 0.9, sticks: [[0, 0, 0.9, 0], [0.9, 0, 0.9, 1], [0.9, 1, 0.35, 1], [0.35, 1, 0.35, 1.6]], dot: [0.35, 2] },
  "¿": { width: 0.9, sticks: [[0.9, 2, 0, 2], [0, 2, 0, 1], [0, 1, 0.55, 1], [0.55, 1, 0.55, 0.4]], dot: [0.55, 0] },
  " ": { width: 0.4, sticks: [] },
};

const GAP = 0.6;
/** Pairs whose shapes leave a hole between them, closer than the rest. */
const KERN: Record<string, number> = { LT: -0.5, TA: -0.3, FA: -0.2 };
const LINE = 2.75;
/** Room over the first line for an accent, and around everything for the heads. */
const TOP = 0.8;
const PAD = 0.2;

export const canSpell = (text: string): boolean =>
  [...text.toUpperCase()].every((c) => c === "\n" || c in GLYPHS);

export interface Spelled {
  matches: Match[];
  dots: { x: number; y: number }[];
  width: number;
  height: number;
}

/** The matches that spell a text, whose lines are split by "\n". Always the same for a text. */
export function spell(text: string): Spelled {
  const lines = text.toUpperCase().split("\n");
  const matches: Match[] = [];
  const dots: Spelled["dots"] = [];
  let width = 0;
  let n = 0;
  /** How far the nth end is from where it should be. */
  const off = () => Math.sin(++n * 12.9898) * 0.045;
  lines.forEach((line, row) => {
    let x = PAD;
    const y = TOP + row * LINE;
    [...line].forEach((c, i) => {
      const glyph = GLYPHS[c];
      if (!glyph) return;
      x += KERN[line[i - 1] + c] ?? 0;
      for (const [x1, y1, x2, y2] of glyph.sticks) {
        // Shorter than the grid at both ends, so two matches meet without touching.
        const cut = 0.07 / Math.hypot(x2 - x1, y2 - y1);
        const at = (a: number, b: number, k: number) => a + (b - a) * k;
        matches.push({
          x1: x + at(x1, x2, cut) + off(),
          y1: y + at(y1, y2, cut) + off(),
          x2: x + at(x1, x2, 1 - cut) + off(),
          y2: y + at(y1, y2, 1 - cut) + off(),
        });
      }
      if (glyph.dot) dots.push({ x: x + glyph.dot[0], y: y + glyph.dot[1] });
      x += glyph.width + GAP;
    });
    width = Math.max(width, x - GAP + PAD);
  });
  return { matches, dots, width, height: TOP + (lines.length - 1) * LINE + 2 + PAD * 1.8 };
}
