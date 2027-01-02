/**
 * How a lesson step is answered: its options and the expected answer, computed with the
 * rules in `./truco` wherever a rule decides it. The component only renders these.
 */
import type { Step, Text, Who } from "./levels";
import {
  card,
  cards,
  envidoPoints,
  handWinner,
  roundWinner,
  tally,
  type Card,
  type Team,
} from "./truco";

export type Option =
  | { id: string; kind: "card"; card: Card }
  | { id: string; kind: "label"; key: "you" | "rival" | "us" | "them" | "tie" }
  | { id: string; kind: "text"; text: Text };

/** A result seen from your side, drawn by ResultMarker: your team blue, the rivals red. */
export type Result = "win" | "lose" | "draw";
export type Side = Who | "us" | "them" | "tie";
export const resultFor = (side: Side): Result =>
  side === "tie" ? "draw" : side === "rival" || side === "them" ? "lose" : "win";

const teamOf = (who: Who): Team => (who === "rival" ? 1 : 0);

/** The options to pick from; empty for info steps and numeric answers. */
export function optionsFor(step: Step): Option[] {
  switch (step.kind) {
    case "round":
      return step.plays.length === 2
        ? [
            ...step.plays.map(([, code]): Option => ({ id: code, kind: "card", card: card(code) })),
            { id: "tie", kind: "label", key: "tie" },
          ]
        : [
            { id: "0", kind: "label", key: "us" },
            { id: "1", kind: "label", key: "them" },
            { id: "tie", kind: "label", key: "tie" },
          ];
    case "hand":
      return [
        { id: "0", kind: "label", key: "you" },
        { id: "1", kind: "label", key: "rival" },
      ];
    case "choice":
      return step.cardOptions
        ? step.cardOptions
            .split(/\s+/)
            .map((code, i): Option => ({ id: String(i), kind: "card", card: card(code) }))
        : (step.options ?? []).map((text, i): Option => ({ id: String(i), kind: "text", text }));
    default:
      return [];
  }
}

/** The right answer's option id, or the number for tally and envido steps; null for info. */
export function expected(step: Step): string | null {
  switch (step.kind) {
    case "info":
      return null;
    case "round": {
      const result = roundWinner(
        step.plays.map(([who, code]) => ({ team: teamOf(who), card: card(code) })),
      );
      if (result === "tie" || step.plays.length !== 2) return String(result);
      return step.plays.find(([who]) => teamOf(who) === result)![1];
    }
    case "hand": {
      const rounds = step.rounds.map((r) => (r === "tie" ? r : teamOf(r)));
      const winner = handWinner(rounds, step.takenBy === "you" ? 0 : 1);
      if (winner === null) throw new Error("the hand isn't decided yet");
      return String(winner);
    }
    case "tally":
      return String(tally(cards(step.hand)));
    case "envido":
      return String(envidoPoints(step.chain, step.accepted, step.scores));
    case "choice":
      return String(step.answer);
  }
}

/** Steps that ask something (and count for the score). */
export const isQuestion = (step: Step) => step.kind !== "info";

/** A free answer is right when it reads as the expected number. */
export function isRight(step: Step, answer: string): boolean {
  return answer.trim() === expected(step);
}
