/** The ships seen from above, for the flat table and the lessons: one cell is 10 wide. */
import { LENGTH } from "./board";
import type { ShipKind } from "./types";

/** A hull lying along x, its bow to the right, inside `LENGTH` cells. */
export function hullPath(kind: ShipKind): string {
  const end = LENGTH[kind] * 10;
  if (kind === "submarino")
    return `M4 3.4Q1.2 5 4 6.6H${end - 5}Q${end - 1} 6.4 ${end - 1} 5Q${end - 1} 3.6 ${end - 5} 3.4Z`;
  const bow = kind === "portaaviones" ? 5 : Math.min(9, end / 2);
  return `M2.5 1.8H${end - bow}Q${end - 2} 2.6 ${end - 0.8} 5Q${end - 2} 7.4 ${end - bow} 8.2H2.5Q1 5 2.5 1.8Z`;
}

/** What stands on its deck: [x, half length, half width] boxes and turrets with their guns. */
export const DECKS: Record<ShipKind, { boxes: number[][]; guns: number[][]; line?: boolean }> = {
  portaaviones: { boxes: [[29, 4.5, 1, 7]], guns: [], line: true },
  acorazado: {
    boxes: [[19, 4, 1.8]],
    guns: [
      [9, -1],
      [28, 1],
    ],
  },
  crucero: { boxes: [[14, 3, 1.6]], guns: [[21, 1]] },
  submarino: { boxes: [[15, 3, 1]], guns: [] },
  destructor: { boxes: [[8.5, 2.6, 1.5]], guns: [[14, 1]] },
  lancha: { boxes: [[4.4, 1.6, 1.4]], guns: [] },
};
