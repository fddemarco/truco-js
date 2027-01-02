/** Canasta's words at the table: cards, teams, and a line for each event. */
import { englishCardName } from "$lib/cardText";
import { englishIndex, type EnglishSuit } from "$lib/englishCards";
import { t } from "$lib/i18n.svelte";
import { isJoker } from "./rules";
import type { CanastaEvent, CanastaMove, CanastaView, Card } from "./types";

/** "K de picas", "joker". Card names stay in Spanish in every language. */
export const cardText = (c: Card) =>
  isJoker(c) ? "joker" : englishCardName(c.number, c.suit as EnglishSuit);

/** A meld's name, by its number: "K", "10". */
export const numberText = (number: number) => englishIndex(number);

/** Several cards in a few letters: "K K joker". */
export const shortText = (cards: readonly Card[]) =>
  cards.map((c) => (isJoker(c) ? "joker" : englishIndex(c.number))).join(" ");

/** A team by its players: a seat's name, or both partners' in pairs. */
export function teamName(view: Pick<CanastaView, "seats">, team: number): string {
  const names = view.seats.filter((s) => s.team === team).map((s) => s.name);
  return names.length === 2 ? t("canasta.team", { a: names[0], b: names[1] }) : (names[0] ?? "");
}

/** A line for an event, or null for one the table shows otherwise. */
export function eventText(e: CanastaEvent, view: Pick<CanastaView, "seats">): string | null {
  const name = e.seat !== null && e.seat !== undefined ? (view.seats[e.seat]?.name ?? "") : "";
  const number = e.number ?? 0;
  switch (e.kind) {
    case "deal":
      return t("canasta.ev.deal", { name });
    case "red_three":
      return t("canasta.ev.redThree", { name });
    case "draw":
      return t("canasta.ev.draw", { name });
    case "take":
      return t("canasta.ev.take", { name, n: number });
    case "lay":
      return t("canasta.ev.lay", { name, cards: shortText(e.cards ?? []) });
    case "canasta":
      return t(e.clean ? "canasta.ev.clean" : "canasta.ev.mixed", {
        name,
        number: numberText(number),
      });
    case "discard":
      return e.card ? t("canasta.ev.discard", { name, card: cardText(e.card) }) : null;
    case "ask":
      return t("canasta.ev.ask", { name });
    case "answer":
      return t(e.yes ? "canasta.ev.si" : "canasta.ev.no", { name });
    case "cut":
      return t(e.hidden ? "canasta.ev.concealed" : "canasta.ev.cut", { name });
    case "no_deck":
      return t("canasta.ev.noDeck");
    case "result":
      return e.team !== null && e.team !== undefined
        ? t("canasta.won", { name: teamName(view, e.team) })
        : null;
    default:
      return null;
  }
}

/** The hint in words. */
export function hintText(m: CanastaMove): string {
  const cards = m.lays.map((lay) => shortText(lay.cards)).filter(Boolean);
  switch (m.kind) {
    case "draw":
      return t("canasta.hint.draw");
    case "take":
      return cards.length
        ? t("canasta.hint.takeWith", { cards: cards.join(" + ") })
        : t("canasta.hint.take");
    case "finish":
      return t("canasta.hint.finish");
    case "lay":
      return t("canasta.hint.lay", { cards: cards.join(" + ") });
    case "discard":
      return t("canasta.hint.discard", { card: m.card ? cardText(m.card) : "" });
    case "cut":
      return t("canasta.hint.cut");
    case "ask":
      return t("canasta.hint.ask");
    default:
      return t(m.yes ? "canasta.hint.si" : "canasta.hint.no");
  }
}
