/**
 * The partido to 15 where Roca teaches (chapter 1 of the story): the cards of every mano, how he
 * plays each one, and what the player can sing by then. His words are in `$lib/story/lesson`.
 *
 * It can't be won, whatever the player does: he always gets to match point, and never with a card
 * or a point that the engine didn't give him. `rocaLesson.test.ts` plays every choice there is, so
 * run it after changing a card, a button or a rule here. Why the cards are fixed:
 * docs/adr/2026-12-28-a-lessons-cards-come-with-the-table.md.
 */
import type { ActionKind, Schemas } from "../api/client.ts";
import { cardId, type SuitName } from "./sim/cards.ts";

export const LESSON_TARGET = 15;
/** The `client_bot` that plays Roca here. It isn't in the roster: nobody chooses it. */
export const LESSON_BOT = "roca-lesson";

export interface LessonMano {
  /** Three cards each, as in `1e 7o 12c`. */
  you: string;
  roca: string;
  /** What the player can sing, besides answering and playing a card. */
  sings: readonly ActionKind[];
  /** The card he opens with; without it, the lowest that still wins the mano. */
  leads?: string;
  /** He sings the envido, if there is still this much room before match point. */
  envido?: number;
  /** The most points he plays an envido for; none: he never wants it. */
  wantsEnvido?: number;
  /** He sings the truco once this many rondas are over. */
  truco?: number;
  /** He wants the truco and the retruco. */
  wantsTruco?: boolean;
}

const ALL = ["envido", "real_envido", "truco", "retruco", "me_voy_al_mazo"] as const;
/** After the lessons he only plays: he holds the better mano in all of them. */
const alone = (you: string, roca: string, more: Partial<LessonMano> = {}): LessonMano => ({
  you,
  roca,
  sings: ALL,
  envido: 5,
  wantsEnvido: 5,
  wantsTruco: true,
  ...more,
});

/** The first ones teach one thing each. In the first the player is mano, and then it alternates. */
export const LESSONS = 8;
export const MANOS: readonly LessonMano[] = [
  // Which card beats which (Anexo A)
  { you: "12c 3o 7b", roca: "1e 2e 6b", sings: [] },
  // Two out of three, and the parda (7.6)
  { you: "3b 2o 4c", roca: "3c 12e 6b", sings: [], leads: "3c" },
  // The envido (11.1): the player has 28 and he has 27
  {
    you: "6o 2o 10b",
    roca: "7e 10e 3c",
    sings: ["envido"],
    envido: 2,
    wantsEnvido: 2,
  },
  // At the same tanto, the mano wins (11.6)
  { you: "7o 10o 4e", roca: "2b 12b 5b", sings: ["envido"], envido: 2, wantsEnvido: 2 },
  // The truco (12.2)
  { you: "1b 7e 6c", roca: "7o 2e 11c", sings: ["truco"], wantsTruco: true },
  // Quiero, no quiero, retruco (12.1)
  {
    you: "7o 3e 10c",
    roca: "1b 7e 4o",
    sings: ["truco", "retruco"],
    leads: "4o",
    truco: 1,
    wantsTruco: true,
  },
  // Losing cheaply (8.3)
  {
    you: "4b 5o 10e",
    roca: "3o 2c 11b",
    sings: ["truco", "retruco", "me_voy_al_mazo"],
    truco: 1,
    wantsTruco: true,
  },
  // The envido goes first (11.11): the player has 30 and he has 29
  {
    you: "7c 3c 11o",
    roca: "1b 3e 6e",
    sings: ALL,
    truco: 0,
    wantsEnvido: 3,
    wantsTruco: true,
  },
  alone("12b 5e 2c", "7o 6o 3b"),
  alone("1c 6e 3b", "7e 5e 3o", { truco: 1 }),
  alone("2e 12o 6b", "3o 5o 7e"),
  alone("3c 10o 5c", "1b 7b 2o", { truco: 1 }),
  alone("2b 11c 4o", "6e 7e 3b"),
  alone("3e 12c 5b", "3c 4c 1b"),
  alone("12e 6c 3o", "2e 5e 7o"),
  alone("10c 5e 2o", "3b 1o 7e", { envido: undefined, wantsEnvido: undefined }),
];

/** What is dealt at match point. The comic goes on from here: it is never played. */
export const MATCH_POINT = { you: "5o 4e 4c", roca: "1e 7o 3b" };

const SUITS: Record<string, SuitName> = { e: "espada", b: "basto", o: "oro", c: "copa" };
export const cardsOf = (hand: string): number[] =>
  hand.split(" ").map((card) => cardId(Number(card.slice(0, -1)), SUITS[card.slice(-1)]));

/** The cards for the create request: the player in seat 0, and Roca deals first. */
export function lessonDeals(): Schemas["FixedDeals"] {
  type Mano = Schemas["FixedDeals"]["manos"][number];
  const mano = ({ you, roca }: { you: string; roca: string }) =>
    [cardsOf(you), cardsOf(roca)] as unknown as Mano;
  return { dealer: 1, manos: MANOS.map(mano), match_point: mano(MATCH_POINT) };
}

/**
 * Whether the partido stops here for the comic to go on: he needs one point, or he needs two and
 * the player has just sung the truco that gives him both. `roca` is his score, with what he has
 * won so far in the mano.
 */
export const isMatchPoint = (roca: number, sangTruco: boolean): boolean =>
  roca >= LESSON_TARGET - 1 || (roca === LESSON_TARGET - 2 && sangTruco);
