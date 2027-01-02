/**
 * A match: the deals, which hands are pica-pica, the score, claims and warnings (1.3-1.5, 5.5-5.7,
 * 11.7, 15.1, 15.6, 15.9, 19.2). The deal is the app's, so the accidents of a real one (a card
 * dropped, the cut) aren't here.
 */
import { luck } from "../../local/game/luck.ts";
import { saved } from "../../local/game/saved.ts";
import { IllegalMove, sameAction, type Action } from "./actions.ts";
import { shuffledDeck, type Card } from "./cards.ts";
import { isMixed, playersOf, type Config, type SignalEvent } from "./config.ts";
import { Contest } from "./contest.ts";
import { PicaPicaHand } from "./picaPica.ts";
import { capped, PICA_PICA_FROM, picaPicaUntil } from "./scoring.ts";
import { chooseFirstDealer, orderFrom, other, rightOf } from "./seats.ts";

const WARNINGS_TO_LOSE = 2; // 19.2

export type HandKind = "full_table" | "pica_pica";
export type Hand = Contest | PicaPicaHand;
type Pair = [number, number];

export const isPicaPica = (hand: Hand | null): hand is PicaPicaHand => hand instanceof PicaPicaHand;
/** The duels of a hand so far; any other hand is one contest. */
export const contestsOf = (hand: Hand | null): Contest[] =>
  !hand ? [] : isPicaPica(hand) ? hand.duels : [hand];

export class Match {
  dealer: number;
  score: Pair = [0, 0];
  hand: Hand | null = null;
  handKind: HandKind | null = null;
  /** The last one to end: its cards stay in sight until the next deal. */
  lastHand: Hand | null = null;
  history: { kind: HandKind; points: Pair }[] = [];
  warnings: Pair = [0, 0];
  result: { kind: "on_points" | "penalty"; winner: number; score: Pair } | null = null;
  private picaPicaStarted = false;
  /** Interactive: what can be claimed about the last hand, until the next deal (11.7, 15.9). */
  private claimable: Hand | null = null;
  /** The score before the last hand, to count it again. */
  private before: { score: Pair; picaPicaStarted: boolean } | null = null;

  readonly config: Config;

  constructor(config: Config, firstDealer: number | null = null) {
    this.config = config;
    this.dealer = firstDealer ?? chooseFirstDealer(luck.rng, this.players);
  }

  private get players(): number {
    return playersOf(this.config.format);
  }

  /**
   * They alternate with full table ones after a team reaches 5, until one is 5 from the target,
   * which is 25 of 30 (15.1). One against one every hand is a duel.
   */
  private nextKind(): HandKind {
    const { format, scoring } = this.config;
    if (format === "pica_pica") return "pica_pica";
    const alternate =
      isMixed(format) && this.picaPicaStarted && Math.max(...this.score) < picaPicaUntil(scoring);
    return alternate && this.history.at(-1)!.kind === "full_table" ? "pica_pica" : "full_table";
  }

  /** The next hand; it is the cut that closes the last claims. `cards`: instead of the deck's. */
  deal(cards: ReadonlyMap<number, Card[]> | null = null): Hand {
    if (this.result) throw new IllegalMove("the match is over");
    if (this.hand) throw new IllegalMove("a hand is in progress");
    for (const contest of contestsOf(this.claimable)) contest.claimsOpen = false;
    this.claimable = null;
    const opener = rightOf(this.dealer, this.players); // 5.5
    const order = orderFrom(opener, this.players);
    const dealt = cards ?? this.dealFrom(shuffledDeck(luck.rng), order);
    this.handKind = this.nextKind();
    const scores: Pair = [...this.score];
    this.hand =
      this.handKind === "pica_pica" && this.players > 2
        ? new PicaPicaHand(this.config, opener, dealt, scores)
        : new Contest(this.config, order, dealt, scores);
    return this.hand;
  }

  /** One card at a time, starting to the dealer's right (5.5). */
  private dealFrom(deck: Card[], order: number[]): Map<number, Card[]> {
    const hands = new Map<number, Card[]>(order.map((s) => [s, []]));
    for (let i = 0; i < 3; i++) for (const s of order) hands.get(s)!.push(deck.pop()!);
    return hands;
  }

  actionsFor(seat: number): Action[] {
    if (this.hand) return this.hand.actionsFor(seat);
    return this.claimed(seat)?.actionsFor(seat) ?? [];
  }

  /** What `seat` can still claim about once the hand is over: in a pica-pica, its duel. */
  private claimed(seat: number): Contest | null {
    const contests = contestsOf(this.claimable);
    return contests.find((c) => c.seats.includes(seat)) ?? contests.at(-1) ?? null;
  }

  play(action: Action, seat: number): void {
    if (this.hand) {
      this.hand.apply(action, seat);
      if (this.hand.finished) this.closeHand(this.hand);
      return;
    }
    if (action.kind !== "claim") throw new IllegalMove("no hand in progress");
    if (!this.actionsFor(seat).some((a) => sameAction(a, action)))
      throw new IllegalMove("no claim open for this seat");
    this.claimed(seat)!.apply(action, seat);
    this.scoreAgain();
  }

  /** Interactive. One from outside the duel being played is interference (15.6). */
  signal(event: SignalEvent): void {
    if (this.config.mode !== "interactive")
      throw new IllegalMove("timed signals are only played in interactive mode");
    if (this.players === 2) throw new IllegalMove("one against one, there is no partner to signal");
    const { hand } = this;
    if (!hand) throw new IllegalMove("no hand in progress");
    if (!isPicaPica(hand)) return hand.recordSignal(event);
    const offender = hand.recordSignal(event);
    if (hand.finished) this.closeHand(hand);
    if (offender !== null) this.warn(offender);
  }

  /** The second one in a match loses it (19.2), also once it is won on points (16.8). */
  private warn(team: number): void {
    this.warnings[team] += 1;
    if (this.warnings[team] < WARNINGS_TO_LOSE) return;
    this.result = { kind: "penalty", winner: other(team), score: [...this.score] };
    this.lastHand = this.hand ?? this.lastHand; // cut short: in sight, and not scored
    this.hand = null;
  }

  private closeHand(hand: Hand): void {
    this.before = { score: [...this.score], picaPicaStarted: this.picaPicaStarted };
    this.lastHand = hand;
    if (this.config.mode === "interactive") this.claimable = hand;
    this.hand = null;
    this.dealer = rightOf(this.dealer, this.players); // 5.7
    this.history.push({ kind: this.handKind!, points: [0, 0] });
    this.count(hand);
  }

  /** A claim moved the points of the last hand (11.7, 11.10). */
  private scoreAgain(): void {
    if (this.result?.kind !== "penalty") this.result = null;
    this.count(this.lastHand!);
  }

  private count(hand: Hand): void {
    const { scoring } = this.config;
    const { score, picaPicaStarted } = this.before!;
    const points: Pair = [...hand.points];
    this.history.at(-1)!.points = points;
    this.score = [capped(scoring, score[0], points[0]), capped(scoring, score[1], points[1])];
    this.picaPicaStarted = picaPicaStarted || Math.max(...this.score) >= PICA_PICA_FROM;
    if (this.result) return;
    const winner = this.score.findLastIndex((s) => s >= scoring.target);
    if (winner >= 0) this.result = { kind: "on_points", winner, score: [...this.score] };
  }
}
saved("truco.match", Match);
