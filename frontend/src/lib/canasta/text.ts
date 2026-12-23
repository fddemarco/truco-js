/** Canasta's words at the table: cards, teams, and a line for each event. */
import { englishCardName, englishIndex, type EnglishSuit } from "$lib/englishCards";
import { t } from "$lib/i18n.svelte";
import { isJoker } from "./rules";
import type { CanastaEvent, CanastaMove, CanastaView, Card } from "./types";

/** "K de picas", "joker". Card names stay in Spanish in every language. */
export const cardText = (c: Card) =>
  isJoker(c) ? "joker" : englishCardName(c.number, c.suit as EnglishSuit);

/** A juego's name, by its number: "K", "10". */
export const numberText = (number: number) => englishIndex(number);

/** Several cards in a few letters: "K K joker". */
export const shortText = (cards: readonly Card[]) =>
  cards.map((c) => (isJoker(c) ? "joker" : englishIndex(c.number))).join(" ");

/** A team by its players: a seat's name, or both partners' in parejas. */
export function teamName(view: Pick<CanastaView, "seats">, team: number): string {
  const names = view.seats.filter((s) => s.team === team).map((s) => s.name);
  return names.length === 2 ? t("canasta.team", { a: names[0], b: names[1] }) : (names[0] ?? "");
}

/** A line for an event, or null for one the table shows otherwise. */
export function eventText(e: CanastaEvent, view: Pick<CanastaView, "seats">): string | null {
  const name = e.seat !== null && e.seat !== undefined ? (view.seats[e.seat]?.name ?? "") : "";
  const number = e.number ?? 0;
  switch (e.kind) {
    case "reparto":
      return t("canasta.ev.reparto", { name });
    case "tres_rojo":
      return t("canasta.ev.tresRojo", { name });
    case "robar":
      return t("canasta.ev.robar", { name });
    case "levantar":
      return t("canasta.ev.levantar", { name, n: number });
    case "bajar":
      return t("canasta.ev.bajar", { name, cards: shortText(e.cards ?? []) });
    case "canasta":
      return t(e.clean ? "canasta.ev.limpia" : "canasta.ev.sucia", {
        name,
        number: numberText(number),
      });
    case "tirar":
      return e.card ? t("canasta.ev.tirar", { name, card: cardText(e.card) }) : null;
    case "preguntar":
      return t("canasta.ev.preguntar", { name });
    case "responder":
      return t(e.yes ? "canasta.ev.si" : "canasta.ev.no", { name });
    case "cortar":
      return t(e.hidden ? "canasta.ev.oculta" : "canasta.ev.cortar", { name });
    case "sin_mazo":
      return t("canasta.ev.sinMazo");
    case "resultado":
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
    case "robar":
      return t("canasta.hint.robar");
    case "levantar":
      return cards.length
        ? t("canasta.hint.levantarCon", { cards: cards.join(" + ") })
        : t("canasta.hint.levantar");
    case "terminar":
      return t("canasta.hint.terminar");
    case "bajar":
      return t("canasta.hint.bajar", { cards: cards.join(" + ") });
    case "tirar":
      return t("canasta.hint.tirar", { card: m.card ? cardText(m.card) : "" });
    case "cortar":
      return t("canasta.hint.cortar");
    case "preguntar":
      return t("canasta.hint.preguntar");
    default:
      return t(m.yes ? "canasta.hint.si" : "canasta.hint.no");
  }
}
