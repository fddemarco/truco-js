/**
 * The recorded throws (`throws.json`, made by `pnpm bake-throws`) and the turn that makes each
 * die land on the server's number. Plain arithmetic, no three.js, but the recordings are 130
 * KB: only the 3D scene imports this.
 *
 * A die is 1 wide and the felt is y = 0. A recording is the same whatever the numbers: which
 * face it leaves up says how much the die has to be turned inside its own path, before it
 * moves, for the wanted number to be there instead.
 */
import recorded from "./throws.json";

export type Vec = [x: number, y: number, z: number];
/** A rotation, as x, y, z, w. */
export type Turn = [x: number, y: number, z: number, w: number];

/** The way each number faces on the die: opposite faces add up to 7. */
export const FACE: Readonly<Record<number, Vec>> = {
  1: [1, 0, 0],
  2: [0, 1, 0],
  3: [0, 0, 1],
  4: [0, 0, -1],
  5: [0, -1, 0],
  6: [-1, 0, 0],
};

const HZ = recorded.hz;
const THROWS = recorded.throws as Record<string, string[]>;

export interface Flight {
  seconds: number;
  /** 1, or -1 for the throw seen in a mirror: from the other side. */
  mirror: 1 | -1;
  /** Where die `i` is `time` seconds after leaving the cup. */
  at(i: number, time: number): { position: Vec; turn: Turn };
}

const samples = new Map<string, Int16Array>();
function samplesOf(text: string): Int16Array {
  let data = samples.get(text);
  if (!data) {
    data = new Int16Array(Uint8Array.from(atob(text), (c) => c.charCodeAt(0)).buffer);
    samples.set(text, data);
  }
  return data;
}

/** How many different throws there are of `count` dice. */
export const variety = (count: number): number => 2 * THROWS[count].length;

/** The throw of `count` dice that a seed picks. */
export function flight(count: number, seed: number): Flight {
  const list = THROWS[count];
  const data = samplesOf(list[(seed >> 1) % list.length]);
  const mirror = seed & 1 ? -1 : 1;
  const frames = data.length / (7 * count);
  const read = (frame: number, i: number, k: number) => data[(frame * count + i) * 7 + k];

  return {
    seconds: (frames - 1) / HZ,
    mirror,
    at(i, time) {
      const f = Math.min(Math.max(time, 0) * HZ, frames - 1);
      const [a, b] = [Math.floor(f), Math.min(Math.floor(f) + 1, frames - 1)];
      const between = (k: number, sign = 1) =>
        read(a, i, k) + (sign * read(b, i, k) - read(a, i, k)) * (f - a);
      const position: Vec = [(mirror * between(0)) / 1000, between(1) / 1000, between(2) / 1000];
      // Two samples of the same turn can have opposite signs: go the short way round.
      const same = [3, 4, 5, 6].reduce((sum, k) => sum + read(a, i, k) * read(b, i, k), 0);
      const sign = same < 0 ? -1 : 1;
      const turn = [3, 4, 5, 6].map((k) => between(k, sign));
      const size = Math.hypot(...turn);
      const [x, y, z, w] = turn.map((n) => n / size);
      return { position, turn: [x, mirror * y, mirror * z, w] };
    },
  };
}

/** The number on top of a die turned by `turn`. */
export function topOf([x, y, z, w]: Turn): number {
  // How much each of the die's own axes points up.
  const up: Vec = [2 * (x * y + w * z), 1 - 2 * (x * x + z * z), 2 * (y * z - w * x)];
  const height = (n: number) => FACE[n].reduce((sum, c, k) => sum + c * up[k], 0);
  return Object.keys(FACE)
    .map(Number)
    .reduce((best, n) => (height(n) > height(best) ? n : best));
}

/** The turn that brings the face of `wanted` to where the face of `top` is. */
export function swapFaces(wanted: number, top: number): Turn {
  const [a, b] = [FACE[wanted], FACE[top]];
  if (wanted === top) return [0, 0, 0, 1];
  if (wanted + top === 7) {
    // Half a turn, around any axis at a right angle to both.
    const [x, y, z] = a;
    return [Math.abs(z), Math.abs(x), Math.abs(y), 0];
  }
  const h = Math.SQRT1_2;
  return [
    (a[1] * b[2] - a[2] * b[1]) * h,
    (a[2] * b[0] - a[0] * b[2]) * h,
    (a[0] * b[1] - a[1] * b[0]) * h,
    h,
  ];
}
