/**
 * How a leg with joints walks. Pure: where the foot goes comes first, and the joints follow from it
 * (inverse kinematics), so a foot on the floor goes back exactly as fast as the body goes forward
 * and never slides. Each limb is worked out once, as css keyframes that go in its drawing.
 *
 * A cycle is two steps, from a foot's landing to its next one. It lasts what `--cycle` says
 * (mascots.css): the floor it covers, `strideOf`, over the speed that the pet really goes at.
 */

/** Lengths in the mascots' units, angles in degrees; 0 hangs down, and less than 0 is forward. */
export interface Limb {
  /** Its keyframes: `mascot-<name>-<joint>`. */
  name: string;
  hip: { x: number; y: number };
  /** From the hip to the knee, to the ankle, and to the foot. */
  bones: readonly [number, number, number];
  /** Where the knee points: 1 forward, -1 back, as an elbow. */
  knee: 1 | -1;
  /** The foot's joint over the floor (y = 180), and the middle of its step from the hip. */
  sole: number;
  ahead: number;
  /** Half the way that the foot goes on the floor, the part of the cycle it is on it, and how high it comes back. */
  reach: number;
  duty: number;
  lift: number;
  /** Where in the body's cycle it lands. */
  phase: number;
  /** The last bone's angle and the foot's: [moment of its own cycle, degrees], the first at 0. */
  ankle: readonly Key[];
  toes: readonly Key[];
}
type Key = readonly [at: number, value: number];

/** The body goes up and down once a step, `rise` each way: lowest as a hind foot lands. */
export const bobAt = (t: number, rise: number) => rise * Math.cos(4 * Math.PI * (t - 0.06));

export const strideOf = ({ reach, duty }: Pick<Limb, "reach" | "duty">) => (2 * reach) / duty;

const smooth = (k: number) => k * k * (3 - 2 * k);
const wrap = (t: number) => ((t % 1) + 1) % 1;

/** Between two keys, smoothly; after the last one, the first again. */
function between(keys: readonly Key[], t: number): number {
  const next = keys.findIndex(([at]) => at > t);
  const [from, a] = keys[(next < 0 ? keys.length : next) - 1];
  const [to, b] = next < 0 ? [1, keys[0][1]] : keys[next];
  return a + (b - a) * smooth((t - from) / (to - from));
}

/** Where the foot is in its own cycle, from the middle of its step: on the floor, and back over it. */
export function footAt({ reach, duty, lift }: Pick<Limb, "reach" | "duty" | "lift">, t: number) {
  if (t < duty) return { x: reach * (1 - (2 * t) / duty), y: 0 };
  const k = (t - duty) / (1 - duty);
  return { x: reach * (2 * smooth(k) - 1), y: -lift * Math.sin(Math.PI * k ** 0.8) };
}

const RAD = Math.PI / 180;

/** Each joint's turn from the bone before it, with the foot at `x`, `y` from the hip. */
function solve(limb: Limb, x: number, y: number, ankle: number, toes: number): number[] {
  const [a, b, c] = limb.bones;
  const dx = x + c * Math.sin(ankle * RAD);
  const dy = y - c * Math.cos(ankle * RAD);
  const far = Math.min(a + b - 0.01, Math.max(Math.abs(a - b) + 0.01, Math.hypot(dx, dy)));
  const line = Math.atan2(-dx, dy);
  const open = Math.acos((a * a + far * far - b * b) / (2 * a * far));
  const hip = line - limb.knee * open;
  const knee = Math.atan2(-(dx + a * Math.sin(hip)), dy - a * Math.cos(hip));
  return [hip / RAD, (knee - hip) / RAD, ankle - knee / RAD, toes - ankle];
}

/** On its toes or on its heel, the foot's joint is this much higher: nothing goes under the floor. */
function tipped({ sole }: Limb, toes: number): number {
  const [sin, cos] = [Math.sin(toes * RAD), Math.cos(toes * RAD)];
  return Math.max(0, (sin > 0 ? 9 : -4) * sin - sole * (1 - cos));
}

/** The joints' turns at a moment of the body's cycle. */
export function jointsAt(limb: Limb, t: number, rise = 0): number[] {
  const own = wrap(t - limb.phase);
  const foot = footAt(limb, own);
  const toes = between(limb.toes, own);
  return solve(
    limb,
    limb.ahead + foot.x,
    180 - limb.sole - limb.hip.y + foot.y - tipped(limb, toes) - bobAt(t, rise),
    between(limb.ankle, own),
    toes,
  );
}
/** And standing still, for when nothing moves. */
const standing = (limb: Limb, x = 0) =>
  solve(limb, limb.ahead + x, 180 - limb.sole - limb.hip.y, limb.knee > 0 ? -4 : 0, 0);

const FRAMES = 24;
const turn = (deg: number) => `rotate(${deg.toFixed(1)}deg)`;

/** A limb's keyframes. The one on the other side has the same, half a cycle later (`beat-1`). */
export function keyframes(limb: Limb, rise: number): string {
  const frames = Array.from({ length: FRAMES + 1 }, (_, i) => jointsAt(limb, i / FRAMES, rise));
  return [0, 1, 2, 3]
    .map(
      (joint) =>
        `@keyframes mascot-${limb.name}-${joint}{${frames.map((f, i) => `${+((i / FRAMES) * 100).toFixed(2)}%{transform:${turn(f[joint])}}`).join("")}}`,
    )
    .join("");
}

/** The limb with something drawn on each bone, from its joint at 0 0 down to the next one. */
export function limb(
  it: Limb,
  beat: 0 | 1,
  parts: readonly [thigh: string, shin: string, ankle: string, foot: string],
  x = it.hip.x,
): string {
  const turns = standing(it, beat ? -9 : 9);
  const from = [`${x} ${it.hip.y}`, ...it.bones.map((long) => `0 ${long}`)];
  // The far bones first: each one is under the one before it.
  const joint = (i: number): string =>
    i > 3
      ? ""
      : `<g transform="translate(${from[i]})"><g class="joint beat-${beat}" style="animation-name:mascot-${it.name}-${i}" transform="rotate(${turns[i].toFixed(1)})">${joint(i + 1)}${parts[i]}</g></g>`;
  return joint(0);
}

/** A bone's flesh: round at both ends, from one thickness to another. */
export function flesh(long: number, top: number, bottom: number): string {
  return `M${-top} 0A${top} ${top} 0 0 1 ${top} 0L${bottom} ${long}A${bottom} ${bottom} 0 0 1 ${-bottom} ${long}Z`;
}
