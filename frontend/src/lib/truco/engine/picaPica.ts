/**
 * A pica-pica hand: its duels, one after another with no deal in between, first against first and so
 * on (15.2-15.4). Two against two it has two.
 */
import { saved } from "../../local/game/saved.ts";
import { act, IllegalMove, sameAction, type Action } from "./actions.ts";
import type { Card } from "./cards";
import { playersOf, type Config, type SignalEvent } from "./config.ts";
import { Contest, type Phase } from "./contest.ts";
import { byDifference, picaPicaPoints } from "./scoring.ts";
import { duelOrder, teamOf } from "./seats.ts";

export class PicaPicaHand {
  readonly pairs: [number, number][];
  readonly duels: Contest[] = [];
  finished = false;
  /** Those who folded before their duel started (15.5). */
  private readonly conceded = new Set<number>();
  private people = new Set<number>();

  readonly config: Config;
  readonly hands: ReadonlyMap<number, readonly Card[]>;
  private readonly scores: readonly [number, number];

  constructor(
    config: Config,
    opener: number,
    hands: ReadonlyMap<number, readonly Card[]>,
    scores: readonly [number, number],
  ) {
    this.config = config;
    this.hands = hands;
    this.scores = scores;
    this.pairs = duelOrder(opener, playersOf(config.format));
    this.startNext();
  }

  get current(): Contest {
    return this.duels.at(-1)!;
  }

  /** What the hand gives each team so far, as the table scores it. */
  get points(): [number, number] {
    return this.given(this.duels);
  }

  get phase(): Phase {
    return this.finished ? "finished" : this.current.phase;
  }

  get toAct(): number | null {
    return this.finished ? null : this.current.toAct;
  }

  actionsFor(seat: number): Action[] {
    if (this.finished) return [];
    const duel = this.duelOf(seat);
    if (duel < this.duels.length) return this.duels[duel].actionsFor(seat); // or claims (15.9)
    return this.config.mode === "interactive" && !this.conceded.has(seat) ? [act("fold")] : [];
  }

  apply(action: Action, seat: number): void {
    if (!this.actionsFor(seat).some((a) => sameAction(a, action)))
      throw new IllegalMove(`${action.kind} is not legal for seat ${seat} now`);
    const duel = this.duelOf(seat);
    if (duel >= this.duels.length) this.conceded.add(seat);
    else {
      const earlier = duel < this.duels.length - 1;
      this.duels[duel].apply(action, seat);
      if (earlier && this.duels[duel].claims.at(-1)?.upheld) this.afterClaim();
    }
    this.settle();
  }

  /** The team that interfered, if who makes the signal isn't in the duel (15.6, C.3). */
  recordSignal(event: SignalEvent): number | null {
    if (this.current.seats.includes(event.seat)) {
      this.current.recordSignal(event);
      return null;
    }
    const team = teamOf(event.seat);
    this.current.interference(team);
    this.settle();
    return team;
  }

  seatPeople(people: Set<number>): void {
    this.people = people;
    this.current.people = people;
  }

  /** Where its seat's duel is, started or not. */
  duelOf(seat: number): number {
    return this.pairs.findIndex((pair) => pair.includes(seat));
  }

  private given(duels: readonly Contest[]): [number, number] {
    const won = (team: 0 | 1) => duels.reduce((sum, d) => sum + d.points[team], 0);
    return picaPicaPoints(this.config.scoring, [won(0), won(1)]);
  }

  private scoresAfter(duels: readonly Contest[]): [number, number] {
    const given = this.given(duels);
    return [this.scores[0] + given[0], this.scores[1] + given[1]];
  }

  /** In the middle of the hand (15.1), which can't be when only the difference counts. */
  private targetReached(): boolean {
    const { scoring } = this.config;
    return !byDifference(scoring) && Math.max(...this.scoresAfter(this.duels)) >= scoring.target;
  }

  private settle(): void {
    // Claims close once the next duel starts (15.9). One settled by folding never does, so it is
    // every duel before, not only the last.
    if (this.current.started) for (const d of this.duels.slice(0, -1)) d.claimsOpen = false;
    if (this.current.finished) this.afterDuel();
  }

  private afterDuel(): void {
    const over = this.current.matchPoint || this.targetReached(); // the rest isn't played (15.1)
    if (over || this.duels.length === this.pairs.length) this.finished = true;
    else this.startNext();
  }

  /** A claim about an earlier duel was upheld, and its points moved. */
  private afterClaim(): void {
    if (this.targetReached()) this.finished = true;
    // The next one hasn't started, but somebody may have meddled in it (15.6).
    else if (!this.current.started) this.current.scores = this.scoresAfter(this.duels.slice(0, -1));
  }

  private startNext(): void {
    const pair = this.pairs[this.duels.length];
    const scores = this.scoresAfter(this.duels);
    const duel = new Contest(this.config, [...pair], this.hands, scores, true);
    duel.people = this.people;
    this.duels.push(duel);
    const conceded = pair.filter((s) => this.conceded.has(s));
    if (conceded.length === 2) duel.annul();
    else if (conceded.length) duel.concede(conceded[0]);
    if (duel.finished) this.afterDuel();
  }
}
saved("truco.pica_pica", PicaPicaHand);
