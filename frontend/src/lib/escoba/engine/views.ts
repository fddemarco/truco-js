/** What each one sees of an escoba table: `EscobaView`, as the API gives it. */
import { mix, Rng } from "@games/lab/rng";
import { NUMBER, SUIT, SUITS, type SuitName } from "../../bots/sim/cards.ts";
import { LEVELS, observe } from "../bots/bots.ts";
import { COIN, seventy, SEVEN_OF_COINS, teamOf, type Hand, type Move } from "../sim/game.ts";
import type { EscobaMove, EscobaView, TeamCount } from "../types";
import type { EscobaTable } from "./session";

export const cardOf = (id: number): { number: number; suit: SuitName } => ({
  number: NUMBER[id],
  suit: SUITS[SUIT[id]],
});
export const cardName = (id: number) => `${NUMBER[id]} of ${SUITS[SUIT[id]]}s`;
const orNull = (index: number) => (index < 0 ? null : index);

/** The table as it is now for seat `me`; null: somebody who only watches. */
export function buildView(game: EscobaTable, me: number | null, now: number): EscobaView {
  const { match, options, seats, finished } = game;
  const { hand, seating } = match;
  const view: EscobaView = {
    id: game.id,
    game: game.game,
    version: game.version,
    server_ms: now,
    started: game.started,
    seats: seats.map((_, seat) => ({
      ...game.seatView(seat, now),
      team: teamOf(seating, seat),
      cards: hand?.hands[seat].length ?? 0,
    })),
    score: [...match.score],
    to_act: hand && orNull(hand.toAct),
    can_deal: game.canDeal,
    deal_at: game.dealAt,
    lobby_until: null,
    ended: null,
    events: [...game.events],
    me,
    step: -1,
    format: options.format,
    target: options.target,
    teams: seating.teams,
    hand_number: match.hands,
    dealer: hand && hand.dealer,
    table: hand?.table.map(cardOf) ?? [],
    my_cards: [],
    stock: hand?.stock.length ?? 0,
    piles: hand?.piles.map((p) => p.length) ?? [],
    escobas: [...(hand?.escobas ?? [])],
    lifted: hand?.piles.map((p) => p.map(cardOf)) ?? [],
    last_taker: hand && orNull(hand.lastTaker),
    moves: [],
    assisted: options.assisted,
    hint: null,
    last_count: game.lastCount,
    player_stats: finished ? game.stats.map((s) => ({ ...s })) : [],
    full_hands: finished ? [...game.fullHands] : [],
    winner: orNull(match.winner),
    finished,
    steps: [],
    base: null,
  };
  if (!hand || me === null) return view;
  view.my_cards = hand.hands[me].map(cardOf);
  if (game.ended || hand.toAct !== me) return view;
  view.moves = hand.legal(me).map((m) => moveView(hand, m));
  if (options.assisted && seats[me].kind === "human") view.hint = hint(game, hand, me);
  return view;
}

/** What a hard bot would play. Its dice are its own: the same table gives the same hint, and the
 * deals are what they would have been without it. */
function hint(game: EscobaTable, hand: Hand, me: number): EscobaMove {
  const obs = observe(hand, me, game.match.score, game.match.target);
  const seed = mix(game.version, ...[...game.id].map((c) => c.charCodeAt(0)));
  return moveView(hand, obs.legal[LEVELS.hard.decide(obs, new Rng(seed))]);
}

const moveView = (hand: Hand, { card, take }: Move): EscobaMove => ({
  card: cardOf(card),
  take: take.map(cardOf),
  escoba: take.length > 0 && take.length === hand.table.length,
});

/** The count of a finished hand, by team, with what earned each point (E8). */
export const countViews = (hand: Hand): TeamCount[] =>
  hand.result!.map((c, team) => {
    const pile = hand.piles[team];
    return {
      team,
      cards: pile.length,
      coins: pile.filter((card) => SUIT[card] === COIN).length,
      seven_of_coins: pile.includes(SEVEN_OF_COINS),
      seventy: orNull(seventy(pile)),
      escobas: hand.escobas[team],
      points_cards: c.cards,
      points_coins: c.coins,
      points_seven: c.seven,
      points_seventy: c.seventy,
      total: c.total,
    };
  });
