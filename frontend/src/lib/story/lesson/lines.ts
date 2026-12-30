/**
 * What is said while Roca teaches: when, and by whom. The words are the messages
 * `truco.lesson.<mano>.<moment>.<n>`, with n from 0. The cards of each mano are in
 * `$lib/bots/rocaLesson`.
 *
 * Roca never says anything that shows he knows the player's cards: a hint about them comes from
 * whoever tells the story.
 * The questions among them are the first class too (`../classes`), so each has to make sense by
 * itself.
 */
import type { MessageKey } from "$lib/i18n.svelte";
import type { Line, Quiz } from "../talk.svelte";

/** Null for whoever tells the story. */
type Who = "roca" | null;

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

/** Something said, or asked. */
type Said = Who | (Quiz & { who: Who });
const asks = (options: Quiz["options"], right: number, who: Who = "roca"): Said => ({
  who,
  options,
  right,
});

const LINES: Record<number, Partial<Record<Moment, readonly Said[]>>> = {
  // Which card beats which (Anexo A)
  1: { start: ["roca", asks(["12o", "3e", "5c"], 1)], lost: ["roca"] },
  // The parda (7.6)
  2: { start: ["roca", asks(3, 0)], won: ["roca"], lost: ["roca"] },
  // What an envido is played with, and never how it is counted (11.1)
  3: { start: [asks(["4b 3c 2o", "7c 11o 5c"], 1), null], envido: ["roca"], refused: ["roca"] },
  // At the same tanto (11.6)
  4: { start: ["roca", asks(3, 1)], envido: ["roca"], refused: ["roca"] },
  // What a truco is worth (12.2), and a no quiero
  5: { start: [asks(3, 1), null], sung: ["roca"], won: ["roca"] },
  6: { truco: ["roca", asks(3, 0)], paid: ["roca"], left: ["roca"] },
  // Leaving (8.3)
  7: { start: [asks(["4c 5e 10b", "1b 3o 7c"], 0)], paid: ["roca"], left: ["roca"] },
  // The envido goes first (11.11)
  8: { truco: [asks(2, 1, null)], envido: ["roca"], hurried: ["roca"] },
  9: { start: ["roca"], lost: ["roca"] },
};

/** What is said at a moment of a mano, from 1: the first of `moments` that has any words. */
export function linesAt(mano: number, ...moments: Moment[]): Line[] {
  const said = LINES[mano];
  const moment = moments.find((each) => said?.[each]);
  if (!said || !moment) return [];
  return said[moment]!.map((each, n) => {
    const key = `truco.lesson.${mano}.${moment}.${n}` as MessageKey;
    if (!each || typeof each === "string") return { who: each, key };
    const { who, options, right } = each;
    return { who, key, quiz: { options, right } };
  });
}

/** The cards of the last mano, at match point. */
export const LAST: Line[] = [{ who: null, key: "truco.lesson.last" }];

export const ALL_LINES: Line[] = [
  ...Object.entries(LINES).flatMap(([mano, said]) =>
    Object.keys(said).flatMap((moment) => linesAt(Number(mano), moment as Moment)),
  ),
  ...LAST,
];
