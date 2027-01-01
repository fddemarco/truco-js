/** Which cards fly on a move ($lib/table/flights): a card to the felt, or on its way to the pile with
 * those it lifts, and the ones dealt. */
import { spotOf, type Flight, type Flights } from "$lib/table/flights";
import { cardKey, type Card, type EscobaEvent, type EscobaView } from "./types";

const DEAL_STEP = 0.07; // each card dealt leaves this much after the one before
/** How much of its time on screen a move's cards are in the air. */
const AIR = { take: 0.85, drop: 0.5 };

const spot = (card: Card) => spotOf(cardKey(card));
const faceUp = ({ number, suit }: Card) => ({ number, suit });

/** What a beat puts in the air; `before` are the cards this seat held. */
export function flightsOf(
  beat: { id: number; ms: number; think: number; events: EscobaEvent[]; view: EscobaView },
  before: readonly Card[],
): Flights | null {
  const { events, view } = beat;
  const teamOf = (seat: number | null | undefined) => view.seats[seat ?? 0]?.team ?? 0;
  const cards: Flight[] = [];
  let took = false;
  for (const e of events) {
    const pile = [`pile-${teamOf(e.seat)}`, `seat-${e.seat}`];
    if (e.kind === "jugar" && e.card) {
      const from = [spot(e.card), `seat-${e.seat}`];
      const taken = e.cards ?? [];
      took ||= taken.length > 0;
      cards.push({
        id: cardKey(e.card),
        card: faceUp(e.card),
        path: taken.length
          ? [from, [spot(taken[0]), "felt"], pile]
          : [from, [spot(e.card), "felt"]],
      });
      // Those it lifts wait for it where they are.
      for (const c of taken)
        cards.push({ id: cardKey(c), card: faceUp(c), path: [[spot(c)], [spot(c)], pile] });
    }
    // The card just left on the felt may go up with the rest of them.
    if (e.kind === "resto" && !took)
      for (const c of e.cards ?? []) {
        const played = cards.find((f) => f.id === cardKey(c));
        if (played) played.path = [...played.path, pile];
        else cards.push({ id: cardKey(c), card: faceUp(c), path: [[spot(c)], [spot(c)], pile] });
      }
  }
  if (!cards.length && events.some((e) => e.kind === "reparto")) {
    const held = new Set(before.map(cardKey));
    const dealt = [
      ...view.my_cards.filter((c) => !held.has(cardKey(c))),
      ...(events.find((e) => e.kind === "reparto")?.cards ?? []),
    ];
    dealt.forEach((c, i) =>
      cards.push({
        id: cardKey(c),
        card: null,
        path: [["mazo"], [spot(c), "felt"]],
        after: i * DEAL_STEP,
      }),
    );
  }
  if (!cards.length) return null;
  const ms = (beat.ms - beat.think) * (took ? AIR.take : AIR.drop);
  return { id: beat.id, ms, cards };
}
