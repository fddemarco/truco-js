/**
 * What a pet does on the home screen, between the matchboxes. Pure: PetLife.svelte measures the
 * page and draws it.
 *
 * It lives in its place under the title, and every few seconds it does something else (its `acts`,
 * in turn: acts.ts): it hides in a box, gets up on one, plays, goes for a walk. In a box it is
 * found with a tap, and hides in another. A tap on the bare table calls it. It walks over anything, but it only stops
 * where it covers nothing, but for its eyes over a box's edge.
 */
import {
  calm,
  duck,
  getOut,
  isEdge,
  other,
  peek,
  stay,
  turnUp,
  walk,
  type Edge,
  type HomeStep,
  type Manner,
  type Place,
  type Point,
  type Room,
} from "./acts";
import type { Box } from "./visits";

/** Times it has to be found in a row before it gives up. */
export const FINDS = 3;

/** The first thing it does, soon after the page opens: a moment in its place. */
export const arrive = (me: Manner): HomeStep[] => [calm(me, 2600)];

/**
 * What it does next, the `turn`-th time (from 0), being `at`. With its place out of sight (the page
 * was scrolled) it stays in the boxes there are.
 */
export function next(
  me: Manner,
  turn: number,
  room: Room,
  at: Place,
  luck: () => number = Math.random,
): HomeStep[] {
  const { acts, rests } = me;
  if (!room.home) return hiddenIn(me, room, at, luck) ?? [calm(me, 4000)];
  for (let i = 0; i < acts.length; i++) {
    const steps = acts[(turn + i) % acts.length](me, room, luck);
    if (steps) return [...steps, ...rests[turn % rests.length]];
  }
  return rests[turn % rests.length];
}

/** The page moved, and it isn't in it any more: it turns up in a box that is. */
export function hiddenIn(
  me: Manner,
  room: Room,
  at: Place,
  luck: () => number = Math.random,
): HomeStep[] | null {
  const was = isEdge(at) ? room.hides.find((e) => e.box === at.box) : undefined;
  const to = other(room.hides, was, luck()) ?? was;
  if (!to) return null;
  const back = room.home ? [getOut(me), walk(me, "home")] : [];
  return [duck(me), turnUp(me, to), peek(me, 7000), ...back];
}

/**
 * Tapped with its eyes over the edge of a box, for the `finds`-th time in a row (from 1): it hides
 * in another one, or gives up and comes home.
 */
export function found(
  me: Manner,
  finds: number,
  room: Room,
  at: Place,
  luck: () => number = Math.random,
): HomeStep[] {
  const { found, beaten } = me;
  const here = isEdge(at) ? room.hides.find((e) => e.box === at.box) : undefined;
  const to = other(room.hides, here, luck());
  const caught = stay("sit", found, 1300, { depth: "out", shakes: true });
  if (finds >= FINDS || !to)
    return [
      caught,
      ...(room.home ? [walk(me, "home")] : []),
      stay(...beaten, 3500),
      calm(me, 4000),
    ];
  return [
    caught,
    duck(me),
    turnUp(me, to),
    peek(me, 7000),
    ...(room.home ? [getOut(me), walk(me, "home"), calm(me, 5000)] : []),
  ];
}

/** Called to a point of the table. `inBox`: it has to get out of one first. */
export function called(me: Manner, to: Point, inBox: boolean): HomeStep[] {
  const ball = me.ball ? { ball: to } : {};
  return [
    ...(inBox ? [getOut(me)] : me.ball ? [calm(me, 350, ball)] : []),
    walk(me, to, ball),
    me.called,
    walk(me, "home"),
    calm(me, 5000),
  ];
}

/** Tapped anywhere but in a box, `now`, for the `taps`-th time (from 0). Null: nothing changes. */
export function petted(
  me: Manner,
  now: HomeStep,
  rest: HomeStep[],
  taps: number,
): HomeStep[] | null {
  const steps = me.tapped(now, taps);
  // Then it goes on, without the match or the ball it was with.
  return (
    steps && [...steps, calm(me, 2500), ...rest.filter((s) => s.match === undefined && !s.ball)]
  );
}

/* ---------- Where there is room ---------- */

/** Where along a box's edge its eyes can be. */
const ALONG = [0.72, 0.5, 0.28];

const covered = (at: Box, taken: readonly Box[]): number =>
  taken.reduce(
    (sum, b) =>
      sum +
      Math.max(0, Math.min(at.right, b.right) - Math.max(at.left, b.left)) *
        Math.max(0, Math.min(at.bottom, b.bottom) - Math.max(at.top, b.top)),
    0,
  );
/** What it takes up standing at a point, `wide` and `tall` in px. */
const body = ({ x, y }: Point, wide: number, tall: number): Box => ({
  left: x - wide / 2,
  right: x + wide / 2,
  top: y - tall,
  // A turned box's corner is a little over its edge.
  bottom: y - 6,
});

/** The place along a box's edge where it covers the least of what is `taken` over it. */
export function hideOn(id: string, cover: Box, taken: readonly Box[], size: number): Edge {
  const at = (along: number) =>
    covered(
      body(
        { x: cover.left + (cover.right - cover.left) * along, y: cover.top },
        size * 0.4,
        size * 0.3,
      ),
      taken,
    );
  const along = ALONG.reduce((best, a) => (at(a) < at(best) ? a : best));
  return { box: id, along };
}
/** The middle of it on a box: a little to the right, since its tail is thinner than its head. */
const TOP = 0.54;
/** A box's top, if there is room to sit and to lie on it without covering anything. */
export function topOf(id: string, cover: Box, taken: readonly Box[], size: number): Edge | null {
  const at = { x: cover.left + (cover.right - cover.left) * TOP, y: cover.top };
  const sitting = body(at, size * 0.36, size * 0.62);
  const lying = body(at, size * 0.75, size * 0.3);
  return covered(sitting, taken) + covered(lying, taken) ? null : { box: id, along: TOP, up: true };
}
/** The points beside its place, on its same line, where it would cover nothing. */
export function walkFrom(
  home: Point,
  limits: { left: number; right: number },
  taken: readonly Box[],
  size: number,
): Point[] {
  const half = size * 0.4;
  const points: Point[] = [];
  for (let x = limits.left + half; x <= limits.right - half; x += size / 4)
    if (
      Math.abs(x - home.x) > size * 0.3 &&
      !covered(body({ x, y: home.y }, half * 2, size * 0.55), taken)
    )
      points.push({ x, y: home.y });
  return points;
}
