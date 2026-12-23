import {
  at,
  flat,
  frame,
  gag,
  INK,
  PAPER,
  path,
  plate,
  rect,
  RED,
  SKY,
  stroke,
  word,
  YELLOW,
} from "$lib/hub/press";

/** Canasta: the basket, full. */
export default function canasta(name: string): string {
  const weave = Array.from({ length: 4 }, (_, row) =>
    Array.from({ length: 8 - (row >> 1) }, (_, i) => {
      const x = 74 + (row >> 1) * 9 + i * 20 + (row % 2) * 8;
      const y = 105 + row * 12;
      return stroke(`M${x} ${y}H${x + 11}`, 5, row % 2 ? RED : INK);
    }).join(""),
  ).join("");
  const heart = "M0 12C-20 -2 -12 -16 0 -7C12 -16 20 -2 0 12Z";
  const spade = "M0 -14C20 0 12 13 2 7L5 15H-5L-2 7C-12 13 -20 0 0 -14Z";
  const at7 = (x: number, y: number, r: number, d: string, color: string) =>
    at(
      `translate(${x} ${y}) rotate(${r})`,
      rect(-22, -34, 44, 68, 4, PAPER),
      at("translate(0 -12)", flat(d, color)),
    );
  return [
    plate(SKY),
    frame(PAPER, 8, 4),
    gag(
      { to: "translateY(-9px)", origin: "50% 100%" },
      at7(100, 66, -22, spade, INK),
      at7(200, 66, 22, heart, RED),
      at7(133, 54, -7, heart, RED),
      at7(168, 54, 8, spade, INK),
    ),
    path("M58 92H242L226 146H74Z", YELLOW),
    weave,
    rect(50, 82, 200, 15, 7, RED),
    word(name, 150, 186, 48, { fill: PAPER, under: INK }),
  ].join("");
}
