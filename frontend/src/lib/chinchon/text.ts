/** Chinchón's words at the table: a card's name and a line for each event. */
import { cardName } from "$lib/cardText";
import { type Suit } from "$lib/cards";
import { t } from "$lib/i18n.svelte";
import { variantOf } from "./variants";
import { isJoker, type Card, type ChinchonEvent, type ChinchonView } from "./types";

export const cardText = (c: Card) =>
  isJoker(c) ? t("card.joker") : cardName(c.number, c.suit as Suit);

type Named = Pick<ChinchonView, "seats" | "game">;

const nameOf = (view: Named, seat: number | null | undefined) =>
  seat !== null && seat !== undefined ? (view.seats[seat]?.name ?? "") : "";

/** A line for an event, or null for one the table shows otherwise. */
export function eventText(e: ChinchonEvent, view: Named): string | null {
  const name = nameOf(view, e.seat);
  switch (e.kind) {
    case "deal":
      return t("chinchon.ev.deal", { name });
    case "draw":
      return e.source === "pile" && e.card
        ? t("chinchon.ev.drawPile", { name, card: cardText(e.card) })
        : t("chinchon.ev.drawStock", { name });
    case "discard":
      return e.card ? t("chinchon.ev.discard", { name, card: cardText(e.card) }) : null;
    case "rearrange":
      return t("chinchon.ev.rearrange");
    case "cut":
      return t("chinchon.ev.cut", { name });
    case "chinchon":
      return t(variantOf(view).won, { name });
    case "hand_end":
      return e.seat === null || e.seat === undefined
        ? t("chinchon.ev.noCut")
        : t("chinchon.ev.handEnd");
    case "eliminated":
      return t("chinchon.ev.eliminated", { name });
    case "rejoin":
      return t("chinchon.ev.rejoin", { name, n: e.number ?? 0 });
    case "result":
      return t("chinchon.ev.result", { name });
    default:
      return null;
  }
}
