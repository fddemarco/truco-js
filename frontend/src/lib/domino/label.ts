import { at, dot, flat, gag, INK, PAPER, plate, rect, RED, stroke, word } from "$lib/hub/press";

/** Dominó: one falls, they all fall. */
export default function domino(name: string): string {
  // prettier-ignore
  const PIPS: Record<number, [number, number][]> = {
    1: [[0, 0]],
    2: [[-8, -8], [8, 8]],
    3: [[-8, -8], [0, 0], [8, 8]],
    5: [[-8, -8], [8, -8], [0, 0], [-8, 8], [8, 8]],
    6: [[-8, -9], [8, -9], [-8, 0], [8, 0], [-8, 9], [8, 9]],
  };
  const tile = (x: number, turn: number, a: number, b: number) =>
    at(
      `translate(${x} 124) rotate(${turn})`,
      gag(
        { to: "rotate(9deg)", origin: "0 0", box: "view-box" },
        rect(-38, -76, 38, 76, 5, INK),
        stroke("M-31 -38H-7", 2.5, PAPER),
        ...PIPS[a].map(([px, py]) => dot(-19 + px, -57 + py, 3.8, PAPER)),
        ...PIPS[b].map(([px, py]) => dot(-19 + px, -19 + py, 3.8, PAPER)),
      ),
    );
  return [
    plate(PAPER),
    flat("M0 124H300V200H0Z", RED),
    stroke("M0 124H300", 3),
    tile(72, 0, 6, 6),
    tile(126, 7, 5, 3),
    tile(182, 20, 2, 5),
    tile(246, 42, 6, 1),
    word(name, 150, 184, 64, { fill: PAPER, under: INK }),
  ].join("");
}
