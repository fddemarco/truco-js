import {
  circle,
  dot,
  flat,
  gag,
  GREEN,
  INK,
  PAPER,
  path,
  plate,
  RED,
  stroke,
  word,
  YELLOW,
} from "$lib/hub/press";

/** Solitario: an ombú by itself on the plain, and the moon for company. */
export default function solitario(name: string): string {
  return [
    plate("#17305f"),
    dot(34, 30, 2.2, PAPER),
    dot(126, 22, 2.2, PAPER),
    dot(168, 60, 1.8, PAPER),
    dot(186, 26, 2.2, PAPER),
    dot(20, 84, 1.8, PAPER),
    gag(
      "translate(-14px, -8px)",
      circle(236, 48, 28, YELLOW),
      flat("M246 24A28 28 0 0 1 246 74A34 34 0 0 0 246 24Z", RED),
    ),
    flat("M0 148C70 138 230 138 300 148V200H0Z", GREEN),
    stroke("M0 148C70 138 230 138 300 148", 3),
    path(
      "M70 152C82 136 80 122 74 104L88 98L94 112L102 92L114 98C108 122 110 138 126 152C112 148 106 156 98 151C90 156 82 148 70 152Z",
      RED,
    ),
    path(
      "M30 92C14 78 28 56 46 60C48 38 78 32 90 44C108 30 136 40 136 58C156 58 166 82 148 94C134 106 118 98 110 100C98 108 84 104 76 100C60 108 40 106 30 92Z",
      GREEN,
    ),
    stroke("M52 78C58 72 66 72 72 78M98 66C104 60 114 60 120 66M112 86C116 82 124 82 128 86", 3),
    word(name, 206, 130, 50, { fill: PAPER, under: INK }),
  ].join("");
}
