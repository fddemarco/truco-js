import {
  BLUE,
  circle,
  dot,
  gag,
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

/** Generala: a die in uniform. */
export default function generala(name: string): string {
  return [
    plate(RED),
    rays(84, 100, 12, "#b92f1b"),
    path("M20 200C22 172 44 162 84 162C124 162 146 172 148 200Z", BLUE),
    path("M16 184C18 166 34 162 46 168L44 184Z", YELLOW),
    path("M152 184C150 166 134 162 122 168L124 184Z", YELLOW),
    stroke("M20 184V194M28 184V194M36 184V194M132 184V194M140 184V194M148 184V194", 3),
    rect(40, 70, 88, 90, 16, PAPER),
    dot(60, 98, 8),
    dot(108, 98, 8),
    dot(84, 116, 8, RED),
    dot(60, 138, 8),
    dot(108, 138, 8),
    stroke("M52 84L68 88M116 84L100 88", 5),
    gag(
      "translateY(-14px) rotate(-8deg)",
      path("M12 74C30 66 42 24 84 20C126 24 138 66 156 74C130 88 38 88 12 74Z", BLUE),
      stroke("M20 73C48 82 120 82 148 73", 5, YELLOW),
      circle(84, 48, 12, YELLOW),
      dot(84, 48, 5, RED),
    ),
    word(name, 226, 112, 39, { fill: YELLOW, under: INK, turn: -6 }),
    stroke("M172 136C196 127 236 122 276 121", 5, PAPER),
  ].join("");
}
