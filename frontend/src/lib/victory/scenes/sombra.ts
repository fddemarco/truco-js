/**
 * Sombra: the blinds come down and there is nothing but two eyes. He strikes a match, looks
 * around, and says nothing for a long time. When he does, it is barely anything; the match goes
 * out with it.
 */
import { back, bump, linear, out, soft, track, type Pose } from "../rig";
import { blinks, onStage, puppet, stand } from "../puppet";
import type { Scene, View } from "../types";
import about from "./sombra.json";

const { cues } = about;
const SLATS = 14;

function pose(t: number, view: View): Pose {
  const at = { x: 0 };
  const lit = t >= cues.strike && t < cues.out;
  // The word shakes him a little, three times: it is a cough, or as good as one.
  const cough = bump(t, cues.line, 0.16) + 0.8 * bump(t, cues.line + 0.2, 0.15) + 0.5 * bump(t, cues.line + 0.4, 0.14); // prettier-ignore
  const breath = Math.sin(t * 1.9);
  const hand = {
    x: track(t, [[cues.strike, 214], [cues.strike + 0.3, 122, out]]) + 2 * breath,
    y: track(t, [[cues.strike, 600], [cues.strike + 0.3, 500, out]]) + 2 * breath + 7 * cough,
  }; // prettier-ignore
  const poses: Pose = {
    ...puppet({
      left: { ...hand, hand: "pinch", turn: -14 },
      right: { x: 352, y: 636 },
      lean: track(t, [[cues.left, 0], [cues.left + 0.25, -3, soft], [cues.right, -3], [cues.right + 0.3, 3, soft], [cues.right + 0.6, 0]]),
      nod: breath * 1.6 + 13 * cough,
      look: { x: track(t, [[cues.left, 0], [cues.left + 0.12, -13, soft], [cues.right, -13], [cues.right + 0.16, 13, soft], [2.7, 13], [2.86, 0, soft]]), y: 4 * cough },
      eyes: cough > 0.3 ? "narrow" : blinks(t, cues.strike + 0.24, 2.76, 3.8) ? "blink" : "open",
      mouth: cough > 0.12 ? "open" : "rest",
      brow: track(t, [[cues.line + 0.6, 0], [cues.line + 0.72, 9, back]]),
    }), // prettier-ignore
    character: stand(at),
  };
  // The hand has a smaller match than the light it gives.
  const turn = -4 + 3 * Math.sin(t * 2.4) + 16 * cough;
  poses["prop-left"].turn = turn;
  const flicker = Math.floor(t * 11) % 2;
  poses["flame-0"] = { show: lit && flicker === 0 };
  poses["flame-1"] = { show: lit && flicker === 1 };

  const flame = onStage({ x: hand.x - 34, y: hand.y - 150 }, at);
  const strong = track(t, [
    [cues.strike, 0.01], [cues.strike + 0.12, 1.3, out], [cues.strike + 0.32, 0.94, soft],
    [cues.line, 0.94], [cues.out - 0.1, 0.9], [cues.out, 0.01],
  ]); // prettier-ignore
  poses.light = {
    x: flame.x * 0.45,
    y: flame.y + 40,
    scale: Math.max(
      0.01,
      strong * (view.tall ? 0.95 : 1) +
        0.018 * Math.sin(t * 21) +
        0.02 * Math.sin(t * 13) -
        0.2 * cough,
    ),
    show: lit,
  };

  // In the dark: only the eyes, where his are.
  const dark = t >= cues.shut && t < cues.open;
  poses.shut = { show: dark && !lit };
  const eyes = onStage({ x: 270, y: 262 }, at);
  const awake =
    (t >= cues.stare && t < cues.strike) || (t >= cues.out + 0.16 && t < cues.open - 0.06);
  poses.stare = { x: eyes.x, y: eyes.y, scale: 1.24, show: awake };
  const asleep = blinks(t, cues.stare, cues.stare + 0.28, cues.out + 0.16, cues.out + 0.42);
  poses["stare-open"] = { show: !asleep };
  poses["stare-shut"] = { show: asleep };

  for (let i = 0; i < 5; i++) {
    const age = (t - cues.out - i * 0.11) / 0.7;
    poses[`puff-${i}`] = {
      x: flame.x + 34 * Math.sin(age * 5 + i),
      y: flame.y - 40 - 260 * age,
      scale: 0.4 + 0.9 * Math.max(0, age),
      show: age > 0 && age < 1,
    };
  }

  poses.window = { x: view.tall ? 0 : -view.wide * 0.34, y: view.tall ? -150 : 40 };
  poses.rain = { x: -((t * 150) % 46) * 0.2, y: (t * 700) % 46 };

  // The blinds: each slat turns shut, and at the end open.
  const high = (900 - view.top) / SLATS;
  for (let i = 0; i < SLATS; i++) {
    const late = i * 0.012;
    const part = track(t, [[late, 0], [cues.shut - 0.17 + late, 1.03, linear], [cues.open + late, 1.03], [cues.open + 0.34 + late, 0, soft]]); // prettier-ignore
    poses[`slat-${i}`] = { y: view.top + i * high, scale: [1, Math.max(0.01, high * part)] };
  }
  poses.slats = { show: t < cues.shut + 0.04 || t >= cues.open };
  poses.world = { show: dark };
  poses.character.show = lit;
  return poses;
}

export default { character: "sombra", ...about, line: cues.line, gone: cues.out, pose } satisfies Scene; // prettier-ignore
