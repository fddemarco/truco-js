/**
 * What is said while Rock teaches: when, and by whom. The words are the messages
 * `truco.lesson.<hand>.<moment>.<n>`, with n from 0. The cards of each hand are in
 * `$lib/bots/rockLesson`.
 *
 * Rock never says anything that shows he knows the player's cards: a hint about them comes from
 * whoever tells the story.
 * The questions among them are the first class too (`../classes`), so each has to make sense by
 * itself.
 */
import type { MessageKey } from "$lib/i18n.svelte";
import type { Line, Quiz } from "../talk.svelte";

/** Null for whoever tells the story. */
type Who = "rock" | null;

export type Moment =
  /** The cards are dealt. */
  | "start"
  /** He sings the truco. */
  | "truco"
  /** An envido was played, or the player didn't want his. */
  | "envido"
  | "refused"
  /** The hand is over: the player won it, with a truco or without; left it; wanted the truco and
   * lost; answered a truco with no envido before; or just lost. */
  | "sung"
  | "won"
  | "left"
  | "paid"
  | "hurried"
  | "lost";

/** Something said, or asked. */
type Said = Who | (Quiz & { who: Who });
const asks = (options: Quiz["options"], right: number, who: Who = "rock"): Said => ({
  who,
  options,
  right,
});

const LINES: Record<number, Partial<Record<Moment, readonly Said[]>>> = {
  // Which card beats which (Annex A)
  1: { start: ["rock", asks(["12o", "3e", "5c"], 1)], lost: ["rock"] },
  // The tie (7.6)
  2: { start: ["rock", asks(3, 0)], won: ["rock"], lost: ["rock"] },
  // What an envido is played with, and never how it is counted (11.1)
  3: { start: [asks(["4b 3c 2o", "7c 11o 5c"], 1), null], envido: ["rock"], refused: ["rock"] },
  // At the same tally (11.6)
  4: { start: ["rock", asks(3, 1)], envido: ["rock"], refused: ["rock"] },
  // What a truco is worth (12.2), and a no quiero
  5: { start: [asks(3, 1), null], sung: ["rock"], won: ["rock"] },
  6: { truco: ["rock", asks(3, 0)], paid: ["rock"], left: ["rock"] },
  // Leaving (8.3)
  7: { start: [asks(["4c 5e 10b", "1b 3o 7c"], 0)], paid: ["rock"], left: ["rock"] },
  // The envido goes first (11.11)
  8: { truco: [asks(2, 1, null)], envido: ["rock"], hurried: ["rock"] },
  9: { start: ["rock"], lost: ["rock"] },
};

/** What is said at a moment of a hand, from 1: the first of `moments` that has any words. */
export function linesAt(handNo: number, ...moments: Moment[]): Line[] {
  const said = LINES[handNo];
  const moment = moments.find((each) => said?.[each]);
  if (!said || !moment) return [];
  return said[moment]!.map((each, n) => {
    const key = `truco.lesson.${handNo}.${moment}.${n}` as MessageKey;
    if (!each || typeof each === "string") return { who: each, key };
    const { who, options, right } = each;
    return { who, key, quiz: { options, right } };
  });
}

/** The cards of the last hand, at match point. */
export const LAST: Line[] = [{ who: null, key: "truco.lesson.last" }];

export const ALL_LINES: Line[] = [
  ...Object.entries(LINES).flatMap(([handNo, said]) =>
    Object.keys(said).flatMap((moment) => linesAt(Number(handNo), moment as Moment)),
  ),
  ...LAST,
];
