/**
 * Fanfarrón: his theatre, his bulbs. He throws his hat so high that it leaves the picture, holds
 * a pose for whoever wants a photo (he is bald, and doesn't care) and the hat comes back to its
 * place. Roses. His next throw is at you.
 */
import { back, bump, into, linear, out, soft, track, type Pose } from "../rig";
import { blinks, puppet, rises, shutter, stand } from "../puppet";
import type { Scene, View } from "../types";
import about from "./fanfarron.json";

const { cues } = about;

function pose(t: number, view: View): Pose {
  const air = t >= cues.toss && t < cues.land;
  const said = t >= cues.line;
  const gone = t >= cues.throw;
  const grab = track(t, [[cues.grab - 0.2, 0], [cues.grab, 1, soft], [cues.toss, 1], [cues.toss + 0.12, 2, out], [cues.pose, 0, soft]]); // prettier-ignore
  const wide = track(t, [[cues.land + 0.12, 0], [cues.line + 0.12, 1, back], [cues.throw - 0.3, 1], [cues.throw - 0.14, 0, soft]]); // prettier-ignore
  const again = track(t, [[cues.throw - 0.3, 0], [cues.throw - 0.12, 1, soft], [cues.throw, 1], [cues.throw + 0.12, 0, out]]); // prettier-ignore
  const swell = 3 * Math.sin(t * 2.6);

  const right = { x: 372 + 90 * wide, y: 618 - 172 * wide + swell };
  if (grab > 0) Object.assign(right, { x: 372 + 70 * Math.min(1, grab), y: 618 - 380 * Math.min(1, grab) - 70 * Math.max(0, grab - 1) }); // prettier-ignore
  if (again > 0) Object.assign(right, { x: 420 + 22 * again, y: 446 - 208 * again });
  const left = { x: 172 - 92 * wide, y: 622 - 176 * wide + swell };

  const poses: Pose = {
    ...puppet({
      left: { ...left, hand: wide > 0.4 ? "open" : "ball", turn: wide > 0.4 ? -48 : undefined },
      right: { ...right, hand: wide > 0.4 || grab > 1.2 ? "open" : grab > 0.5 || again > 0.5 ? "pinch" : "ball", turn: wide > 0.4 && again < 0.1 ? 48 : undefined },
      lean: track(t, [[cues.grab, 0], [cues.toss, -4], [cues.pose, 6, back], [cues.land - 0.1, 6], [cues.land + 0.1, 0], [cues.line, 0], [cues.line + 0.2, -6, back], [cues.throw, -6], [cues.throw + 0.1, 5]]),
      nod: swell + 16 * bump(t, cues.land, 0.22),
      look: { x: track(t, [[cues.pose, 0], [cues.pose + 0.15, 7]]), y: track(t, [[cues.toss, 0], [cues.toss + 0.15, -12, out], [cues.pose, 0], [cues.land - 0.28, 0], [cues.land - 0.18, -12], [cues.land + 0.1, 0]]) },
      eyes: t >= cues.pose + 0.1 && t < cues.land - 0.3 ? "wink" : said && t < cues.line + 0.55 ? "shut" : blinks(t, 0.72, cues.land) ? "blink" : "open",
      mouth: t >= cues.toss && t < cues.land - 0.3 ? "grin" : t >= cues.land ? "laugh" : "grin",
      brows: said ? 9 : 0,
      brow: track(t, [[cues.on, 0], [cues.on + 0.4, 12, back], [cues.line, 12], [cues.line + 0.1, 0]]),
    }), // prettier-ignore
    character: stand({
      x: 0,
      down: rises(t, cues.on + 0.05, 0.45),
      squash: 0.035 * bump(t, cues.land, 0.2) + 0.012 * Math.sin(t * 2.6),
    }),
    ...shutter(t, cues, view, { x: 0, y: 440 }, 0, 0.32),
  };
  // Up and out of the picture, and back a second later.
  const way = (t - cues.toss) / (cues.land - cues.toss);
  poses.hat = {
    y: air ? -3400 * way * (1 - way) : -8 * grab * (grab <= 1 ? 1 : 0) - 10 * again + 6 * bump(t, cues.land, 0.2),
    turn: air ? 720 * way : 0,
    about: [270, 150],
    show: !gone,
  }; // prettier-ignore

  const thrown = Math.min(1, Math.max(0, (t - cues.throw) / (cues.close - cues.throw)));
  const mid = (view.top + 900) / 2;
  poses["big-hat"] = {
    x: 170 * (1 - thrown),
    y: 330 + (mid - 330) * thrown - 180 * Math.sin(Math.PI * thrown),
    turn: 500 * thrown,
    scale: track(t, [[cues.throw, 0.5], [cues.close, Math.hypot(view.wide, 900 - view.top) / 190, into]]),
    show: gone && t < cues.close,
  }; // prettier-ignore
  // The cover is the inside of the hat, that has got here.
  if (t > cues.on + 1 && t < cues.close) poses.cover = { show: false };

  poses.wedges = { y: 420, turn: t * 9 };
  poses.arch = { scale: view.tall ? 0.7 : 1, y: view.tall ? 270 : 0 };
  poses.crest = {
    y: view.tall ? 206 : -40,
    turn: 6 * Math.sin(t * 3),
    scale: view.tall ? 0.8 : 0.0001,
  };
  const lit = Math.floor(t * 7) % 2;
  for (const i of [0, 1]) {
    poses[`lit-${i}`] = { show: i === lit };
    poses[`dim-${i}`] = { show: i !== lit };
  }
  for (let i = 0; i < 10; i++) {
    const age = (t - cues.roses - i * 0.085) / 1.15;
    const side = i % 2 ? 1 : -1;
    const from = side * (view.wide / 2 + 60);
    // To his sides: never over his face.
    const to = side * (180 + ((i * 71) % 170));
    poses[`rose-${i}`] = {
      x: from + (to - from) * linear(Math.min(1, Math.max(0, age))),
      y: 700 + 230 * age - (620 + ((i * 53) % 160)) * 4 * age * (1 - age) * 0.72,
      turn: side * (70 - 330 * age),
      scale: 1.05,
      show: age > 0 && age < 1,
    };
  }
  return poses;
}

export default { character: "fanfarron", ...about, line: cues.line, gone: cues.close - 0.2, pose } satisfies Scene; // prettier-ignore
