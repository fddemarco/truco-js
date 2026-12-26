/**
 * What a victory scene moves with: values that change along the time (`track`) and arms that
 * reach for a point (`reach`). Pure, so that a scene is only a function of its second: the
 * player, the preview and the tests ask for any instant.
 */

export type Ease = (t: number) => number;
export const linear: Ease = (t) => t;
export const soft: Ease = (t) => t * t * (3 - 2 * t);
export const into: Ease = (t) => t * t * t;
export const out: Ease = (t) => 1 - (1 - t) ** 3;
export const sharp: Ease = (t) => 1 - (1 - t) ** 5;
/** Goes a little past where it stops. */
export const back: Ease = (t) => 1 + 2.7 * (t - 1) ** 3 + 1.7 * (t - 1) ** 2;

/** [second, value, how it gets there from the one before] */
export type Key = readonly [at: number, value: number, ease?: Ease];

/** The value at `t`: before the first key and after the last one, theirs. */
export function track(t: number, keys: readonly Key[]): number {
  if (t <= keys[0][0]) return keys[0][1];
  for (let i = 1; i < keys.length; i++) {
    const [at, value, ease = soft] = keys[i];
    if (t >= at) continue;
    const [from, was] = keys[i - 1];
    return was + (value - was) * ease((t - from) / (at - from));
  }
  return keys[keys.length - 1][1];
}

/** 0 outside, 1 in the middle: a bump that starts at `at` and takes `long` seconds. */
export const bump = (t: number, at: number, long: number): number =>
  t <= at || t >= at + long ? 0 : Math.sin((Math.PI * (t - at)) / long);

/** A shake that dies away. */
export const shake = (t: number, at: number, size: number, long = 0.35): [number, number] => {
  if (t < at || t > at + long) return [0, 0];
  const left = size * (1 - (t - at) / long) ** 2;
  return [left * Math.sin((t - at) * 95), left * Math.cos((t - at) * 121)];
};

export interface Point {
  x: number;
  y: number;
}

export interface Arm {
  /** Degrees: 0 points right and 90 down. */
  upper: number;
  fore: number;
  elbow: Point;
  hand: Point;
}

/**
 * An arm of two bones from the shoulder to the hand. The elbow falls where a person's does: down,
 * and to the `outside` (-1 for the arm on the left of the picture, 1 for the other). A hand too
 * far away is left where the arm ends.
 */
export function reach(
  shoulder: Point,
  hand: Point,
  upper: number,
  fore: number,
  outside: 1 | -1,
): Arm {
  const dx = hand.x - shoulder.x;
  const dy = hand.y - shoulder.y;
  const far = Math.hypot(dx, dy) || 1;
  const d = Math.min(Math.max(far, Math.abs(upper - fore) + 1), upper + fore - 1);
  const way = Math.atan2(dy, dx);
  const open = Math.acos((upper * upper + d * d - fore * fore) / (2 * upper * d));
  const falls = (a: number) => Math.sin(a) + 0.6 * outside * Math.cos(a);
  const a = falls(way + open) >= falls(way - open) ? way + open : way - open;
  const elbow = { x: shoulder.x + Math.cos(a) * upper, y: shoulder.y + Math.sin(a) * upper };
  const end = { x: shoulder.x + Math.cos(way) * d, y: shoulder.y + Math.sin(way) * d };
  const b = Math.atan2(end.y - elbow.y, end.x - elbow.x);
  return { upper: (a * 180) / Math.PI, fore: (b * 180) / Math.PI, elbow, hand: end };
}

/** What a part does at an instant: only what it says changes. */
export interface Place {
  x?: number;
  y?: number;
  turn?: number;
  /** What it turns and grows about, in its own units. */
  about?: readonly [number, number];
  scale?: number | readonly [number, number];
  show?: boolean;
}
export type Pose = Record<string, Place>;

export function transform({ x = 0, y = 0, turn = 0, about, scale = 1 }: Place): string {
  const [sx, sy] = typeof scale === "number" ? [scale, scale] : scale;
  const f = (v: number) => Number(v.toFixed(2));
  let to = `translate(${f(x + (about?.[0] ?? 0))} ${f(y + (about?.[1] ?? 0))})`;
  if (turn) to += ` rotate(${f(turn)})`;
  if (sx !== 1 || sy !== 1) to += ` scale(${sx.toFixed(4)} ${sy.toFixed(4)})`;
  if (about) to += ` translate(${f(-about[0])} ${f(-about[1])})`;
  return to;
}
