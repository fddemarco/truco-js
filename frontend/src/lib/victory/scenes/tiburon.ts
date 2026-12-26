/**
 * Tiburón, "Fauces": the sea covers the table and he comes up from it, dry and calm. A fin goes
 * around while he throws his cards at you, straightens his tie and says how he found it.
 * He winks, and a shark's jaws close on the whole screen. They open on the results.
 */
import { back, bump, into, linear, out, shake, sharp, soft, track, type Pose } from "../rig";
import { blinks, puppet, type Hand } from "../puppet";
import type { Scene, View } from "../types";
import about from "./tiburon.json";

const { cues } = about;
/** Where his hands hold the cards. */
const HOLD = { left: { x: 218, y: 603 }, right: { x: 311, y: 603 } };
const FLICK = 0.24;
/** Where each card leaves the hand and where it goes, from the middle of the window. */
const THROWS = [
  { to: [-0.62, 0.1], spin: 640 },
  { to: [0.6, 0.42], spin: -560 },
  { to: [-0.08, -0.35], spin: 760 },
];
const SIZE = 1.24;

function character(t: number): Pose {
  const [first] = cues.flicks;
  const last = cues.flicks[2] + FLICK;
  // The hand draws a card from the fan, over his shoulder, and lets it go to the front.
  let left = { ...HOLD.left } as { x: number; y: number };
  let hand: Hand = "ball";
  let turn: number | undefined;
  const thrown = cues.flicks.filter((f) => t >= f + FLICK * 0.45).length;
  if (t >= first - 0.12 && t < last) {
    const beat = cues.flicks.findLast((f) => t >= f - 0.12) ?? first;
    left = {
      x: track(t, [[beat - 0.12, 218], [beat, 226, out], [beat + FLICK * 0.45, -8, sharp], [beat + 0.12, 218]]),
      y: track(t, [[beat - 0.12, 603], [beat, 540, out], [beat + FLICK * 0.45, 452, sharp], [beat + 0.12, 603]]),
    }; // prettier-ignore
    if (t >= beat + 0.02) hand = "open";
  } else if (t >= last) {
    left = {
      x: track(t, [[last, 218], [cues.tie + 0.12, 254, out], [cues.line - 0.06, 254], [cues.line + 0.3, 42, back]]),
      y: track(t, [[last, 603], [cues.tie + 0.12, 524, out], [cues.line - 0.06, 524], [cues.line + 0.3, 432, back]]),
    }; // prettier-ignore
    if (t < cues.line) {
      left.x += 7 * Math.sin((t - cues.tie) * 26) * bump(t, cues.tie + 0.08, 0.36);
      if (t > cues.tie) [hand, turn] = ["pinch", 18];
    } else {
      hand = "one";
      turn = track(t, [[cues.line, 20], [cues.line + 0.3, -8, back]]);
      const tick = bump(t, cues.ting, 0.25);
      left.y -= 16 * tick;
      left.x += 2.5 * Math.sin(t * 5);
      turn += 9 * tick;
    } // prettier-ignore
  }
  const wink = t >= cues.ting - 0.06;
  const cards = 3 - thrown;
  const done = cues.flicks[2] + 0.2;
  const lean = track(t, [
    [cues.surface, 7], [cues.surface + 0.5, -2, out], [first, -2], [last, 1], [cues.tie + 0.15, -5, soft],
    [cues.line, -5], [cues.line + 0.35, 4, back], [cues.ting - 0.1, 3], [cues.ting + 0.15, 8, back],
  ]) + 1.6 * thrownKick(t); // prettier-ignore
  const look = {
    x: track(t, [[cues.fin, 0], [cues.fin + 0.12, -9], [first - 0.05, -4], [last, 2], [cues.tie + 0.1, 10], [cues.line, 6], [cues.line + 0.3, -6, soft], [cues.ting, -4]]),
    y: track(t, [[cues.surface, 8], [cues.surface + 0.4, 0], [cues.tie, 0], [cues.tie + 0.15, 6], [cues.line, 0]]),
  }; // prettier-ignore
  const grin = t >= cues.line;
  const pose = puppet({
    left: { ...left, hand, turn },
    // With no cards left, the other hand goes to his waist.
    right: {
      x: track(t, [[done, HOLD.right.x], [done + 0.35, 352, soft]]),
      y: track(t, [[done, HOLD.right.y], [done + 0.35, 628, soft]]) + 2 * Math.sin(t * 3),
    }, // prettier-ignore
    lean,
    nod: track(t, [[cues.surface, 10], [cues.surface + 0.45, 0, back]]) + 2.4 * Math.sin(t * 3.1), // prettier-ignore
    look,
    eyes: wink ? "wink" : blinks(t, 0.86, 2.2) ? "blink" : "open",
    mouth: grin ? "grin" : "rest",
    brow: track(t, [[cues.line - 0.1, 0], [cues.line + 0.15, 17, back], [cues.ting, 15], [cues.ting + 0.12, 22]]), // prettier-ignore
  });
  // What only he has: the cards, the strand, the tie, the toothpick and eyes that move alone.
  const held = pose["prop-right"];
  pose.fan = { x: held.x, y: held.y! - 10 };
  for (let i = 1; i <= 3; i++) pose[`card-${i}`] = { show: i > 3 - cards };
  pose.strand = { turn: -lean * 0.6 - look.x * 0.15, about: [312, 122] };
  // The fin goes by behind him: only his eyes say that he knows.
  const gaze = track(t, [[cues.fin, 0], [cues.fin + 0.1, -9, out], [cues.fin + 0.85, 9, linear], [cues.tie, 9], [cues.line, 0]]); // prettier-ignore
  pose["iris-left"] = pose["iris-right"] = { x: gaze };
  pose.tie = { turn: 5 * Math.sin((t - cues.tie) * 26) * bump(t, cues.tie + 0.08, 0.36), about: [272, 440] }; // prettier-ignore
  pose.toothpick = {
    // It hangs from the corner of the mouth, which a grin pulls up.
    ...(grin ? { x: 32, y: -8 } : {}),
    turn: track(t, [[1.06, 0], [1.16, -16, out], [1.3, 0], [cues.line, 0], [cues.line + 0.12, -14, back], [cues.ting, 0], [cues.ting + 0.1, -12, back]]),
    about: [312, 330],
  }; // prettier-ignore
  return pose;
}

const thrownKick = (t: number) => cues.flicks.reduce((sum, f) => sum + bump(t, f, FLICK), 0);

function pose(t: number, view: View): Pose {
  const scale = SIZE * (view.tall ? 0.98 : 1);
  const mid = (view.top + 900) / 2;
  const bitten = t >= cues.bite;
  const [jx, jy] = shake(t, cues.bite, 26);
  const poses: Pose = character(t);

  // The table goes under the water, and the water goes down with him in it.
  const cover = view.top - 150;
  poses.curtain = {
    x: -((t * 300) % 180),
    y: track(t, [[cues.rise, 1020], [cues.reveal, cover, out], [cues.surface + 0.3, 1000, soft]]),
    show: t < cues.surface + 0.3,
  }; // prettier-ignore
  const scene = t >= cues.reveal && !bitten;
  poses.clouds = { x: -t * 9 };
  poses.sun = {
    y: track(t, [
      [cues.reveal, 560],
      [cues.title + 0.2, view.tall ? 330 : 372, out],
    ]),
  };

  const swell = Math.sin(t * 2.2) * 7;
  poses["sea-far"] = { x: (t * 34) % 180, y: swell * 0.5 };
  poses["sea-mid"] = { x: -((t * 56) % 180), y: -swell * 0.8 };
  poses["sea-near"] = { x: (t * 90) % 180, y: swell };

  const slow = 1 + 0.035 * out(Math.min(1, t / 5)); // the camera comes closer, slowly
  const up = track(t, [
    [cues.surface, 700],
    [cues.surface + 0.42, -26, out],
    [cues.surface + 0.66, 0, soft],
  ]);
  poses.character = {
    x: -268 * scale * slow,
    y: 900 - 686 * scale * slow + up + swell * 0.5,
    scale: scale * slow,
  }; // prettier-ignore
  poses.world = { x: jx, y: jy, show: scene };

  // It goes by behind him, and comes back in front, nearer.
  const reachOut = view.wide / 2 + 320;
  const behind = (t - cues.fin) / 1.15;
  poses["fin-far"] = {
    x: -reachOut * 0.8 + behind * (reachOut * 1.6),
    y: 648 + 5 * Math.sin(t * 7) + 90 * (1 - bump(behind, -0.02, 1.04) ** 0.3),
    show: behind > 0 && behind < 1,
  };
  const near = (t - cues.line - 0.1) / 1.3;
  poses["fin-near"] = {
    x: reachOut - near * 2 * reachOut,
    y: 846 + 6 * Math.sin(t * 6),
    scale: [-1, 1],
    show: near > 0 && near < 1,
  };

  for (let i = 0; i < 16; i++) {
    const age = t - cues.surface - 0.16 - (i % 4) * 0.03;
    const side = i % 2 ? 1 : -1;
    const way = side * (230 + ((i * 53) % 300)); // to the sides: never over his face
    const jump = 900 + ((i * 97) % 420);
    const [vx, vy] = [way * 1.1, -jump + 2300 * age];
    poses[`drop-${i}`] = {
      x: side * 150 + vx * age,
      y: 830 - jump * age + 1150 * age * age,
      turn: (Math.atan2(vy, vx) * 180) / Math.PI + 90,
      show: age > 0 && age < 0.95,
    };
  }

  cues.flicks.forEach((f, i) => {
    const age = (t - f - FLICK * 0.4) / 0.58;
    const { to, spin } = THROWS[i];
    const from = { x: -270 * scale, y: 900 - 250 * scale };
    const way = Math.min(1, Math.max(0, age));
    const flip = Math.cos(Math.PI * Math.min(1, way * 1.9)); // it turns to show what it was
    const near = into(way);
    poses[`fly-${i}`] = {
      x: from.x + (to[0] * view.wide - from.x) * (0.35 * way + 0.65 * near),
      y:
        from.y +
        (mid + to[1] * 900 - from.y) * (0.35 * way + 0.65 * near) -
        (i === 1 ? -130 : 120) * bump(way, 0, 1),
      turn: spin * (1 - (1 - way) ** 2) * 0.55,
      scale: 0.55 + 4.6 * near,
      show: age > 0 && age < 1,
    };
    poses[`fly-${i}-back`] = { scale: [Math.max(0.05, Math.abs(flip)), 1], show: flip > 0 };
    poses[`fly-${i}-face`] = { scale: [Math.max(0.05, Math.abs(flip)), 1], show: flip <= 0 };
  });

  const shine = bump(t, cues.ting, 0.34);
  poses.glint = {
    x: (322 - 268) * scale,
    y: 900 - (686 - 352) * scale,
    turn: 60 * (t - cues.ting),
    scale: Math.max(0.01, 1.5 * shine),
    show: shine > 0,
  };

  // The jaws: they come fast, stay shut an instant, and open on what is behind.
  const open = (900 - view.top) / 2 + 420;
  const gap = track(t, [
    [cues.bite - 0.3, open], [cues.bite, 0, into], [cues.open, 0], [cues.open + 0.5, open, into],
  ]); // prettier-ignore
  const jaws = t >= cues.bite - 0.3;
  poses["jaw-top"] = { x: jx, y: mid - gap + jy, show: jaws };
  poses["jaw-low"] = { x: -jx, y: mid + gap + jy, show: jaws };
  poses.shut = { show: bitten && t < cues.open };
  return poses;
}

export default {
  character: "tiburon",
  ...about,
  line: cues.line,
  gone: cues.bite,

  pose,
} satisfies Scene;
