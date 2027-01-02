/** What each one sees of a chinchón table: `ChinchonView`, as the API gives it. */
import { observe } from "../bots/bots.ts";
import { DISCARD, type Hand, type Move } from "../sim/game.ts";
import { arrange, cardOf, isChinchon } from "../sim/melds.ts";
import type { ChinchonMove, ChinchonView, HandResult } from "../types";
import type { ChinchonTable } from "./session";

const PHASES = ["draw", "discard", "over"] as const;
const cards = (ids: readonly number[]) => ids.map(cardOf);
const orNull = (index: number) => (index < 0 ? null : index);
export const cardName = (id: number) => {
  const { number, suit } = cardOf(id);
  return suit === "joker" ? `joker ${number}` : `${number} of ${suit}s`;
};

/** The table as it is now for seat `me`; null: somebody who only watches. */
export function buildView(game: ChinchonTable, me: number | null, now: number): ChinchonView {
  const { match, seats, finished } = game;
  const { hand, config, scores } = match;
  const running = hand !== null && !hand.finished;
  const view: ChinchonView = {
    id: game.id,
    game: game.game,
    version: game.version,
    server_ms: now,
    started: game.started,
    seats: seats.map((_, seat) => ({
      ...game.seatView(seat, now),
      cards: running ? hand.hands[seat].length : 0,
      score: scores[seat],
      out: match.out.has(seat),
      rejoined: match.rejoined.has(seat),
    })),
    score: [...scores],
    to_act: hand && orNull(hand.toAct),
    can_deal: game.canDeal,
    deal_at: game.dealAt,
    lobby_until: null,
    ended: null,
    events: [...game.events],
    me,
    step: -1,
    deck: config.deck,
    limit: config.limit,
    minus_ten: config.minusTen,
    rejoin: config.rejoin,
    hand_number: match.hands,
    dealer: hand && hand.dealer,
    phase: hand && PHASES[hand.phase],
    stock: hand?.stock.length ?? 0,
    pile: hand?.pile.length ? cardOf(hand.pile.at(-1)!) : null,
    pile_size: hand?.pile.length ?? 0,
    pile_cards: cards(hand?.pile ?? []),
    known: hand?.known.map(cards) ?? [],
    rebuilt: hand?.rebuilt ?? false,
    my_cards: [],
    arrangement: null,
    drawn: null,
    moves: [],
    cut_blocked: null,
    assisted: game.assisted,
    hint: null,
    last_hand: game.lastHand,
    player_stats: finished ? game.stats.map((s) => ({ ...s })) : [],
    winner: orNull(match.winner),
    finished,
    steps: [],
    base: null,
  };
  if (!running || me === null || !hand.seats.includes(me)) return view;
  const held = hand.hands[me];
  const { melds, loose, points } = arrange(held, hand.numbers);
  view.my_cards = cards(held);
  view.arrangement = { melds: melds.map(cards), loose: cards(loose), points };
  if (hand.toAct !== me) return view;
  if (hand.phase === DISCARD) view.drawn = cardOf(held.at(-1)!);
  if (game.ended) return view;
  view.moves = hand.legal(me).map((m) => moveView(hand, me, m));
  if (game.assisted && seats[me].kind === "human") {
    const obs = observe(hand, me, scores);
    // What a hard bot would play, which takes no chance: the same table gives the same hint.
    const move = obs.legal[game.levels.hard.decide(obs, { next: () => 1, int: () => 0 })];
    view.hint = moveView(hand, me, move);
  }
  return view;
}

/** A move, and what a cut leaves in hand. */
function moveView(hand: Hand, me: number, move: Move): ChinchonMove {
  const view = { source: null, card: null, points: null, chinchon: false };
  if (move.kind === "draw") return { ...view, kind: move.kind, source: move.source };
  const { kind, card } = move;
  if (kind === "discard") return { ...view, kind, card: cardOf(card) };
  const rest = hand.hands[me].filter((c) => c !== card);
  return {
    ...view,
    kind,
    card: cardOf(card),
    points: arrange(rest, hand.numbers).points,
    chinchon: isChinchon(rest, hand.numbers),
  };
}

/** How everyone laid down at the end of a hand, and its count (C6.3, C7). */
export const resultView = (hand: Hand): HandResult => ({
  cutter: orNull(hand.cutter),
  chinchon: hand.chinchon,
  seats: hand.seats.map((seat) => {
    const { melds, laidOff, loose } = hand.laid[seat]!;
    return {
      seat,
      melds: melds.map(cards),
      laid_off: cards(laidOff),
      loose: cards(loose),
      points: hand.points[seat]!,
    };
  }),
});
