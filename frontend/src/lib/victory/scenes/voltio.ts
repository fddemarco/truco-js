/**
 * Voltio: an arcade's night. He is on the left, on the right, nowhere: the picture tears each
 * time. He makes electricity between his hands, lets it go in a burst of pixels, points at you
 * with both fingers, and somebody switches the screen off.
 */
import { back, bump, into, out, shake, soft, track, type Pose } from "../rig";
import { blinks, onStage, puppet, seen, stand } from "../puppet";
import type { Scene, View } from "../types";
import about from "./voltio.json";

const { cues } = about;

function pose(t: number, view: View): Pose {
  const wide = view.wide / 2;
  const far = view.tall ? 150 : Math.min(430, wide * 0.55);
  const place = cues.jumps.filter((j) => t >= j).length;
  const spots = [-far, far, -far * 0.4, 0];
  const x = spots[place];
  // The picture tears just when he jumps, and once more without a reason.
  const tears = [cues.on, ...cues.jumps, 3.2];
  const torn = tears.findLast((j) => t >= j - 0.05 && t < j + 0.09);
  const frame = Math.floor(t * 30);
  const noise = (i: number) => (Math.sin(frame * 12.9898 + i * 78.233) * 43758.5453) % 1;
  const jitter = torn ? 34 * noise(1) : 0;
  const at = { x: x + jitter };

  const charging = t >= cues.charge && t < cues.burst;
  const near = track(t, [[cues.jumps[2], 0], [cues.charge, 1, soft], [cues.burst, 1], [cues.burst + 0.12, 0, out]]); // prettier-ignore
  const guns = track(t, [[cues.line - 0.14, 0], [cues.line + 0.1, 1, back]]); // prettier-ignore
  const buzz = charging ? 3 * noise(2) : 0;
  const recoil = bump(t, cues.line + 0.1, 0.22) + bump(t, cues.line + 0.62, 0.2);
  // A different pose in each place, all of them held as in a fighting game.
  const poseAt = [
    { left: { x: 92, y: 420 }, right: { x: 352, y: 610 } },
    { left: { x: 190, y: 610 }, right: { x: 468, y: 400 } },
    { left: { x: 90, y: 560 }, right: { x: 454, y: 560 } },
    { left: { x: 120, y: 470 }, right: { x: 424, y: 470 } },
  ][place];
  const mix = (from: number, held: number, gun: number) =>
    (from + (held - from) * near) * (1 - guns) + gun * guns;
  const left = {
    x: mix(poseAt.left.x, 118, 104) + buzz,
    y: mix(poseAt.left.y, 548, 486) - 24 * recoil,
  };
  const right = { x: mix(poseAt.right.x, 426, 440) - buzz, y: mix(poseAt.right.y, 548, 486) - 24 * recoil }; // prettier-ignore

  const poses: Pose = {
    ...puppet({
      left: { ...left, hand: guns > 0.3 ? "one" : near > 0.3 || place % 2 === 0 ? "open" : "ball", turn: guns > 0.3 ? -28 - 16 * recoil : near > 0.3 ? 58 : undefined },
      right: { ...right, hand: guns > 0.3 ? "one" : near > 0.3 || place % 2 === 1 ? "open" : "ball", turn: guns > 0.3 ? 28 + 16 * recoil : near > 0.3 ? -58 : undefined },
      lean: [-7, 7, -3, 0][place] * (1 - near) + track(t, [[cues.line - 0.1, 0], [cues.line + 0.1, 6, back]]) + buzz * 0.4,
      nod: 2 * Math.sin(t * 5) - 6 * recoil,
      look: { x: [10, -10, 4, 0][place] * (1 - near), y: 10 * near },
      eyes: guns > 0.5 && t < cues.line + 0.5 ? "wink" : charging ? "narrow" : blinks(t, 0.62, 3.4) ? "blink" : "open",
      mouth: guns > 0.3 || place < 3 ? "grin" : t >= cues.burst ? "laugh" : "rest",
      brow: guns * 12,
      brows: charging ? -4 : 0,
    }), // prettier-ignore
    character: stand(at),
  };

  // What is left of him where he was, in two inks.
  const last = cues.jumps.findLast((j) => t >= j && t < j + 0.16);
  const was = last === undefined ? 0 : spots[place - 1];
  const ghost = (dx: number) => ({ ...stand({ x: was + dx }), show: last !== undefined });
  poses["ghost-cyan"] = ghost(-26);
  poses["ghost-pink"] = ghost(22);

  const h1 = onStage({ x: left.x + 40, y: left.y - 40 }, at);
  const h2 = onStage({ x: right.x - 40, y: right.y - 40 }, at);
  for (let i = 0; i < 2; i++) {
    poses[`arc-${i}`] = {
      ...h1,
      turn: (Math.atan2(h2.y - h1.y, h2.x - h1.x) * 180) / Math.PI,
      scale: [Math.max(0.05, Math.hypot(h2.x - h1.x, h2.y - h1.y) / 100), (1.3 + 1.2 * ((t - cues.charge) / 0.65)) * (frame % 4 < 2 ? 1 : -1)],
      show: charging && frame % 2 === i,
    }; // prettier-ignore
  }
  const burst = Math.max(0, t - cues.burst);
  for (let i = 0; i < 6; i++) {
    const a = -Math.PI * [0.93, 0.76, 0.62, 0.36, 0.22, 0.07][i];
    const go = out(Math.min(1, burst / 0.5));
    // Pixels move in steps.
    const step = (v: number) => Math.round(v / 14) * 14;
    poses[`icon-${i}`] = {
      x: step(Math.cos(a) * go * (view.tall ? wide * 0.8 : Math.min(680, wide * 0.85))),
      y: step(560 + Math.sin(a) * go * (view.tall ? 620 : 420) + 14 * Math.sin(t * 5 + i)),
      scale: Math.max(0.1, go),
      show: burst > 0,
    };
  }

  for (let i = 0; i < 7; i++)
    poses[`tear-${i}`] = { x: 0, y: view.top + ((noise(i + 3) + 1) / 2) * (900 - view.top), show: torn !== undefined && i < 5 }; // prettier-ignore
  for (let i = 0; i < 10; i++)
    poses[`block-${i}`] = { x: x + 330 * noise(i + 20), y: 540 + 340 * noise(i + 40), show: torn !== undefined && torn !== cues.on }; // prettier-ignore
  const [sx, sy] = shake(t, cues.burst, 18);
  poses.world = { ...seen(t, cues).world, x: sx + (torn ? 16 * noise(9) : 0), y: sy };

  poses.sun = { y: track(t, [[cues.on, 640], [cues.on + 0.7, 330, out]]) }; // prettier-ignore
  for (let i = 0; i < 9; i++) {
    const deep = (i + ((t * 2.4) % 1)) / 9;
    poses[`row-${i}`] = { y: 562 + 400 * deep ** 2.4, scale: [1, 0.4 + 2 * deep] };
  }

  // The screen goes off as the old ones: two halves, a line and a dot. And it is on again.
  const mid = (view.top + 900) / 2;
  const half = 900 - mid + 20;
  const gap = track(t, [
    [0, half], [cues.shut, 0, out], [cues.on, 0], [cues.on + 0.2, half, into],
    [cues.off, half], [cues.close, 0, into], [cues.open, 0], [cues.open + 0.36, half, into],
  ]); // prettier-ignore
  poses["half-top"] = { y: mid - gap, show: gap > 0 && gap < half };
  poses["half-low"] = { y: mid + gap, show: gap > 0 && gap < half };
  const dark = (t >= cues.shut && t < cues.on) || (t >= cues.close && t < cues.open);
  poses.shut = { show: dark };
  const line = t < 1 ? track(t, [[cues.shut, wide / 100], [cues.on, wide / 100]]) : track(t, [[cues.close, wide / 100], [cues.dot, 0.06, out]]); // prettier-ignore
  poses.line = { y: mid, scale: [line, 1.4], show: dark && (t < 1 || t < cues.dot + 0.03) };
  poses.dot = { y: mid, scale: Math.max(0.5, 70 * bump(t, cues.dot - 0.03, 0.2)), show: t >= cues.dot - 0.03 && t < cues.dot + 0.17 }; // prettier-ignore
  return poses;
}

export default { character: "voltio", ...about, line: cues.line, gone: cues.off + 0.05, pose } satisfies Scene; // prettier-ignore
