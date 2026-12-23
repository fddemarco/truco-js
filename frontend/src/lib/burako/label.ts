import {
  at,
  BLUE,
  flat,
  frame,
  gag,
  GREEN,
  INK,
  PAPER,
  plate,
  rect,
  RED,
  stroke,
  word,
  YELLOW,
} from "$lib/hub/press";

/** Burako: a run on its rack, and the comodín that fills the gap. */
export default function burako(name: string): string {
  const tile = (x: number, y: number, turn: number, face: string) =>
    at(`translate(${x} ${y}) rotate(${turn})`, rect(-21, -30, 42, 60, 6, PAPER), face);
  const digit = (n: number, color: string) =>
    `<text x="0" y="8" font-size="38" font-weight="900" text-anchor="middle" fill="${color}">${n}</text>` +
    flat("M0 13L6 24H-6Z", color);
  const jester =
    flat("M-15 -4C-19 -20 -10 -20 -6 -12C-4 -26 4 -26 6 -12C10 -20 19 -20 15 -4Z", RED) +
    `<circle cx="0" cy="7" r="12" fill="${YELLOW}" stroke="${INK}" stroke-width="2.5"/>` +
    stroke("M-5 5V6M5 5V6", 3.5) +
    stroke("M-6 11Q0 17 6 11", 2.5);
  return [
    plate(GREEN),
    frame(PAPER, 8, 4),
    tile(66, 88, -4, digit(5, BLUE)),
    tile(112, 86, 2, digit(6, BLUE)),
    gag({ to: "translateY(-16px) rotate(-8deg)", origin: "50% 50%" }, tile(160, 78, 7, jester)),
    tile(208, 86, -2, digit(8, BLUE)),
    tile(253, 88, 4, digit(9, BLUE)),
    rect(30, 116, 240, 16, 5, YELLOW),
    word(name, 150, 180, 52, { fill: PAPER, under: INK }),
  ].join("");
}
