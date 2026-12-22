/**
 * The cards on their way: what a move sends across the table, from where it was to where it is
 * now. The server's view already has them in their new place, so these are only drawn over it.
 */
import { cardKey, type Card, type CasitaEvent } from "./types";

export interface Box {
  x: number;
  y: number;
  width: number;
}

/** Where things are on screen: `card:<key>` on the table, `hand:<seat>` and `house:<seat>`. */
export type Places = ReadonlyMap<string, Box>;

export interface Flight {
  id: string;
  card: Card;
  /** More than a card: a casita, or what was left on the table. */
  pile: boolean;
  from: Box;
  to: Box;
}

export const cardPlace = (c: Card) => `card:${cardKey(c)}`;
export const handPlace = (seat: number) => `hand:${seat}`;
export const housePlace = (seat: number) => `house:${seat}`;

/** The flights of a step's events; `before` and `after` are the places around it. */
export function flightsOf(events: readonly CasitaEvent[], before: Places, after: Places): Flight[] {
  const out: Flight[] = [];
  function fly(card: Card, from: Box | undefined, to: Box | undefined, pile = false) {
    // Nothing to draw without a size: the page isn't laid out.
    if (from?.width && to?.width) out.push({ id: cardKey(card), card, pile, from, to });
  }
  for (const e of events) {
    if (e.seat === null || e.seat === undefined) continue;
    const home = after.get(housePlace(e.seat));
    if (e.kind === "robar" && e.card && e.target !== null && e.target !== undefined)
      fly(e.card, before.get(housePlace(e.target)), home, true);
    if (e.kind === "levantar" || e.kind === "resto")
      for (const c of e.cards ?? []) fly(c, before.get(cardPlace(c)), home);
    if (e.card)
      // One's own card leaves from its place in the hand.
      fly(
        e.card,
        before.get(cardPlace(e.card)) ?? before.get(handPlace(e.seat)),
        e.kind === "tirar" ? after.get(cardPlace(e.card)) : home,
      );
  }
  return out;
}

/** Where everything marked `data-place` is now. */
export function placesIn(root: HTMLElement): Places {
  return new Map(
    [...root.querySelectorAll<HTMLElement>("[data-place]")].map((el) => {
      const { x, y, width } = el.getBoundingClientRect();
      return [el.dataset.place!, { x, y, width }];
    }),
  );
}
