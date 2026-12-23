import {
  BLUE,
  circle,
  dot,
  gag,
  GREEN,
  INK,
  PAPER,
  path,
  plate,
  rays,
  rect,
  RED,
  stroke,
  word,
  YELLOW,
} from "$lib/hub/press";

/** A token with a face: its foot at (x, y). */
const token = (x: number, y: number, colour: string, ...face: string[]) =>
  [
    path(
      `M${x - 24} ${y}C${x - 22} ${y - 14} ${x - 9} ${y - 22} ${x - 8} ${y - 46}H${x + 8}C${x + 9} ${y - 22} ${x + 22} ${y - 14} ${x + 24} ${y}Z`,
      colour,
    ),
    circle(x, y - 60, 20, colour),
    ...face,
  ].join("");

/** Ludo: a token lands on another's head, and that one flies home. */
export default function ludo(name: string): string {
  return [
    plate(BLUE),
    rays(84, 120, 12, "#1f4a80"),
    rect(14, 164, 44, 30, 3, PAPER),
    rect(62, 164, 44, 30, 3, YELLOW),
    rect(110, 164, 44, 30, 3, PAPER),
    gag(
      "translate(-26px, -34px) rotate(-50deg)",
      token(
        46,
        160,
        GREEN,
        dot(39, 98, 3.4),
        dot(53, 98, 3.4),
        circle(46, 109, 5, INK),
        stroke("M33 89L42 92M59 89L50 92", 3),
      ),
    ),
    token(
      100,
      166,
      RED,
      dot(92, 104, 3.4),
      dot(107, 104, 3.4),
      stroke("M91 112C96 118 104 118 109 112", 3.4),
    ),
    stroke("M66 74L72 84M58 66L54 54M78 62L82 72", 4, YELLOW),
    word(name, 222, 116, 58, { fill: YELLOW, under: INK, turn: -6 }),
    stroke("M170 142C194 132 236 126 276 125", 5, PAPER),
  ].join("");
}
