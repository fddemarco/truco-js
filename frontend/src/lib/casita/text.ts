/** Casita robada's words at the table: a line for each event, and a hint's. */
import { cardName } from "$lib/cards";
import { t } from "$lib/i18n.svelte";
import { suitOf, type Card, type CasitaEvent, type CasitaMove, type CasitaView } from "./types";

type Table = Pick<CasitaView, "seats" | "me">;

export const cardText = (c: Card) => cardName(c.number, suitOf(c));

const nameOf = (view: Table, seat: number | null | undefined) =>
  seat === null || seat === undefined ? "" : (view.seats[seat]?.name ?? "");

/** A line for an event, or null for one the table shows otherwise. */
export function eventText(e: CasitaEvent, view: Table): string | null {
  const name = nameOf(view, e.seat);
  const card = e.card ? cardText(e.card) : "";
  const mine = view.me !== null && view.me !== undefined;
  switch (e.kind) {
    case "reparto":
      return e.cards ? t("casita.ev.reparto", { name }) : t("casita.ev.repartoMas");
    case "levantar":
      return t("casita.ev.levantar", { name, card, n: (e.cards?.length ?? 0) + 1 });
    case "robar": {
      const n = e.number ?? 0;
      return mine && e.target === view.me
        ? t("casita.ev.teRobaron", { name, n })
        : t("casita.ev.robar", { name, other: nameOf(view, e.target), n });
    }
    case "agregar":
      return t("casita.ev.agregar", { name, card });
    case "tirar":
      return t("casita.ev.tirar", { name, card });
    case "resto":
      return t("casita.ev.resto", { name, n: e.cards?.length ?? 0 });
    case "resultado":
      return t("casita.won", { name: nameOf(view, e.team) });
    default:
      return null;
  }
}

/** The one line for a step: what was played, rather than the deal that came after it. */
export function stepText(events: readonly CasitaEvent[], view: Table): string {
  const played = events.filter((e) => e.kind !== "reparto");
  const main = played.find((e) => e.kind === "robar");
  const texts = (main ? [main] : played.length ? played : events).map((e) => eventText(e, view));
  return texts.filter((x) => x !== null).at(-1) ?? "";
}

/** What a move does, in words: a hint's, and the name of the place to tap for it. */
export function moveText(m: CasitaMove, view: Table): string {
  const other = nameOf(view, m.target);
  return t(`casita.move.${m.kind}`, { card: cardText(m.card), other });
}
