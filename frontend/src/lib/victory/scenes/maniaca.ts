/**
 * Maníaca: she jumps out of a comic's explosion with a lit bomb, juggles it over her head and
 * shows it to you, delighted. Then it is yours.
 */
import { back, bump, into, linear, out, shake, soft, track, type Point, type Pose } from "../rig";
import { blinks, onStage, puppet, rises, shutter, stand } from "../puppet";
import type { Scene, View } from "../types";
import about from "./maniaca.json";

const { cues } = about;
const LEFT = { x: 22, y: 474 };
const RIGHT = { x: 523, y: 474 };
/** From hand to hand, over the head, and where she shows it at the end. */
const STOPS = [LEFT, RIGHT, LEFT, RIGHT];
const FLIGHT = 0.4;

/** The bomb's place while it is hers: its middle over the hand that has it, or in the air. */
function bombAt(t: number): Point {
  const last = cues.tosses.findLastIndex((at) => t >= at);
  if (last < 0) return LEFT;
  const way = Math.min(1, (t - cues.tosses[last]) / FLIGHT);
  const [from, to] = [STOPS[last], STOPS[last + 1]];
  return { x: from.x + (to.x - from.x) * way, y: from.y - 372 * 4 * way * (1 - way) * 0.98 };
}

function pose(t: number, view: View): Pose {
  const air = cues.tosses.some((at) => t >= at && t < at + FLIGHT);
  const land = cues.tosses.map((at) => at + FLIGHT);
  const thrown = t >= cues.throw;
  const said = t >= cues.line;
  const bounce = Math.abs(Math.sin((t - cues.jump) * 7.3)) * (said ? 16 : 10);
  const down = rises(t, cues.jump, 0.42) - (t > cues.jump + 0.42 ? bounce : 0);
  const at = { x: 0, size: 0.94, down };
  const bomb = bombAt(t);
  const dip = (when: number[]) => when.reduce((sum, a) => sum + 26 * bump(t, a - 0.04, 0.2) - 30 * bump(t, a - FLIGHT - 0.1, 0.2), 0); // prettier-ignore
  const wind = track(t, [[cues.throw - 0.22, 0], [cues.throw - 0.06, 1, out], [cues.throw + 0.1, -1.3, back]]); // prettier-ignore

  const right = {
    x: RIGHT.x - 90 * Math.min(0, wind) * -1 + 26 * Math.max(0, wind),
    y: RIGHT.y + dip([land[0], land[2]]) - 60 * Math.max(0, wind) - 40 * Math.min(0, wind),
    hand: "open" as const,
    turn: 24,
  };
  // The free hand points at it: look what I've got.
  const show = track(t, [[cues.hold, 0], [cues.hold + 0.2, 1, back]]); // prettier-ignore
  const left = {
    x: LEFT.x + 150 * show,
    y: LEFT.y + dip([land[1]]) + 74 * show,
    hand: show > 0.3 && !thrown ? ("one" as const) : ("open" as const),
    turn: -24 + 92 * show,
  };
  const arms = track(t, [[cues.jump, 1], [cues.jump + 0.5, 0, soft]]); // prettier-ignore
  left.y -= 120 * arms;
  right.y -= 120 * arms;

  const poses: Pose = {
    ...puppet({
      left,
      right,
      lean: track(t, [[0.9, 0], [land[0], 5], [land[1], -5], [land[2], 6], [cues.line, 8, back]]) + (said ? 1.6 * Math.sin(t * 24) : 0),
      nod: -6 * Math.abs(Math.sin(t * 7.3)),
      look: air ? { x: (bomb.x - 270) * 0.05, y: -13 } : { x: said ? 4 : (bomb.x - 270) * 0.04, y: said ? 0 : -5 },
      eyes: blinks(t, 0.78) ? "blink" : t > cues.throw + 0.04 ? "shut" : air || (said && t < cues.line + 0.5) ? "wide" : "open",
      mouth: air ? "open" : "laugh",
      brows: air ? 12 : said ? 14 : 5,
    }), // prettier-ignore
    character: stand({
      ...at,
      squash: 0.05 * bump(t, cues.jump + 0.3, 0.24) - 0.05 * bump(t, cues.jump, 0.3),
    }),
    ...shutter(t, cues, view, { x: 0, y: 430 }, 26, 0.32),
  };

  // What covers her at the end is the explosion.
  if (t > cues.hold && t < cues.open) poses.cover = poses.shut = { show: false };

  const over = { x: bomb.x, y: bomb.y - 84 };
  const from = onStage(over, at);
  const fly = Math.min(1, Math.max(0, (t - cues.throw) / (cues.close - 0.14 - cues.throw)));
  poses.bomb = {
    x: from.x + (0 - from.x) * fly,
    y: from.y + ((view.top + 900) / 2 - from.y) * fly - 260 * 4 * fly * (1 - fly) * 0.5,
    turn: air ? 360 * ((t * 1.7) % 1) : 7 * Math.sin(t * 9) + 300 * fly,
    scale: (said ? 1.12 : 1) + 7 * into(fly),
    show: t >= cues.on && t < cues.close - 0.1,
  };
  const spark = Math.floor(t * 18) % 2;
  poses["spark-0"] = { show: spark === 0 };
  poses["spark-1"] = { show: spark === 1 };

  // The explosion behind her beats with the tune.
  const beat = 0.05 * Math.abs(Math.sin(t * 7.3));
  poses.dots = { x: -((t * 26) % 58), y: 0 };
  ["far", "mid", "near"].forEach((name, i) => {
    poses[`burst-${name}`] = {
      y: 420,
      turn: (i % 2 ? -1 : 1) * t * (7 + 3 * i),
      scale: (track(t, [[cues.on, 0.3], [cues.jump + 0.3 + 0.06 * i, 1, back]]) + beat * (i + 1) * 0.6) * (view.tall ? 0.8 : 1),
    }; // prettier-ignore
  });
  for (let i = 0; i < 4; i++) {
    const age = (t - cues.jump - 0.1 - i * 0.06) / 0.7;
    const a = [-2.5, -0.62, -2.05, -1.05][i];
    const far = 200 + 620 * out(Math.min(1, Math.max(0, age)));
    poses[`bolt-${i}`] = { x: far * Math.cos(a), y: 480 + far * Math.sin(a), turn: (a * 180) / Math.PI + 90, show: age > 0 && age < 1 }; // prettier-ignore
  }

  const [sx, sy] = shake(t, cues.close - 0.12, 40, 0.5);
  poses.boom = {
    x: sx,
    y: (view.top + 900) / 2 + sy,
    turn: 40 * (t - cues.close),
    scale: track(t, [[cues.close - 0.14, 0.05], [cues.close + 0.02, (Math.hypot(view.wide, 900 - view.top) / 640) * 1.1, linear]]),
    show: t >= cues.close - 0.14 && t < cues.open,
  }; // prettier-ignore
  poses.world = { ...poses.world, x: sx, y: sy };
  return poses;
}

export default { character: "maniaca", ...about, line: cues.line, gone: cues.close - 0.12, pose } satisfies Scene; // prettier-ignore
