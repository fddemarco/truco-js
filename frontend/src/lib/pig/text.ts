/** Pig's words at the table: a card's name and a line for each event. */
import { WORDS } from "./rules";
import { cardName } from "$lib/cardText";
import { type Suit } from "$lib/cards";
import { inLocale, t, type Locale } from "$lib/i18n.svelte";
import type { Card, PigEvent, PigView } from "./types";

export const cardText = (c: Card) => cardName(c.number, c.suit as Suit);

/** A number's four cards: "los treses", "the threes". */
const PLURALS: Record<Locale, string[]> = {
  es: ["unos", "doses", "treses", "cuatros", "cincos", "seises", "sietes"],
  en: ["ones", "twos", "threes", "fours", "fives", "sixes", "sevens"],
};
export const numberName = (n: number) => inLocale(PLURALS)[n - 1] ?? String(n);

const nameOf = (view: Pick<PigView, "seats">, seat: number | null | undefined) =>
  seat !== null && seat !== undefined ? (view.seats[seat]?.name ?? "") : "";

/** A line for an event, or null for one the table shows otherwise. */
export function eventText(
  e: PigEvent,
  view: Pick<PigView, "seats" | "word" | "elimination">,
): string | null {
  const name = nameOf(view, e.seat);
  switch (e.kind) {
    case "deal":
      return t("pig.ev.deal", { name });
    case "pass":
      return t("pig.ev.pass");
    case "pig":
      return t("pig.ev.pig", { name, number: numberName(e.number ?? 0) });
    case "hand":
      return t("pig.ev.hand", { name, ms: e.number ?? 0 });
    case "false_call":
      return t("pig.ev.false_call", { name });
    case "letter":
      return t("pig.ev.letter", { name, letter: inLocale(WORDS)[(e.number ?? 1) - 1] ?? "" });
    case "eliminated":
      return t("pig.ev.eliminated", { name, word: inLocale(WORDS) });
    case "result":
      if (e.seat === null || e.seat === undefined) return null;
      return view.elimination ? t("pig.ev.winner", { name }) : t("pig.ev.result", { name });
    default:
      return null;
  }
}
