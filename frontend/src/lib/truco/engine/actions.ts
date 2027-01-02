/** What a player can do, as the API says it, and its number in the bots' sims. */
import type { ActionKind, GameAction } from "$lib/api/client";
import { cardId, DECK, type Card } from "./cards.ts";
import { SIGNALS, type Signal } from "./config.ts";

export type Action = Required<GameAction>;

/** A move that can't be made now. */
export class IllegalMove extends Error {}

const blank = { card: null, number: null, signal: null };
export const act = (kind: ActionKind): Action => ({ kind, ...blank });
export const play = (card: Card): Action => ({ ...act("play"), card });
export const declare = (number: number): Action => ({ ...act("declare"), number });
export const signalling = (signal: Signal): Action => ({ ...act("signal"), signal });

export const sameAction = (a: Action, b: Action): boolean =>
  a.kind === b.kind &&
  a.number === b.number &&
  a.signal === b.signal &&
  a.card?.number === b.card?.number &&
  a.card?.suit === b.card?.suit;

/*
 * The sims' codes (`lib/bots/sim/actions.ts`): 0-39 plays that card, then these from 40, and the
 * signals from 50.
 */
const CODES: readonly ActionKind[] = [
  "envido",
  "real_envido",
  "falta_envido",
  "truco",
  "retruco",
  "vale_cuatro",
  "quiero",
  "no_quiero",
  "fold",
  "team_fold",
];
export const SIGNAL_BASE = 50;
export const signalCode = (signal: Signal): number => SIGNAL_BASE + SIGNALS.indexOf(signal);

/** The code of a move, or null for one that the sims don't have. */
export function simCode(action: Action): number | null {
  if (action.kind === "play") return cardId(action.card as Card);
  if (action.kind === "signal") return signalCode(action.signal!);
  const at = CODES.indexOf(action.kind);
  return at < 0 ? null : 40 + at;
}

export const cardOf = (id: number): Card => DECK[id];
