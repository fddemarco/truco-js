/** Escoba's words at the table: who a team is, and a line for each event. */
import { cardName, type Suit } from "$lib/cards";
import { t } from "$lib/i18n.svelte";
import { modName } from "$lib/party/catalog";
import { ESCOBA_PARTY } from "./party";
import type { Card, EscobaEvent, EscobaView } from "./types";

export const cardText = (c: Card) => cardName(c.number, c.suit as Suit);

export const cardsText = (cards: Card[]) => cards.map(cardText).join(" + ");

/** A team by its players: a seat's name, or both partners' in parejas. */
export function teamName(view: Pick<EscobaView, "seats">, team: number): string {
  const names = view.seats.filter((s) => s.team === team).map((s) => s.name);
  return names.length === 2 ? t("escoba.team", { a: names[0], b: names[1] }) : (names[0] ?? "");
}

/** A line for an event, or null for one the table shows otherwise. */
export function eventText(e: EscobaEvent, view: Pick<EscobaView, "seats">): string | null {
  const name = e.seat !== null && e.seat !== undefined ? (view.seats[e.seat]?.name ?? "") : "";
  const cards = cardsText(e.cards ?? []);
  switch (e.kind) {
    case "reparto":
      return e.cards ? t("escoba.ev.reparto", { name }) : t("escoba.ev.repartoMas");
    case "muestra":
      return t("escoba.ev.muestra", { name, cards });
    case "jugar":
      if (!e.card) return null;
      return e.cards?.length
        ? t("escoba.ev.jugarLleva", { name, cards, card: cardText(e.card) })
        : t("escoba.ev.jugarTira", { name, card: cardText(e.card) });
    case "escoba":
      return t("escoba.ev.escoba", { name });
    case "resto":
      return t("escoba.ev.resto", { name });
    case "fin_mano":
      return t("escoba.ev.finMano");
    case "modificador": {
      const power = modName(e.power ?? "", ESCOBA_PARTY);
      return e.team !== null && e.team !== undefined
        ? t("party.event.revealTeam", { name: power, team: teamName(view, e.team) })
        : t("party.event.reveal", { name: power });
    }
    case "resultado":
      return e.team !== null && e.team !== undefined
        ? t("escoba.ev.resultado", { name: teamName(view, e.team) })
        : null;
    default:
      return null;
  }
}
