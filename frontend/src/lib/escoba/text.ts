/** Escoba's words at the table: who a team is, and a line for each event. */
import { cardName } from "$lib/cardText";
import { type Suit } from "$lib/cards";
import { t } from "$lib/i18n.svelte";
import type { Card, EscobaEvent, EscobaView } from "./types";

export const cardText = (c: Card) => cardName(c.number, c.suit as Suit);

export const cardsText = (cards: Card[]) => cards.map(cardText).join(" + ");

/** A team by its players: a seat's name, or both partners' in pairs. */
export function teamName(view: Pick<EscobaView, "seats">, team: number): string {
  const names = view.seats.filter((s) => s.team === team).map((s) => s.name);
  return names.length === 2 ? t("escoba.team", { a: names[0], b: names[1] }) : (names[0] ?? "");
}

/** A line for an event, or null for one the table shows otherwise. */
export function eventText(e: EscobaEvent, view: Pick<EscobaView, "seats">): string | null {
  const name = e.seat !== null && e.seat !== undefined ? (view.seats[e.seat]?.name ?? "") : "";
  const cards = cardsText(e.cards ?? []);
  switch (e.kind) {
    case "deal":
      return e.cards ? t("escoba.ev.deal", { name }) : t("escoba.ev.dealMore");
    case "opening_cards":
      return t("escoba.ev.opening_cards", { name, cards });
    case "play":
      if (!e.card) return null;
      return e.cards?.length
        ? t("escoba.ev.playTakes", { name, cards, card: cardText(e.card) })
        : t("escoba.ev.playDiscards", { name, card: cardText(e.card) });
    case "escoba":
      return t("escoba.ev.escoba", { name });
    case "rest":
      return t("escoba.ev.rest", { name });
    case "hand_end":
      return t("escoba.ev.handEnd");
    case "result":
      return e.team !== null && e.team !== undefined
        ? t("escoba.ev.result", { name: teamName(view, e.team) })
        : null;
    default:
      return null;
  }
}
