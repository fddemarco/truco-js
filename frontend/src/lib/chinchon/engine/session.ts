/**
 * A chinchón match at the table: the seats play the sim's `Match` (`../sim/`, which has the rules),
 * and the table deals between hands, after a wait to read everyone's melds. It writes down what
 * happened, for the page to play out and for the end.
 *
 * Conga's (`lib/conga/engine/`) is this one with its own match and bots.
 *
 * Cards are the sim's numbers here, and the API's in what people see (`views.ts`).
 */
import type { Schemas } from "$lib/api/client";
import { luck, shuffle } from "../../local/game/luck.ts";
import { GameError, TableGame, toStepView, type Seat } from "../../local/game/platform.ts";
import { saved } from "../../local/game/saved.ts";
import { LEVELS, observe, type LevelBot } from "../bots/bots.ts";
import { Hand, Match, newDeck, type Move } from "../sim/game.ts";
import { cardOf } from "../sim/melds.ts";
import type { ChinchonLevel, ChinchonView, HandResult } from "../types";
import { buildView, cardName, resultView } from "./views.ts";

type Play = Schemas["ChinchonPlay"];
export type PlayerStats = Required<Schemas["ChinchonPlayerStats"]>;

/** After a hand, to read everyone's melds, in ms. */
const DEAL_WAIT = { normal: 10_000, fast: 5000, instant: 0 };
const MAX_EVENTS = 40;

export class ChinchonTable extends TableGame<ChinchonView, ChinchonLevel> {
  readonly game: string = "chinchon";
  readonly match: Match;
  /** People get a hint on their turn. */
  readonly assisted: boolean;
  /** How everyone laid down in the last finished hand. */
  lastHand: HandResult | null = null;
  /** What each seat did in the match. */
  readonly stats: PlayerStats[];

  constructor(
    id: string,
    match: Match,
    seats: Seat<ChinchonLevel>[],
    speed: keyof typeof DEAL_WAIT,
    assisted: boolean,
  ) {
    super(id, seats, speed);
    this.assisted = assisted;
    this.match = match;
    this.stats = seats.map((_, seat) => ({
      seat,
      cuts: 0,
      minus_ten: 0,
      chinchones: 0,
      points: 0,
    }));
  }

  /** How its bots play. */
  get levels(): Record<ChinchonLevel, LevelBot> {
    return LEVELS;
  }

  /** The seat of `token` draws, throws or cuts, and the bots after it play too. */
  play(token: string, asked: Play): ChinchonView {
    const seat = this.seen(token);
    this.checkRunning();
    const { hand } = this.match;
    if (!hand || hand.finished) throw new GameError("no hand is being played");
    if (seat !== hand.toAct) throw new GameError("not your turn");
    const isAsked = (c: number) => {
      const { number, suit } = cardOf(c);
      return number === asked.card?.number && suit === asked.card.suit;
    };
    const move = hand
      .legal(seat)
      .find((m) =>
        m.kind === "draw"
          ? asked.kind === "draw" && m.source === asked.source
          : m.kind === asked.kind && isAsked(m.card),
      );
    if (!move) throw new GameError("not a legal move"); // (C4, C6.1)
    this.move(seat, move);
    this.runBots();
    this.touch();
    return this.show(seat, null, asked.since ?? null);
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

  protected isPlaying(seat: number): boolean {
    return !this.match.out.has(seat);
  }

  protected deal(): void {
    const { match } = this;
    const hand = match.deal(shuffle(luck.rng, newDeck(match.config)));
    const { dealer } = match;
    this.tell({ kind: "deal", seat: dealer, card: hand.pile.length ? cardOf(hand.pile[0]) : null });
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
    const obs = observe(this.match.hand!, seat, this.match.scores);
    const level = this.levels[this.seats[seat].bot!];
    const dice = { next: () => luck.rng.random(), int: (n: number) => luck.rng.below(n) };
    this.move(seat, obs.legal[level.decide(obs, dice)]);
    return true;
  }

  protected buildView(me: number | null, _look: number | null, now: number): ChinchonView {
    return buildView(this, me, now);
  }

  protected addSteps(view: ChinchonView, me: number | null, since: number | null): void {
    const { hand } = this.match;
    const { steps, base } = this.stepsSince(me, since, hand !== null && !hand.finished);
    view.steps = steps.map((step) => toStepView(step, me));
    view.base = base;
  }

  describe(): string {
    const { match } = this;
    const { hand, config } = match;
    const cards = (list: readonly number[]) => list.map(cardName).join(", ");
    return [
      `game ${this.id}: ${this.game}, ${JSON.stringify(config)}`,
      `scores ${match.scores}, out [${[...match.out]}], hand ${match.hands}, dealer ${match.dealer}`,
      `version ${this.version}, deal at ${this.dealAt}, winner ${match.winner}, ended ${JSON.stringify(this.ended)}`,
      ...this.seats.map((s, i) => {
        const who = `${s.name} [${s.client_bot ?? s.bot ?? s.kind}]`;
        return `  seat ${i} ${who}: hand [${cards(hand?.hands[i] ?? [])}]`;
      }),
      ...(hand
        ? [
            `pile [${cards(hand.pile.slice(-3))}] (${hand.pile.length}), stock ${hand.stock.length}, rebuilt ${hand.rebuilt}`,
            `to act: ${hand.toAct} (${["draw", "discard", "over"][hand.phase]})`,
          ]
        : []),
      "last events:",
      ...this.events.slice(-15).map((e) => `  ${JSON.stringify(e)}`),
    ].join("\n");
  }

  // --- playing ------------------------------------------------------------------------------

  private move(seat: number, move: Move): void {
    const hand = this.match.hand!;
    const { rebuilt } = hand;
    hand.play(seat, move, (cards) => shuffle(luck.rng, cards));
    // What only its player saw isn't told: the card from the stock, and the one put face down.
    if (move.kind === "draw") {
      const { source } = move;
      const card = source === "pile" ? cardOf(hand.taken) : null;
      this.tell({ kind: "draw", seat, source, card });
    } else if (move.kind === "discard") {
      this.tell({ kind: "discard", seat, card: cardOf(move.card) });
    } else {
      this.tell({ kind: "cut", seat });
      if (hand.chinchon) this.tell({ kind: "chinchon", seat });
    }
    if (hand.rebuilt && !rebuilt) this.tell({ kind: "rearrange", seat: hand.dealer });
    if (hand.finished) this.closeHand(hand);
    this.commit(seat);
  }

  /** The count, and who is out, who is back and who won (C7 to C9). */
  private closeHand(hand: Hand): void {
    const { match } = this;
    const cutter = hand.cutter < 0 ? null : hand.cutter;
    this.tell({ kind: "hand_end", seat: cutter, points: hand.points.map((p) => p ?? 0) });
    this.lastHand = resultView(hand);
    for (const seat of hand.seats) {
      const stats = this.stats[seat];
      const points = hand.points[seat]!;
      const cut = seat === cutter;
      stats.cuts += +cut;
      stats.minus_ten += +(cut && points < 0);
      stats.chinchones += +(cut && hand.chinchon);
      stats.points += Math.max(0, points);
    }
    const { busted, back } = match.close();
    const { winner, scores } = match;
    for (const seat of busted) this.tell({ kind: "eliminated", seat });
    for (const seat of back) this.tell({ kind: "rejoin", seat, number: scores[seat] });
    if (match.finished) this.tell({ kind: "result", seat: winner, points: [...scores] });
    this.log("hand_counted", {
      cutter,
      chinchon: hand.chinchon,
      points: Object.fromEntries(hand.seats.map((seat) => [seat, hand.points[seat]])),
    });
    if (match.finished) this.log("finished", { winner, scores: [...scores] });
  }

  private tell(event: Parameters<typeof this.happened>[0]): void {
    this.happened(event, MAX_EVENTS);
  }
}

saved("chinchon.table", ChinchonTable);
saved("chinchon.match", Match);
saved("chinchon.hand", Hand);
