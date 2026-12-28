/**
 * What is said while Roca teaches: when, and by whom. The words are the messages
 * `truco.lesson.<mano>.<moment>.<n>`, with n from 0. The cards of each mano are in
 * `$lib/bots/rocaLesson`.
 *
 * Roca never says anything that shows he knows the player's cards: a hint about them comes from
 * whoever tells the story.
 */
import type { MessageKey } from "$lib/i18n.svelte";

/** Null for whoever tells the story. */
type Who = "roca" | null;

export interface Line {
  who: Who;
  key: MessageKey;
}

export type Moment =
  /** The cards are dealt. */
  | "start"
  /** He sings the truco. */
  | "truco"
  /** An envido was played, or the player didn't want his. */
  | "envido"
  | "refused"
  /** The mano is over: the player won it, with a truco or without; left it; wanted the truco and
   * lost; answered a truco with no envido before; or just lost. */
  | "sung"
  | "won"
  | "left"
  | "paid"
  | "hurried"
  | "lost";

const LINES: Record<number, Partial<Record<Moment, readonly Who[]>>> = {
  1: { start: ["roca", "roca"], lost: ["roca"] },
  2: { start: ["roca"], won: ["roca"], lost: ["roca"] },
  3: { start: ["roca", null], envido: ["roca"], refused: ["roca"] },
  4: { start: ["roca"], envido: ["roca"], refused: ["roca"] },
  5: { start: ["roca", null], sung: ["roca"], won: ["roca"] },
  6: { truco: ["roca", "roca"], paid: ["roca"], left: ["roca"] },
  7: { start: ["roca"], paid: ["roca"], left: ["roca"] },
  8: { truco: [null], envido: ["roca"], hurried: ["roca"] },
  9: { start: ["roca"], lost: ["roca"] },
};

/** What is said at a moment of a mano, from 1: the first of `moments` that has any words. */
export function linesAt(mano: number, ...moments: Moment[]): Line[] {
  const said = LINES[mano];
  const moment = moments.find((each) => said?.[each]);
  if (!said || !moment) return [];
  return said[moment]!.map((who, n) => ({
    who,
    key: `truco.lesson.${mano}.${moment}.${n}` as MessageKey,
  }));
}

/** The cards of the last mano, at match point. */
export const LAST: Line[] = [{ who: null, key: "truco.lesson.last" }];

export const ALL_LINES: Line[] = [
  ...Object.entries(LINES).flatMap(([mano, said]) =>
    Object.keys(said).flatMap((moment) => linesAt(Number(mano), moment as Moment)),
  ),
  ...LAST,
];
