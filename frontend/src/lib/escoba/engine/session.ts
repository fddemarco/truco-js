/**
 * An escoba match at the table: the seats play the sim's `Match` (`../sim/game.ts`, which has the
 * rules), and the table deals between hands, after a wait to read the count. It writes down what
 * happened, for the page to play out and for the end.
 *
 * Cards are the sim's numbers here, and the API's in what people see (`views.ts`).
 */
import type { Schemas } from "$lib/api/client";
import { cardId, NUMBERS, SUITS, type SuitName } from "../../bots/sim/cards.ts";
import { luck, shuffle } from "../../local/game/luck.ts";
import { GameError, TableGame, toStepView, type Seat } from "../../local/game/platform.ts";
import { saved } from "../../local/game/saved.ts";
import { LEVELS, observe } from "../bots/bots.ts";
import {
  FIFTEEN,
  Hand,
  Match,
  newDeck,
  SEVEN_OF_COINS,
  tableSum,
  teamOf,
  type Move,
  type Seating,
} from "../sim/game.ts";
import type { EscobaFormat, EscobaLevel, EscobaView, TeamCount } from "../types";
import { buildView, cardName, cardOf, countViews } from "./views.ts";

type CardIn = Schemas["EscobaCardIn"];
export type PlayerStats = Required<Schemas["EscobaPlayerStats"]>;
export interface Options {
  format: EscobaFormat;
  target: number;
  /** People get a hint on their turn. */
  assisted: boolean;
}

/** Who plays (E2): two pairs, or everyone alone. */
export const SEATINGS: Record<EscobaFormat, Seating> = {
  pairs: { players: 4, teams: 2 },
  heads_up: { players: 2, teams: 2 },
  three: { players: 3, teams: 3 },
  four: { players: 4, teams: 4 },
};
/** After a hand, to read its count, in ms. */
const DEAL_WAIT = { normal: 6000, fast: 3000, instant: 0 };
const MAX_EVENTS = 40;

export class EscobaTable extends TableGame<EscobaView, EscobaLevel> {
  readonly game = "escoba";
  readonly options: Options;
  readonly match: Match;
  lastCount: TeamCount[] | null = null;
  /** What each seat did in the match, and the hands that each team took every point of. */
  stats: PlayerStats[];
  fullHands: number[];
  private handEscobas: number[];

  constructor(
    id: string,
    options: Options,
    seats: Seat<EscobaLevel>[],
    speed: keyof typeof DEAL_WAIT,
  ) {
    super(id, seats, speed);
    this.options = options;
    const seating = { ...SEATINGS[options.format] };
    // The first dealer is drawn (E3.3).
    this.match = new Match(seating, options.target, luck.rng.below(seating.players));
    this.stats = seats.map((_, seat) => ({
      seat,
      cards: 0,
      escobas: 0,
      best_escobas: 0,
      sevens: 0,
    }));
    this.fullHands = new Array(seating.teams).fill(0);
    this.handEscobas = new Array(seating.players).fill(0);
  }

  /** The seat of `token` plays `card` and lifts `take`, and the bots after it play too. */
  play(token: string, card: CardIn, take: CardIn[], since: number | null): EscobaView {
    const seat = this.seen(token);
    this.checkRunning();
    const { hand } = this.match;
    if (!hand || hand.finished) throw new GameError("no hand is being played");
    if (seat !== hand.toAct) throw new GameError("not your turn");
    const move = { card: readCard(card), take: take.map(readCard) };
    if (!hand.legal(seat).some((m) => m.card === move.card && isTake(move.take, m.take)))
      throw new GameError("not a legal move"); // (E5.2, E5.3)
    this.move(seat, move);
    this.runBots();
    this.touch();
    return this.show(seat, null, since);
  }

  // --- the platform's ---------------------------------------------------------------------

  get finished(): boolean {
    return this.ended !== null || this.match.finished;
  }

  get canDeal(): boolean {
    const { hand } = this.match;
    return this.started && (!hand || hand.finished) && !this.finished;
  }

  protected get dealWait(): number {
    return this.match.hand ? DEAL_WAIT[this.speed] : 0;
  }

  protected sideOf(seat: number): number {
    return teamOf(this.match.seating, seat);
  }

  protected deal(): void {
    const { match } = this;
    const hand = match.deal(shuffle(luck.rng, newDeck()));
    const dealer = match.dealer;
    // The dealer may have lifted the four cards already (E4).
    const lifted = hand.table.length === 0;
    const cards = lifted ? hand.piles[this.sideOf(dealer)] : hand.table;
    this.tell({ kind: "deal", seat: dealer, cards: cards.map(cardOf) });
    if (lifted) this.lift("opening_cards", dealer, null, cards, tableSum(cards) === FIFTEEN);
    this.commit(null);
    this.log("dealt", { hand_number: match.hands, dealer });
    this.runBots();
  }

  protected botToAct(): number | null {
    const seat = this.match.hand?.toAct ?? -1;
    const bot = this.seats[seat];
    return bot?.kind === "bot" && bot.client_bot === null ? seat : null;
  }

  protected botMove(seat: number): boolean {
    const { score, target } = this.match;
    const obs = observe(this.match.hand!, seat, score, target);
    const level = LEVELS[this.seats[seat].bot!];
    this.move(seat, obs.legal[level.decide(obs, { int: (n) => luck.rng.below(n) })]);
    return true;
  }

  protected buildView(me: number | null, _look: number | null, now: number): EscobaView {
    return buildView(this, me, now);
  }

  protected addSteps(view: EscobaView, me: number | null, since: number | null): void {
    const { hand } = this.match;
    const { steps, base } = this.stepsSince(me, since, hand !== null && !hand.finished);
    view.steps = steps.map((step) => toStepView(step, me));
    view.base = base;
  }

  describe(): string {
    const { match, options } = this;
    const { hand } = match;
    const cards = (list: readonly number[]) => list.map(cardName).join(", ");
    return [
      `game ${this.id}: escoba ${options.format}, target ${options.target}`,
      `score ${match.score}, hand ${match.hands}, dealer ${match.dealer}`,
      `version ${this.version}, deal at ${this.dealAt}, winner ${match.winner}, ended ${JSON.stringify(this.ended)}`,
      ...this.seats.map((s, i) => {
        const who = `${s.name} [${s.client_bot ?? s.bot ?? s.kind}]`;
        return `  seat ${i} team ${this.sideOf(i)} ${who}: hand [${cards(hand?.hands[i] ?? [])}]`;
      }),
      ...(hand
        ? [
            `table [${cards(hand.table)}], ${hand.stock.length} to deal, lifted ${hand.piles.map((p) => p.length)}`,
            `to act: ${hand.toAct}`,
          ]
        : []),
      "last events:",
      ...this.events.slice(-15).map((e) => `  ${JSON.stringify(e)}`),
    ].join("\n");
  }

  // --- playing ------------------------------------------------------------------------------

  private move(seat: number, move: Move): void {
    const hand = this.match.hand!;
    const stock = hand.stock.length;
    const left = move.take.length
      ? hand.table.filter((c) => !move.take.includes(c))
      : [...hand.table, move.card];
    const { escoba } = hand.play(seat, move);
    this.lift("play", seat, move.card, move.take, escoba);
    if (hand.stock.length < stock) this.tell({ kind: "deal", seat: hand.dealer });
    if (hand.finished) this.closeHand(hand, left);
    this.commit(seat);
  }

  /** The last taker got the cards `left` on the table, and the hand is counted (E7.2, E8). */
  private closeHand(hand: Hand, left: number[]): void {
    const { match } = this;
    if (left.length)
      this.lift("rest", hand.lastTaker < 0 ? hand.dealer : hand.lastTaker, null, left, false);
    const result = hand.result!;
    const points = result.map((c) => c.total);
    this.handEscobas.fill(0);
    result.forEach((c, team) => {
      if (c.cards && c.coins && c.seven && c.seventy) this.fullHands[team]++;
    });
    this.tell({ kind: "hand_end", points });
    this.lastCount = countViews(hand);
    match.close();
    this.log("hand_counted", { points });
    if (!match.finished) return;
    this.tell({ kind: "result", points: [...match.score], team: match.winner });
    this.log("finished", { winner: match.winner, score: [...match.score] });
  }

  /** Tells that `seat` lifted `cards` (with the `card` it played), and adds them to its numbers. */
  private lift(
    kind: "opening_cards" | "play" | "rest",
    seat: number,
    card: number | null,
    cards: number[],
    escoba: boolean,
  ): void {
    this.tell({
      kind,
      seat,
      card: card === null ? null : cardOf(card),
      cards: cards.length ? cards.map(cardOf) : null,
    });
    if (escoba) this.tell({ kind: "escoba", seat });
    if (!cards.length) return;
    const all = card === null ? cards : [...cards, card];
    const stats = this.stats[seat];
    this.handEscobas[seat] += +escoba;
    stats.cards += all.length;
    stats.escobas += +escoba;
    stats.best_escobas = Math.max(stats.best_escobas, this.handEscobas[seat]);
    stats.sevens += +all.includes(SEVEN_OF_COINS);
  }

  private tell(event: Parameters<typeof this.happened>[0]): void {
    this.happened(event, MAX_EVENTS);
  }
}

function readCard({ number, suit }: CardIn): number {
  if (!NUMBERS.some((n) => n === number) || !SUITS.includes(suit as SuitName))
    throw new GameError(`no such card: ${number} of ${suit}s`);
  return cardId(number, suit);
}

/** What was asked is a legal take, in any order (a legal one has no card twice). */
const isTake = (asked: readonly number[], legal: readonly number[]) =>
  asked.length === legal.length && legal.every((c) => asked.includes(c));

saved("escoba.table", EscobaTable);
saved("escoba.match", Match);
saved("escoba.hand", Hand);
