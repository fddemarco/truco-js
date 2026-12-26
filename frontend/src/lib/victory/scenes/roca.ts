/**
 * Roca: sunset in the pampa. He takes a long sip of his mate, with no hurry at all, and he is so
 * still that a hornero sits on his boina. He says his word; the bird agrees.
 */
import { back, bump, linear, out, soft, track, type Pose } from "../rig";
import { puppet, shutter, stand } from "../puppet";
import type { Scene, View } from "../types";
import about from "./roca.json";

const { cues } = about;
/** Where his hand has the mate when it is at rest, and when he drinks from it. */
const LOW = { x: 356, y: 566 };
const SIP = { x: 319, y: 452 };

function pose(t: number, view: View): Pose {
  const up = track(t, [[cues.lift, 0], [cues.sip, 1, soft], [cues.lower, 1], [cues.lower + 0.5, 0, soft]]); // prettier-ignore
  const breath = Math.sin(t * 2.4);
  const landed = 9 * bump(t, cues.perch, 0.34);
  const nod = track(t, [[cues.line - 0.08, 0], [cues.line + 0.12, 9, out], [cues.line + 0.5, 0, soft]]); // prettier-ignore
  const sipping = t >= cues.sip && t < cues.lower;
  const noticed = t >= cues.perch + 0.12 && t < cues.line - 0.05;
  const right = {
    x: LOW.x + (SIP.x - LOW.x) * up,
    y: LOW.y + (SIP.y - LOW.y) * up + breath * 1.5,
  };
  const poses: Pose = {
    ...puppet({
      left: { x: 206, y: 634 + breath * 1.5 },
      right,
      lean: track(t, [[cues.lift, -1], [cues.sip, 2, soft], [cues.lower, 3], [cues.lower + 0.5, 0], [cues.perch, 0], [cues.perch + 0.2, -3, out], [cues.line, -3], [cues.line + 0.4, 3, soft]]),
      nod: breath * 2 + landed + nod - 5 * up,
      look: { x: track(t, [[cues.sip, 0], [cues.perch + 0.1, 0], [cues.perch + 0.24, 6], [cues.line, 0]]), y: track(t, [[cues.perch + 0.1, 0], [cues.perch + 0.24, -9, out], [cues.line - 0.05, -9], [cues.line + 0.1, 2]]) },
      eyes: sipping || t >= cues.chirp + 0.2 ? "blink" : noticed ? "wide" : "open",
      mouth: "rest",
      brows: track(t, [[cues.sip, 0], [cues.sip + 0.2, 6], [cues.lower, 6], [cues.perch, 0], [cues.perch + 0.16, 13, back], [cues.line, 0]]),
      brow: track(t, [[cues.line, 0], [cues.line + 0.2, 11, back]]),
    }), // prettier-ignore
    character: stand({ x: 0, down: track(t, [[cues.on, 60], [cues.on + 0.5, 0, out]]) }), // prettier-ignore
    ...shutter(t, cues, view, { x: 0, y: view.tall ? 300 : 340 }, 0, 0.42),
  };
  // The sip pulls the moustache, and the word lifts it once.
  poses.moustache = {
    y: sipping ? 1.6 * Math.sin(t * 34) - 4 : -7 * bump(t, cues.line, 0.5),
    turn: 3 * bump(t, cues.line, 0.4),
    about: [266, 290],
  };

  // The hornero, in the puppet's units: it lives on his head once it lands.
  const flight = (t - cues.perch + 0.85) / 0.85;
  const way = Math.min(1, Math.max(0, flight));
  const flying = flight > 0 && flight < 1;
  const chirp = bump(t, cues.chirp, 0.16) + bump(t, cues.chirp + 0.2, 0.16);
  poses.bird = {
    x: 262 + 620 * (1 - out(way)),
    y: 104 - 330 * (1 - way) ** 1.6 - 12 * Math.sin(way * 14) * (1 - way) - 10 * chirp,
    turn: -8 * chirp + 6 * bump(t, cues.line + 0.3, 0.3),
    show: flight > 0,
  };
  const flap = Math.floor(t * 16) % 2;
  poses["wing-shut"] = { show: !flying };
  poses["wing-up"] = { show: flying && flap === 0 };
  poses["wing-down"] = { show: flying && flap === 1 };

  for (let i = 0; i < 3; i++) {
    const age = (t - cues.lower - 0.5 - i * 0.42) / 1.1;
    poses[`steam-${i}`] = {
      x: (326 - 270) * 1.24 + 10 * Math.sin(t * 4 + i),
      y: 900 + (500 - 686) * 1.24 - 70 * age,
      scale: 0.5 + 0.6 * Math.max(0, age),
      show: age > 0 && age < 1,
    };
  }
  const wide = view.wide / 2;
  poses.sun = { y: track(t, [[0, 440], [5.4, 520, linear]]) }; // prettier-ignore
  poses.clouds = { x: -t * 12 };
  poses.mill = { x: view.tall ? -238 : -wide * 0.72, y: 640, scale: view.tall ? 0.8 : 1 };
  poses.blades = { turn: t * 46 };
  poses.tree = { x: view.tall ? 300 : Math.min(wide * 0.86, 520), y: 690, scale: 0.95 };
  poses.grass = { turn: 0.25 * Math.sin(t * 1.7) };
  return poses;
}

export default { character: "roca", ...about, line: cues.line, gone: cues.close - 0.42, pose } satisfies Scene; // prettier-ignore
