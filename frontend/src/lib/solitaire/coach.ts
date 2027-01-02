/**
 * What a lesson says about the position on the table: the task if some move does it now, and if
 * not, the next move of a way that leads there. Worked out by the engine from the cards there are.
 */
import { t } from "$lib/i18n.svelte";
import { apply, targetsOf, TOP_VALUE, valueOf, type Card, type Move, type State } from "./game";
import type { Task } from "./lessons";
import { solve } from "./solver";
import { cardText } from "./text";

/** Positions looked at for each move of a lesson: a fraction of a second at worst. */
const LIMIT = 3000;

/** Every legal move of a position. */
export function movesOf(state: State): Move[] {
  const sources = [
    { from: "waste" } as const,
    ...state.columns.flatMap(({ cards, down }, column) =>
      cards.slice(down).map((_, i) => ({ from: "column", column, index: down + i }) as const),
    ),
  ];
  const moves: Move[] = sources.flatMap((source) =>
    targetsOf(state, source).map((target) => ({ kind: "move", source, target }) as const),
  );
  return apply(state, { kind: "draw" }) ? [...moves, { kind: "draw" }] : moves;
}

export type Advice =
  /** This move does the task, and the game can still be won after it. */
  | { kind: "now"; move: Move }
  /** Nothing does it yet: this is the way on. */
  | { kind: "before"; move: Move }
  | { kind: "lost" };

/** What to do in a position for a task. */
export function advise(state: State, task: Task): Advice {
  const way = solve(state, LIMIT);
  if (way.kind === "won" && way.moves.length && task.by(state, way.moves[0]))
    return { kind: "now", move: way.moves[0] };
  for (const move of movesOf(state))
    if (task.by(state, move) && solve(apply(state, move)!, LIMIT).kind === "won")
      return { kind: "now", move };
  return way.kind === "won" && way.moves.length
    ? { kind: "before", move: way.moves[0] }
    : { kind: "lost" };
}

/** Why a card has nowhere to go, by the rules of the columns and the piles (S3.1, S3.4, S4.1). */
export function whyNot(card: Card): string {
  const value = valueOf(card);
  const text = { card: cardText(card), under: value, over: value + 2 };
  if (value === TOP_VALUE) return t("solitaire.lesson.whyKing", text);
  return t(value ? "solitaire.lesson.why" : "solitaire.lesson.whyAs", text);
}
