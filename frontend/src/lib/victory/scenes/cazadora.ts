/**
 * Cazadora: three saucers, three shots, and she hardly looks. She spins the ray gun, blows its
 * smoke away and says that it's done. The last ray is for the screen.
 */
import { back, bump, into, out, soft, track, type Point, type Pose } from "../rig";
import { blinks, onStage, puppet, rises, shutter, stand } from "../puppet";
import type { Scene, View } from "../types";
import about from "./cazadora.json";

const { cues } = about;
/** The hand for each shot, in the puppet's units: up to her right, across, and high. */
const AIMS = [
  { x: 520, y: 372 },
  { x: 122, y: 462 },
  { x: 470, y: 250 },
];
const REST = { x: 398, y: 560 };
const LIPS = { x: 366, y: 524 };
/** The barrel's end, from the grip. */
const BARREL = 132;

function pose(t: number, view: View): Pose {
  const at = { x: 0, down: rises(t, cues.on + 0.05, 0.4) };
  const wide = view.wide / 2;
  const saucers = [
    { x: Math.min(wide - 90, 400), y: view.tall ? 60 : 210 },
    { x: Math.max(-wide + 90, -420), y: view.tall ? -20 : 170 },
    { x: Math.min(wide - 150, 250), y: view.tall ? -210 : 40 },
  ];
  // Where the hand is, going from an aim to the next.
  const keys = (axis: "x" | "y") => [
    [cues.on, REST[axis]], [cues.shots[0] - 0.24, REST[axis]],
    ...cues.shots.flatMap((s, i) => [[s - 0.08, AIMS[i][axis], out], [s + 0.1, AIMS[i][axis]]] as const),
    [cues.spin + 0.1, 440 + (axis === "y" ? 90 : 0), soft], [cues.blow - 0.16, 440 + (axis === "y" ? 90 : 0)],
    [cues.blow, LIPS[axis], soft], [cues.line - 0.05, LIPS[axis]], [cues.line + 0.2, axis === "x" ? 452 : 470, back],
    [cues.last - 0.2, axis === "x" ? 452 : 470], [cues.last - 0.04, axis === "x" ? 392 : 520, soft],
  ] as const; // prettier-ignore
  const recoil = cues.shots.reduce((sum, s) => sum + bump(t, s, 0.18), 0);
  const hand: Point = { x: track(t, keys("x")), y: track(t, keys("y")) };
  const shot = cues.shots.findLastIndex((s) => t >= s - 0.16);
  const aiming = shot >= 0 && t < cues.spin;

  const grip = onStage(hand, at);
  const to = saucers[Math.max(0, shot)];
  const way = (Math.atan2(to.y - grip.y, to.x - grip.x) * 180) / Math.PI;
  const spin = t >= cues.spin && t < cues.blow - 0.06;
  // Up at rest; to the target; round and round; up before her lips.
  const turn = aiming
    ? way
    : spin
      ? -70 - 360 * 2 * soft((t - cues.spin) / (cues.blow - 0.06 - cues.spin))
      : t >= cues.last - 0.1
        ? track(t, [[cues.last - 0.1, -70], [cues.last - 0.02, -20]])
        : t >= cues.blow - 0.06 && t < cues.line
          ? -96
          : -70; // prettier-ignore
  const left = Math.abs(turn) > 90 && aiming;

  const poses: Pose = {
    ...puppet({
      left: { x: track(t, [[cues.line - 0.05, 186], [cues.line + 0.2, 160, back]]), y: 624 + 2 * Math.sin(t * 3) },
      right: { x: hand.x - 10 * recoil, y: hand.y - 14 * recoil },
      lean: track(t, [[0.8, 0], [cues.shots[0], -4], [cues.shots[1], 5, out], [cues.shots[2], -6, out], [cues.spin + 0.2, 0], [cues.blow, 6, soft], [cues.line, 6], [cues.line + 0.2, -5, back]]),
      nod: 2.4 * Math.sin(t * 2.8) + 4 * recoil,
      // Always the other way: she knows where they are.
      look: { x: track(t, [[0.85, 0], [cues.shots[0], -10, out], [cues.shots[1] - 0.05, -10], [cues.shots[1] + 0.05, 9], [cues.shots[2], 0], [cues.spin + 0.2, 6], [cues.blow, 11], [cues.line, 0]]), y: track(t, [[cues.blow - 0.1, 0], [cues.blow, 5], [cues.line, 0]]) },
      eyes: t >= cues.line + 0.05 ? "wink" : blinks(t, 0.86, cues.shots[1] - 0.04) || (t > cues.blow && t < cues.line - 0.06) ? "blink" : "open",
      mouth: t >= cues.line ? "grin" : t >= cues.blow - 0.02 && t < cues.line - 0.05 ? "open" : "rest",
      brow: track(t, [[cues.line, 0], [cues.line + 0.16, 11, back]]),
    }), // prettier-ignore
    character: stand(at),
    ...shutter(t, cues, view, { x: 0, y: 420 }, 0, 0.3),
  };
  poses["prop-right"] = { ...poses["prop-right"], y: poses["prop-right"].y! - 22 };
  poses.gun = { turn: turn - 12 * recoil * (left ? -1 : 1), scale: [1.15, left ? -1.15 : 1.15] };

  const rad = (turn * Math.PI) / 180;
  const size = 1.24 * 1.15;
  const mouth = {
    x: grip.x + Math.cos(rad) * BARREL * size + (left ? -1 : 1) * Math.sin(rad) * 30 * size,
    y: grip.y - 22 * 1.24 + Math.sin(rad) * BARREL * size - (left ? -1 : 1) * Math.cos(rad) * 30 * size,
  }; // prettier-ignore
  const firing = cues.shots.findIndex((s) => t >= s && t < s + 0.1);
  const far = Math.hypot(to.x - mouth.x, to.y - mouth.y);
  poses.ray = {
    ...mouth,
    turn: (Math.atan2(to.y - mouth.y, to.x - mouth.x) * 180) / Math.PI,
    scale: [far / 100, 1 - 0.5 * Math.max(0, (t - (cues.shots[firing] ?? 0)) / 0.1)],
    show: firing >= 0,
  };
  poses.muzzle = { ...mouth, turn: t * 400, scale: 1.1, show: firing >= 0 };

  saucers.forEach((s, i) => {
    const hit = cues.shots[i];
    const enter = track(t, [[cues.on + i * 0.08, 1], [cues.on + 0.45 + i * 0.08, 0, out]]); // prettier-ignore
    const fall = Math.max(0, t - hit - 0.05);
    const side = i === 1 ? -1 : 1;
    poses[`ufo-${i}`] = {
      x: s.x + side * 600 * enter + side * 180 * fall,
      y: s.y + 9 * Math.sin(t * 5 + i * 2) + 1500 * fall * fall,
      turn: 5 * Math.sin(t * 4 + i) + side * 420 * fall,
      scale: view.tall ? 0.9 : 1.1,
      show: t < hit + 0.95,
    };
    const age = (t - hit - 0.02) / 0.32;
    poses[`pop-${i}`] = { ...s, turn: 50 * age, scale: Math.max(0.05, 0.4 + 0.9 * out(Math.min(1, Math.max(0, age)))), show: age > 0 && age < 1 }; // prettier-ignore
  });
  for (let i = 0; i < 3; i++) {
    const age = (t - cues.blow - 0.08 - i * 0.09) / 0.6;
    poses[`smoke-${i}`] = {
      x: mouth.x + (90 + 40 * i) * out(Math.min(1, Math.max(0, age))),
      y: mouth.y - 20 - 90 * age,
      scale: 0.5 + 1.1 * Math.max(0, age),
      show: age > 0 && age < 1,
    };
  }
  // The last one, at whoever looks.
  const boom = (t - cues.last) / (cues.close - cues.last);
  poses.blast = {
    x: mouth.x * (1 - Math.min(1, boom)),
    y: mouth.y + ((view.top + 900) / 2 - mouth.y) * Math.min(1, Math.max(0, boom)),
    turn: 90 * boom,
    scale:
      0.1 + (Math.hypot(view.wide, 900 - view.top) / 500) * into(Math.min(1, Math.max(0, boom))),
    show: boom > 0 && t < cues.close,
  };
  if (t > 2 && t < cues.close) poses.cover = { show: false };

  poses["stars-far"] = { x: -t * 7 };
  poses["stars-near"] = { x: -t * 19 };
  poses.planet = { x: view.tall ? 40 : -250, y: view.tall ? 150 : 330, turn: -14 + t * 0.8, scale: (view.tall ? 0.72 : 1) * (1 + 0.012 * t) }; // prettier-ignore
  return poses;
}

export default { character: "cazadora", ...about, line: cues.line, gone: cues.last, pose } satisfies Scene; // prettier-ignore
