/**
 * What five dice are worth, for the lessons (docs/reglamento-generala.md, G4 and G5). At the
 * table the server counts: `backend/app/generala/sheet.py`. `made.json`, every roll that makes a
 * game, keeps the two equal (`tests/generala/test_shared.py` and `rules.test.ts`).
 */
import type { Box } from "./types";

export const NUMBERS: readonly Box[] = ["uno", "dos", "tres", "cuatro", "cinco", "seis"];
export const GAMES: readonly Box[] = ["escalera", "full", "poker", "generala", "doble"];
export const BOXES: readonly Box[] = [...NUMBERS, ...GAMES];
export const SERVED = 5; // (G5.1)

const WORTH: Partial<Record<Box, number>> = {
  escalera: 20,
  full: 30,
  poker: 40,
  generala: 50,
  doble: 100,
};
const STRAIGHTS = ["12345", "23456", "13456"]; // (G4.2)

/** The number a box is for, or null for a game's. */
export const numberOf = (box: Box): number | null => NUMBERS.indexOf(box) + 1 || null;

function makes(box: Box, dice: readonly number[]): boolean {
  const counts = [1, 2, 3, 4, 5, 6].map((n) => dice.filter((d) => d === n).length);
  if (box === "escalera") return STRAIGHTS.includes([...dice].sort().join(""));
  if (box === "full") return counts.includes(3) && counts.includes(2);
  return Math.max(...counts) >= (box === "poker" ? 4 : 5);
}

/** What the dice score in a box; `generala`: whether its box already has points (G4.6). */
export function points(
  box: Box,
  dice: readonly number[],
  { served = false, generala = false } = {},
): number {
  const number = numberOf(box);
  if (number) return number * dice.filter((d) => d === number).length;
  if (!makes(box, dice) || (box === "doble" && !generala)) return 0;
  return WORTH[box]! + (served ? SERVED : 0);
}
