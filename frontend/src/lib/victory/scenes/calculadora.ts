/**
 * Calculadora: sums fly out of squared paper and into her glasses, white with so many. She pushes
 * them up with a finger, they clear, and there she is: she knew. The curve gets to the top: right again.
 */
import { back, bump, into, out, soft, track, type Pose } from "../rig";
import { blinks, onStage, puppet, shutter, stand } from "../puppet";
import type { Scene, View } from "../types";
import about from "./calculadora.json";

const { cues } = about;
const SUMS = 12;

function pose(t: number, view: View): Pose {
  const wide = view.wide / 2;
  const at = { x: 0, down: track(t, [[cues.on, 90], [cues.on + 0.4, 0, out]]) }; // prettier-ignore
  const full = t >= cues.sums + 0.42 && t < cues.ting;
  // The finger goes to the bridge of the glasses, pushes, and comes down.
  const push = track(t, [[cues.push - 0.32, 0], [cues.push, 1, soft], [cues.ting + 0.12, 1], [cues.ting + 0.42, 0, soft]]); // prettier-ignore
  const tap = Math.sin(t * 22) * (t > cues.sums && t < cues.done ? 1 : 0);
  const crossed = track(t, [[cues.ting + 0.2, 0], [cues.ting + 0.5, 1, soft]]); // prettier-ignore

  const poses: Pose = {
    ...puppet({
      // On her side of the glasses, not to cover the eyes.
      left: {
        x: 178 + (212 - 178) * push + 96 * crossed * (1 - push),
        y: 560 + (356 - 560) * push + 20 * crossed * (1 - push) + 5 * tap - 7 * bump(t, cues.push, 0.24),
        hand: crossed > 0.6 ? "ball" : "one",
        turn: push > 0.05 && crossed < 0.6 ? 22 * push : crossed > 0.6 ? undefined : 0,
      },
      right: { x: 352 - 80 * crossed, y: 610 - 24 * crossed - 4 * tap },
      lean: track(t, [[cues.sums, 0], [cues.done, -3], [cues.push, 6, soft], [cues.ting, 6], [cues.line, 0], [cues.line + 0.2, -5, back]]),
      nod: 2 * Math.sin(t * 3) - 5 * bump(t, cues.push, 0.24) + track(t, [[cues.push - 0.2, 0], [cues.push, 8], [cues.ting, 8], [cues.line, 0]]),
      look: { x: full ? 0 : track(t, [[cues.ting, 0], [cues.line, 4]]), y: 0 },
      eyes: blinks(t, cues.line - 0.12, cues.line + 0.9) ? "blink" : "open",
      mouth: t >= cues.ting ? "grin" : "rest",
      brow: track(t, [[cues.line - 0.05, 0], [cues.line + 0.15, 15, back]]),
    }), // prettier-ignore
    character: stand(at),
    ...shutter(t, cues, view, { x: 0, y: 420 }, 24, 0.34),
  };
  poses["lens-left"] = poses["lens-right"] = { show: full };

  // The sums, one after another, from all around to between her eyes.
  const eyes = onStage({ x: 268, y: 268 }, at);
  for (let i = 0; i < SUMS; i++) {
    const age = (t - cues.sums - i * 0.068) / 0.52;
    const a = i * 2.4 + 0.4;
    const from = { x: eyes.x + Math.cos(a) * Math.min(620, wide + 60), y: eyes.y + Math.sin(a) * 470 };
    const way = Math.min(1, Math.max(0, age));
    const near = 0.25 * way + 0.75 * into(way);
    poses[`sum-${i}`] = {
      x: from.x + (eyes.x + (i % 2 ? 86 : -86) - from.x) * near,
      y: from.y + (eyes.y - from.y) * near,
      turn: (i % 2 ? 1 : -1) * 14 * (1 - way),
      scale: Math.max(0.05, 1.15 * Math.min(1, way * 6) * (1 - 0.85 * into(way))),
      show: age > 0 && age < 1,
    };
  } // prettier-ignore

  const shine = bump(t, cues.ting, 0.4);
  const lens = onStage({ x: 384, y: 240 }, at);
  poses.flash = { ...lens, turn: 90 * (t - cues.ting), scale: Math.max(0.01, 1.7 * shine), show: shine > 0 }; // prettier-ignore

  // What the paper says: the bars grow, and a point climbs the curve to the top.
  poses.paper = { x: -((t * 40) % 300), y: (t * 22) % 300 };
  const climb = track(t, [[cues.sums, 0], [cues.done, 0.62, soft], [cues.total, 1, into]]); // prettier-ignore
  const px = -wide * 0.95 + climb * wide * (view.tall ? 1.75 : 1.86);
  const py = (v: number) => 760 - 640 / (1 + Math.exp(-(v - 60) / 190));
  poses.runner = { x: px, y: py(px), scale: 1 + 0.4 * bump(t, cues.total, 0.3) };
  for (let i = 0; i < 15; i++) {
    const tall = py(-1108 + i * 165);
    poses[`bar-${i}`] = { y: track(t, [[cues.on + i * 0.05, 960], [cues.on + 0.6 + i * 0.1, tall + 90, back]]) }; // prettier-ignore
  }
  const pop = track(t, [[cues.total, 0.01], [cues.total + 0.22, 1, back]]); // prettier-ignore
  poses.total = {
    x: view.tall ? 178 : Math.min(wide - 150, 330),
    y: view.tall ? 60 : 130,
    turn: 7 + 2 * Math.sin(t * 4),
    scale: pop * (view.tall ? 0.85 : 1.1),
    show: t >= cues.total,
  };
  return poses;
}

export default { character: "calculadora", ...about, line: cues.line, gone: cues.close - 0.34, pose } satisfies Scene; // prettier-ignore
