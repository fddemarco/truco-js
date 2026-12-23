/**
 * Ludo's board as a drawing: where each square is and what is printed on it, once for the 3D
 * table, the flat one and the lessons. A square is 1 wide; the middle of the board is (0, 0),
 * x goes right and z towards the player. An arm's own things are worked out for the one at the
 * bottom left and turned into place: a quarter turn clockwise per arm.
 */
import { ARM, CASA, LAST, META, SALIDA, square, STAR, type Side } from "./rules";

/** The printed board's half side: fifteen squares. */
export const HALF = 7.5;
/** The arms' colours: also told apart by how light they are. */
export const COLOURS = ["#c23b2e", "#2d5f9f", "#e6ab2b", "#4fae86"] as const;
export const PAPER = "#f1e6cd";
export const INK = "#2a1a10";

export type Spot = readonly [x: number, z: number];

/** A quarter turn clockwise, `times` times. */
export function turned([x, z]: Spot, times: number): Spot {
  let at: Spot = [x, z];
  for (let i = (times + 4) % 4; i > 0; i--) at = [-at[1], at[0]];
  return at;
}

/** The first arm's thirteen squares, from its salida to the one before the next salida. */
const WAY: readonly Spot[] = [
  ...[6, 5, 4, 3, 2].map((z): Spot => [-1, z]),
  ...[-2, -3, -4, -5, -6, -7].map((x): Spot => [x, 1]),
  [-7, 0],
  [-7, -1],
];
const CASA_AT: Spot = [-4.5, 4.5];

const squareAt = (n: number): Spot => turned(WAY[n % ARM], Math.floor(n / ARM));

/** Where a token of `arm` stands; `token` tells apart the ones in the casa and on the meta. */
export function spotOf(arm: number, step: number, token = 0): Spot {
  const on = square(arm, step);
  if (on !== null) return squareAt(on);
  if (step === CASA) {
    const [x, z] = CASA_AT;
    return turned([x + (token % 2 ? 1 : -1), z + (token > 1 ? 1 : -1)], arm);
  }
  if (step === META) return turned([(token - 1.5) * 0.46, 1.16], arm);
  return turned([0, 6 - (step - LAST - 1)], arm);
}

/** The squares a token steps on from `start` to `end`, with the first. */
export function wayOf(arm: number, start: number, end: number, token = 0): Spot[] {
  const steps = Array.from({ length: end - start + 1 }, (_, i) => start + i);
  return steps.map((step) => spotOf(arm, step, token));
}

/** A token on the board: where, and how big when it shares its square. */
export interface Placed {
  seat: number;
  token: number;
  at: Spot;
  size: number;
}

/** Everyone's tokens. The ones on one square stand side by side. `home` is the arm the player
 * looks from: the board is turned so it is the near one on the left. */
export function placed(sides: readonly Side[], home: number): Placed[] {
  const all = sides.flatMap(({ arm, tokens }, seat) =>
    tokens.map((step, token) => ({
      seat,
      token,
      at: turned(spotOf(arm, step, token), -home),
      crowd: step >= SALIDA && step < META,
    })),
  );
  return all.map(({ seat, token, at, crowd }) => {
    const here = all.filter((o) => o.crowd && same(o.at, at));
    if (!crowd || here.length < 2) return { seat, token, at, size: crowd ? 1 : 0.95 };
    const i = here.findIndex((o) => o.seat === seat && o.token === token);
    const wide = here.length > 4 ? 3 : 2;
    const rows = Math.ceil(here.length / wide);
    const gap = wide === 3 ? 0.31 : 0.42;
    const x = ((i % wide) - (wide - 1) / 2) * gap;
    const z = (Math.floor(i / wide) - (rows - 1) / 2) * gap;
    return { seat, token, at: [at[0] + x, at[1] + z], size: wide === 3 ? 0.55 : 0.74 };
  });
}
const same = (a: Spot, b: Spot) => Math.hypot(a[0] - b[0], a[1] - b[1]) < 0.01;

/** A move the player can choose: its token, and where it would stop. */
export interface Offer {
  seat: number;
  token: number;
  from: Spot;
  to: Spot;
  eats: boolean;
}

/** The offer a tap at (x, z) means: the nearest token or destination, if it is near enough for
 * a finger on a phone's small squares. */
export function offerAt(offers: readonly Offer[], [x, z]: Spot, reach = 1.1): Offer | null {
  const far = (o: Offer) =>
    Math.min(...[o.from, o.to].map((at) => Math.hypot(at[0] - x, at[1] - z)));
  const near = offers.filter((o) => far(o) <= reach);
  return near.length ? near.reduce((best, o) => (far(o) < far(best) ? o : best)) : null;
}

// --- what is printed on it --------------------------------------------------------------------

export type Shape =
  | { kind: "poly"; points: Spot[]; fill: string }
  | { kind: "circle"; at: Spot; r: number; fill: string };

/** A square, or anything square, by its middle. */
const box = ([x, z]: Spot, half: number): Spot[] => [
  [x - half, z - half],
  [x + half, z - half],
  [x + half, z + half],
  [x - half, z + half],
];
const star = ([x, z]: Spot, r: number): Spot[] =>
  Array.from({ length: 10 }, (_, i): Spot => {
    const [size, turn] = [i % 2 ? r * 0.45 : r, (i * Math.PI) / 5];
    return [x + Math.sin(turn) * size, z - Math.cos(turn) * size];
  });
/** An arrow pointing away from the player. */
const arrow = ([x, z]: Spot, r: number): Spot[] => [
  [x, z - r],
  [x + r * 0.8, z],
  [x + r * 0.3, z],
  [x + r * 0.3, z + r],
  [x - r * 0.3, z + r],
  [x - r * 0.3, z],
  [x - r * 0.8, z],
];

const EDGE = 0.47; // half a square, less the line around it

/** Everything printed on the board, bottom first, seen from `home`'s arm. */
export function print(home: number): Shape[] {
  const shapes: Shape[] = [{ kind: "poly", points: box([0, 0], HALF), fill: INK }];
  for (let arm = 0; arm < 4; arm++) {
    const colour = COLOURS[arm];
    const poly = (points: Spot[], fill: string) =>
      shapes.push({ kind: "poly", points: points.map((p) => turned(p, arm - home)), fill });
    const circle = (at: Spot, r: number, fill: string) =>
      shapes.push({ kind: "circle", at: turned(at, arm - home), r, fill });

    poly(box(CASA_AT, 2.97), colour);
    circle(CASA_AT, 2.45, PAPER);
    for (let token = 0; token < 4; token++) {
      const at = turned(spotOf(arm, CASA, token), -arm);
      circle(at, 0.62, colour);
      circle(at, 0.5, PAPER);
    }
    WAY.forEach((at, i) => poly(box(at, EDGE), i ? PAPER : colour));
    poly(arrow(WAY[0], 0.28), PAPER);
    poly(star(WAY[STAR], 0.36), "#b99a5f");
    for (let z = 6; z >= 2; z--) poly(box([0, z], EDGE), colour);
    poly(arrow([0, 7], 0.28), colour);
    poly(
      [
        [0, 0.05],
        [1.4, 1.47],
        [-1.4, 1.47],
      ],
      colour,
    );
  }
  return shapes;
}
