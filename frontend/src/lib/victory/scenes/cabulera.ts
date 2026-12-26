/**
 * Cabulera: before a wheel of fortune, she flips a coin and follows it with all her faith. She
 * catches it, peeks, and shows it: a clover. (It has one on both sides.) It rains clovers, and a
 * black cat goes by; even that brings her luck.
 */
import { back, bump, linear, out, soft, track, type Pose } from "../rig";
import { blinks, onStage, puppet, rises, shutter, stand } from "../puppet";
import type { Scene, View } from "../types";
import about from "./cabulera.json";

const { cues } = about;

function pose(t: number, view: View): Pose {
  const air = t >= cues.flip && t < cues.catch;
  const said = t >= cues.line;
  const way = Math.min(1, Math.max(0, (t - cues.flip) / (cues.catch - cues.flip)));
  const hop = said ? 22 * Math.abs(Math.sin((t - cues.line) * 6.6)) * Math.max(0, 1 - (t - cues.line) / 1.3) : 0; // prettier-ignore
  const at = { x: 0, down: rises(t, cues.on + 0.05, 0.42) - hop };

  // The hand with the coin: waist, flick, catch, and up beside her face.
  const show = track(t, [[cues.line - 0.12, 0], [cues.line + 0.12, 1, back]]); // prettier-ignore
  const right = {
    x: 470 - 8 * show,
    y:
      548 -
      34 * bump(t, cues.flip - 0.06, 0.24) +
      26 * bump(t, cues.catch - 0.03, 0.2) -
      116 * show,
  };
  // The other: fingers up while it flies, over the coin when it falls, and to her cheek.
  const pray = track(t, [[cues.flip, 0], [cues.flip + 0.2, 1, soft], [cues.catch - 0.12, 1], [cues.catch, 0, out]]); // prettier-ignore
  const over = track(t, [[cues.catch - 0.12, 0], [cues.catch, 1, out], [cues.peek + 0.08, 1], [cues.line, 0, soft]]); // prettier-ignore
  const cheer = track(t, [[cues.line - 0.1, 0], [cues.line + 0.15, 1, back]]); // prettier-ignore
  const left = {
    x: 190 - 74 * pray + 218 * over - 98 * cheer,
    y: 612 - 132 * pray - 82 * over - 210 * cheer,
  };

  const poses: Pose = {
    ...puppet({
      left: { ...left, hand: pray > 0.4 ? "one" : cheer > 0.3 ? "open" : over > 0.4 ? "open" : "ball", turn: pray > 0.4 ? -12 : over > 0.4 ? 78 : cheer > 0.3 ? -22 : undefined },
      right: { ...right, hand: show > 0.3 ? "pinch" : "open", turn: show > 0.3 ? 8 : 52 },
      lean: track(t, [[cues.flip, 0], [cues.flip + 0.3, 4], [cues.catch, 4], [cues.peek, 9, soft], [cues.line, 6], [cues.line + 0.2, -6, back]]) + (said ? 2 * Math.sin(t * 6.6) : 0),
      nod: 2 * Math.sin(t * 3) + 8 * bump(t, cues.catch, 0.2),
      look: {
        x: track(t, [[cues.flip, 6], [cues.catch, 6], [cues.peek, 12], [cues.line, 0]]),
        y: track(t, [[cues.flip, 4], [cues.flip + 0.22, -15, out], [cues.catch - 0.25, -15], [cues.catch, 9], [cues.peek + 0.1, 11], [cues.line, 0]]),
      },
      eyes: said && t < cues.line + 0.75 ? "shut" : t >= cues.catch && t < cues.peek ? "wink" : air || t < cues.line ? "wide" : blinks(t, 3.7) ? "blink" : "open",
      mouth: said ? "laugh" : t >= cues.peek ? "gape" : air ? "open" : "rest",
      brows: track(t, [[cues.flip, 0], [cues.flip + 0.15, 9, out], [cues.catch, 9], [cues.peek, 0], [cues.peek + 0.1, 11, back]]),
    }), // prettier-ignore
    character: stand(at),
    ...shutter(t, cues, view, { x: 0, y: 420 }, 0, 0.34, 34),
  };

  // The coin: it spins on its way up and down; its edge shows under it.
  const held = onStage({ x: right.x + 4, y: right.y - (show > 0 ? 40 + 62 * show : 48) }, at);
  const spin = Math.cos(way * Math.PI * 14);
  const flat = air ? Math.max(0.08, Math.abs(spin)) : 0.4 + 0.6 * Math.min(1, show);
  const hidden = t >= cues.catch && t < cues.line - 0.12;
  poses.coin = {
    // Away from her face, and back to the hand.
    x: held.x + (air ? 150 * way * (1 - way) : 0),
    y: held.y - (view.tall ? 1900 : 1500) * way * (1 - way) * (air ? 1 : 0),
    scale: [1 + 0.35 * show, flat * (1 + 0.35 * show)],
    turn: 5 * Math.sin(t * 5) * show,
    show: !hidden,
  };
  const glow = bump(t, cues.line + 0.16, 0.36) + bump(t, cues.line + 0.85, 0.36);
  poses.shine = { x: held.x + 40, y: held.y - 44, turn: t * 80, scale: Math.max(0.01, 1.2 * glow), show: glow > 0 }; // prettier-ignore

  for (let i = 0; i < 18; i++) {
    const age = t - cues.line - ((i * 7) % 18) * 0.07;
    const lane = (((i * 0.618 + ((i * 5) % 7) * 0.13) % 1) - 0.5) * view.wide * 1.04;
    poses[`clover-${i}`] = {
      x: lane + 26 * Math.sin(age * 3 + i),
      y: view.top - 70 + (420 + ((i * 41) % 200)) * age * (1 + (900 - view.top) / 1800),
      turn: 90 * Math.sin(age * 2.2 + i),
      show: age > 0,
    };
  }

  const step = (t - cues.cat) / 1.75;
  poses.cat = {
    x: view.wide / 2 + 240 - step * (view.wide + 480),
    y: 906 - 4 * Math.abs(Math.sin(t * 13)),
    scale: 1.1,
    show: step > 0 && step < 1,
  };
  const foot = Math.floor(t * 8) % 2;
  poses["legs-a"] = { show: foot === 0 };
  poses["legs-b"] = { show: foot === 1 };
  poses.tail = { turn: 7 * Math.sin(t * 7), about: [108, -80] };
  poses["cat-eyes"] = { scale: [1, blinks(t, 3.5) ? 0.12 : 1], about: [-91, -105] };

  poses.stars = { y: 5 * Math.sin(t) };
  poses.moon = { x: view.tall ? -226 : -view.wide * 0.4, y: view.tall ? -60 : 150, turn: 12 };
  const size = view.tall ? 0.74 : 0.92;
  poses.wheel = { y: 330, scale: size, turn: track(t, [[cues.on, -420], [cues.catch, 0, out], [5, 24, linear]]) }; // prettier-ignore
  poses.pointer = { y: 330 - 520 * size, turn: air || t < cues.flip ? -9 * Math.abs(Math.sin(t * 16)) : 0, about: [0, -40] }; // prettier-ignore
  return poses;
}

export default { character: "cabulera", ...about, line: cues.line, gone: cues.close - 0.34, pose } satisfies Scene; // prettier-ignore
