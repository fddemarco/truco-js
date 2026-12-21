/** Chancho va's words at the table: a card's name and a line for each event. */
import { cardName, type Suit } from "$lib/cards";
import { t } from "$lib/i18n.svelte";
import type { Card, ChanchoEvent, ChanchoView } from "./types";

export const cardText = (c: Card) => cardName(c.number, c.suit as Suit);

const PLURAL: Record<number, string> = {
  1: "unos",
  2: "doses",
  3: "treses",
  4: "cuatros",
  5: "cincos",
  6: "seises",
  7: "sietes",
};

/** A number's four cards, in Spanish in every language (a game term): "los treses". */
export const numberName = (n: number) => PLURAL[n] ?? String(n);

const nameOf = (view: Pick<ChanchoView, "seats">, seat: number | null | undefined) =>
  seat !== null && seat !== undefined ? (view.seats[seat]?.name ?? "") : "";

/** A line for an event, or null for one the table shows otherwise. */
export function eventText(
  e: ChanchoEvent,
  view: Pick<ChanchoView, "seats" | "word" | "eliminacion">,
): string | null {
  const name = nameOf(view, e.seat);
  switch (e.kind) {
    case "reparto":
      return t("chancho.ev.reparto", { name });
    case "pase":
      return t("chancho.ev.pase");
    case "chancho":
      return t("chancho.ev.chancho", { name, number: numberName(e.number ?? 0) });
    case "mano":
      return t("chancho.ev.mano", { name, ms: e.number ?? 0 });
    case "falsa":
      return t("chancho.ev.falsa", { name });
    case "letra":
      return t("chancho.ev.letra", { name, letter: view.word[(e.number ?? 1) - 1] ?? "" });
    case "eliminado":
      return t("chancho.ev.eliminado", { name, word: view.word });
    case "resultado":
      if (e.seat === null || e.seat === undefined) return null;
      return view.eliminacion
        ? t("chancho.ev.ganador", { name })
        : t("chancho.ev.resultado", { name });
    default:
      return null;
  }
}
