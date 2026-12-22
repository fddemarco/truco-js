/** Chinchón's words at the table: a card's name and a line for each event. */
import { cardName, type Suit } from "$lib/cards";
import { t } from "$lib/i18n.svelte";
import { modName } from "$lib/party/catalog";
import { CHINCHON_PARTY } from "./party";
import { variantOf } from "./variants";
import { isComodin, type Card, type ChinchonEvent, type ChinchonView } from "./types";

export const cardText = (c: Card) =>
  isComodin(c) ? "comodín" : cardName(c.number, c.suit as Suit);

type Named = Pick<ChinchonView, "seats" | "game">;

const nameOf = (view: Named, seat: number | null | undefined) =>
  seat !== null && seat !== undefined ? (view.seats[seat]?.name ?? "") : "";

/** A line for an event, or null for one the table shows otherwise. */
export function eventText(e: ChinchonEvent, view: Named): string | null {
  const name = nameOf(view, e.seat);
  switch (e.kind) {
    case "reparto":
      return t("chinchon.ev.reparto", { name });
    case "robar":
      return e.source === "pozo" && e.card
        ? t("chinchon.ev.robarPozo", { name, card: cardText(e.card) })
        : t("chinchon.ev.robarMazo", { name });
    case "tirar":
      return e.card ? t("chinchon.ev.tirar", { name, card: cardText(e.card) }) : null;
    case "rearmar":
      return t("chinchon.ev.rearmar");
    case "cortar":
      return t("chinchon.ev.cortar", { name });
    case "chinchon":
      return t(variantOf(view).won, { name });
    case "fin_mano":
      return e.seat === null || e.seat === undefined
        ? t("chinchon.ev.sinCorte")
        : t("chinchon.ev.finMano");
    case "eliminado":
      return t("chinchon.ev.eliminado", { name });
    case "reenganche":
      return e.power
        ? t("chinchon.ev.segundaVida", { name, n: e.number ?? 0 })
        : t("chinchon.ev.reenganche", { name, n: e.number ?? 0 });
    case "modificador": {
      const power = modName(e.power ?? "", CHINCHON_PARTY);
      return name
        ? t("party.event.revealTeam", { name: power, team: name })
        : t("party.event.reveal", { name: power });
    }
    case "resultado":
      return t("chinchon.ev.resultado", { name });
    default:
      return null;
  }
}
