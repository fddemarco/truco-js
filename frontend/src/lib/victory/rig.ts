/**
 * What a victory scene is made with: values that change along the time (`track`) and what they
 * do to a part (`transform`). Pure, so that a scene is only a function of its second: the
 * player, the preview and the tests ask for any instant.
 */

export type Ease = (t: number) => number;
export const soft: Ease = (t) => t * t * (3 - 2 * t);
export const out: Ease = (t) => 1 - (1 - t) ** 3;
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

export interface Point {
  x: number;
  y: number;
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
  /** How much of it is seen, from 0 to 1. */
  fade?: number;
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
