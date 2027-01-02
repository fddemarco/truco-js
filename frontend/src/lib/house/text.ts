/** Steal the house's words at the table: a line for each event, and a hint's. */
import { cardName } from "$lib/cardText";
import { t } from "$lib/i18n.svelte";
import { suitOf, type Card, type HouseEvent, type HouseMove, type HouseView } from "./types";

type Table = Pick<HouseView, "seats" | "me">;

export const cardText = (c: Card) => cardName(c.number, suitOf(c));

const nameOf = (view: Table, seat: number | null | undefined) =>
  seat === null || seat === undefined ? "" : (view.seats[seat]?.name ?? "");

/** A line for an event, or null for one the table shows otherwise. */
export function eventText(e: HouseEvent, view: Table): string | null {
  const name = nameOf(view, e.seat);
  const card = e.card ? cardText(e.card) : "";
  const mine = view.me !== null && view.me !== undefined;
  switch (e.kind) {
    case "deal":
      return e.cards ? t("house.ev.deal", { name }) : t("house.ev.dealMore");
    case "take":
      return t("house.ev.take", { name, card, n: (e.cards?.length ?? 0) + 1 });
    case "steal": {
      const n = e.number ?? 0;
      return mine && e.target === view.me
        ? t("house.ev.stolenFrom", { name, n })
        : t("house.ev.steal", { name, other: nameOf(view, e.target), n });
    }
    case "add":
      return t("house.ev.add", { name, card });
    case "discard":
      return t("house.ev.discard", { name, card });
    case "rest":
      return t("house.ev.rest", { name, n: e.cards?.length ?? 0 });
    case "result":
      return t("house.won", { name: nameOf(view, e.team) });
    default:
      return null;
  }
}

/** The one line for a step: what was played, rather than the deal that came after it. */
export function stepText(events: readonly HouseEvent[], view: Table): string {
  const played = events.filter((e) => e.kind !== "deal");
  const main = played.find((e) => e.kind === "steal");
  const texts = (main ? [main] : played.length ? played : events).map((e) => eventText(e, view));
  return texts.filter((x) => x !== null).at(-1) ?? "";
}

/** What a move does, in words: a hint's, and the name of the place to tap for it. */
export function moveText(m: HouseMove, view: Table): string {
  const other = nameOf(view, m.target);
  return t(`house.move.${m.kind}`, { card: cardText(m.card), other });
}
