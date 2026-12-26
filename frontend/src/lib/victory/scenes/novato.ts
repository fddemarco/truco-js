/**
 * Novato: the curtain opens, and the spotlight looks for the winner until it stops on him. He
 * looks behind him, at both sides; it has to be him. Confetti. It is too much: he faints.
 */
import { back, bump, into, out, shake, soft, track, type Pose } from "../rig";
import { onStage, puppet, seen, stand } from "../puppet";
import type { Scene, View } from "../types";
import about from "./novato.json";

const { cues } = about;

function pose(t: number, view: View): Pose {
  const wide = view.wide / 2;
  const hop = 74 * bump(t, cues.bang, 0.3);
  const fall = track(t, [[cues.faint + 0.12, 0], [cues.thud, 1, into]]); // prettier-ignore
  const at = { x: 0, down: 760 * fall - hop };
  const found = t >= cues.found;
  const fainting = t >= cues.faint;
  const tremble = found && !fainting ? 1.6 * Math.sin(t * 46) : 0;

  // His hands: together and nervous, one finger at his chest, up with the bang, on his cheeks.
  const me = track(t, [[cues.me, 0], [cues.me + 0.14, 1, back], [cues.bang, 1], [cues.bang + 0.08, 0]]); // prettier-ignore
  const up = track(t, [[cues.bang, 0], [cues.bang + 0.1, 1, out], [cues.line - 0.08, 1], [cues.line + 0.1, 0, soft]]); // prettier-ignore
  const cheeks = track(t, [[cues.line - 0.08, 0], [cues.line + 0.1, 1, soft], [cues.faint, 1], [cues.faint + 0.25, 0]]); // prettier-ignore
  const rest = Math.max(0, 1 - up - cheeks);
  const hands = (side: -1 | 1) => ({
    x: 272 + side * (rest * 34 + up * 235 + cheeks * 118),
    y: rest * 606 + up * 330 + cheeks * 414 + tremble * 1.4 * side,
  });

  const poses: Pose = {
    ...puppet({
      left: { ...hands(-1), hand: up > 0.3 || cheeks > 0.3 ? "open" : "ball", turn: cheeks > 0.4 ? 8 : undefined },
      right: me > 0.1
        ? { x: 346 - 6 * me, y: 606 - 26 * me - 8 * bump(t, cues.me + 0.18, 0.14), hand: "one", turn: -62 }
        : { ...hands(1), hand: up > 0.3 || cheeks > 0.3 ? "open" : "ball", turn: cheeks > 0.4 ? -8 : undefined },
      lean: track(t, [[cues.left, 0], [cues.left + 0.1, -7, out], [cues.right, -7], [cues.right + 0.12, 7, out], [cues.me, 7], [cues.me + 0.12, 0]]) + tremble * 0.3,
      nod: tremble * 0.5,
      look: { x: track(t, [[cues.found, 0], [cues.left, 0], [cues.left + 0.1, -19, out], [cues.right, -19], [cues.right + 0.12, 19, out], [cues.me, 19], [cues.me + 0.12, 0]]), y: track(t, [[cues.me, 0], [cues.me + 0.1, 5], [cues.bang, 0], [cues.faint, 0], [cues.faint + 0.1, -7]]) },
      eyes: fainting ? "shut"  : found ? "wide" : "open",
      mouth: fainting ? "laugh" : t >= cues.bang ? "gape" : t >= cues.me ? "open" : "rest",
      brows: track(t, [[cues.found, 0], [cues.found + 0.1, 9, out], [cues.bang, 9], [cues.bang + 0.1, 17, back]]),
    }), // prettier-ignore
    character: stand({ ...at, turn: track(t, [[cues.faint, 0], [cues.thud, 34, into]]) }), // prettier-ignore
  };

  const drop = (t - cues.found - 0.1) % 0.8;
  poses.sweat = { x: 372, y: 205 + 90 * into(Math.max(0, drop) / 0.8), scale: Math.min(1, drop * 6), show: found && t < cues.bang }; // prettier-ignore

  // The light: across the empty side, too far, and back to him.
  const lamp = {
    x: track(t, [[cues.on, -wide * 0.9], [0.95, Math.min(430, wide * 0.8), soft], [cues.found, 0, back]]),
    y: track(t, [[cues.on, 520], [0.95, 640], [cues.found, 520, soft]]),
  }; // prettier-ignore
  poses.spot = { ...lamp, scale: track(t, [[cues.found, 0.62], [cues.found + 0.2, 1.16, back], [cues.bang, 1.16], [cues.bang + 0.2, 1.36, out]]) }; // prettier-ignore
  poses.pool = { x: lamp.x, y: 838 };

  for (let i = 0; i < 36; i++) {
    const age = t - cues.bang - (i % 5) * 0.03;
    const side = i % 2 ? 1 : -1;
    const from = { x: side * wide * 1.02, y: 560 };
    const vx = -side * (260 + ((i * 97) % 640)) * (view.tall ? 0.6 : 1);
    const vy = -(780 + ((i * 61) % 620));
    const slow = 1 - Math.exp(-age * 2.2);
    poses[`paper-${i}`] = {
      x: from.x + (vx * slow) / 1.3 + 16 * Math.sin(age * 7 + i),
      y: from.y + (vy * slow) / 1.7 + 250 * age * age * 0.8 + 60 * age,
      turn: i * 40 + age * (200 + ((i * 31) % 300)),
      scale: [1.5, 1.5 * Math.cos(age * 9 + i)],
      show: age > 0,
    };
  }
  const head = onStage({ x: 270, y: 120 }, at);
  for (let i = 0; i < 3; i++) {
    const a = t * 7 + (i * Math.PI * 2) / 3;
    poses[`dizzy-${i}`] = { x: head.x + 60 * fall + 150 * Math.cos(a), y: head.y - 60 + 34 * Math.sin(a), turn: t * 90, show: fainting && t < cues.thud }; // prettier-ignore
  }
  const [sx, sy] = shake(t, cues.thud, 16);
  poses.world = { ...seen(t, cues).world, x: sx, y: sy };

  // The curtain: it shuts on the table, opens on the stage, and the same at the end.
  const far = wide + 160;
  const open = track(t, [
    [0, far], [cues.shut, 0, out], [cues.on, 0], [cues.on + 0.45, far, soft],
    [cues.close - 0.34, far], [cues.close, 0, out], [cues.open, 0], [cues.open + 0.62, far, soft],
  ]); // prettier-ignore
  poses["curtain-left"] = { x: -open, show: open < far };
  poses["curtain-right"] = { x: open, show: open < far };
  poses.shut = { show: false };
  poses.character.show = t < cues.thud;
  return poses;
}

export default { character: "novato", ...about, line: cues.line, gone: cues.close - 0.3, pose } satisfies Scene; // prettier-ignore
