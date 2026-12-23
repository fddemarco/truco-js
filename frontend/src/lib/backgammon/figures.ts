/** The boards the lessons and the examples show. What a roll allows comes from `rules.ts`. */
import type { Figure as Drawn } from "$lib/learn/course";
import Figure from "./Figure.svelte";
import { after, reach, START, toPlay, type Checkers, type Move, type Position } from "./rules";
import type { BoardTable } from "./show";

export const OPENING: Position = { mine: START, theirs: START };

export const played = (at: Position, ...moves: readonly Move[]): Position =>
  moves.reduce(after, at);

interface Shown {
  dice?: readonly number[];
  /** A checker picked: where these dice can take it is lit. */
  picked?: number;
  cube?: BoardTable["cube"];
}

/** A board seen by the player with the light checkers, whose turn it is. */
export function draw({ mine, theirs }: Position, shown: Shown = {}): Drawn {
  const { dice = [], picked, cube = null } = shown;
  const left = dice.length === 2 ? toPlay(dice) : dice;
  const choice =
    picked === undefined
      ? null
      : {
          side: 0 as const,
          starts: [picked],
          picked,
          ends: [...reach({ mine, theirs }, left, picked).keys()],
        };
  const sides: readonly [Checkers, Checkers] = [mine, theirs];
  const table: BoardTable = { sides, nearDark: false, choice, dice: [], cube };
  return { component: Figure, props: { table, dice } };
}
