/** Which cards fly on a move ($lib/table/flights): one drawn, one thrown, and the hands dealt. */
import { spotOf, type Flight, type Flights } from "$lib/table/flights";
import { cardKey, type Card, type ChinchonEvent, type ChinchonView } from "./types";

const DEAL_STEP = 0.07; // each card dealt leaves this much after the one before
const AIR = 0.6; // how much of its time on screen a move's card is in the air

const spot = (card: Card) => spotOf(cardKey(card));
const faceUp = ({ number, suit }: Card) => ({ number, suit });

/** What a beat puts in the air. */
export function flightsOf(beat: {
  id: number;
  ms: number;
  think: number;
  events: ChinchonEvent[];
  view: ChinchonView;
}): Flights | null {
  const { events, view } = beat;
  const cards: Flight[] = [];
  for (const e of events) {
    const mine = e.seat === view.me;
    const seat = `seat-${e.seat}`;
    if (e.kind === "robar") {
      // From the mazo nobody but who draws it knows which it is.
      const open = e.source === "pozo" ? e.card : null;
      const into = mine ? (view.drawn ?? open) : null;
      cards.push({
        id: "draw",
        card: open ? faceUp(open) : null,
        path: [open ? [spot(open), "pozo"] : ["mazo"], into ? [spot(into)] : [seat]],
      });
    }
    if (e.kind === "tirar" && e.card)
      cards.push({
        id: cardKey(e.card),
        card: faceUp(e.card),
        path: [
          [spot(e.card), seat],
          [spot(e.card), "pozo"],
        ],
      });
    // The one that cuts goes face down.
    if (e.kind === "cortar")
      cards.push({
        id: "cut",
        card: null,
        path: [e.card ? [spot(e.card), seat] : [seat], ["pozo"]],
      });
  }
  if (!cards.length && events.some((e) => e.kind === "reparto")) {
    const others = view.seats.filter((s) => s.seat !== view.me && s.cards);
    const dealt = [...others.map((s) => `seat-${s.seat}`), ...view.my_cards.map(spot)];
    dealt.forEach((to, i) =>
      cards.push({ id: to, card: null, path: [["mazo"], [to]], after: i * DEAL_STEP }),
    );
  }
  if (!cards.length) return null;
  return { id: beat.id, ms: (beat.ms - beat.think) * AIR, cards };
}
