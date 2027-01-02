/**
 * What happened in a match, for its end screen: facts about the whole table, and each player's own
 * numbers. The session writes down every deal and every event in a `MatchLog`, and the page words
 * each fact by its key.
 *
 * The facts:
 * - mvp: of the team that won, who brought in the most points (`scorers`)
 * - luckiest, unluckiest: the best and the worst hands dealt, on average (the sum of their ranks)
 * - strongest_hand, best_tally: the best single one dealt
 * - liar: most bluffs: a truco sung on a hand weaker than the match's average, an envido with less
 *   than 24, or a declared number that isn't the real one
 * - envido_king, rounds: most envidos and rounds won
 * - loudest: most calls; prudent: most no quieros and folds
 *
 * Some things are only for the achievements (`lib/truco/achievements.ts`). The session writes them
 * as moves of their own: `turn` (a full table hand reached the seat's turn to play), `bluff_won` (a
 * rival's no quiero to a retruco or a vale cuatro sung on a bad hand), and the `FEATS`.
 */
import type { PlayerSummary, Schemas } from "$lib/api/client";
import { saved } from "../../local/game/saved.ts";
import { isEnvido, isTruco, tally } from "./calls.ts";
import { has, rank, type Card } from "./cards.ts";
import type { Contest } from "./contest";
import { roundWinner } from "./rounds.ts";
import { teamOf } from "./seats.ts";

const DECK = ["fold", "team_fold", "cover"]; // to cover is to leave the hand too (8.1)
const WEAK_TALLY = 24;
/** A three's rank: a hand with nothing better has only bluffs to raise with. */
export const BAD_CARD = 10;
/** What hardly ever happens. */
const FEATS = ["master_of_deceit", "perfect_envido", "duel_of_anchos"];
const BEST_THREE: Card[] = [
  { number: 1, suit: "sword" },
  { number: 1, suit: "club" },
  { number: 7, suit: "sword" },
];

type Fact = Schemas["StatView"];
type Dealt = Schemas["DealtHandView"];
/** Something counted for each seat. */
type Count = Map<number, number>;
type Kinds = (kind: string) => boolean;

const add = (count: Count, seat: number, n = 1) => count.set(seat, (count.get(seat) ?? 0) + n);
const strength = (cards: readonly Card[]): number => cards.reduce((sum, c) => sum + rank(c), 0);
const mean = (values: number[]) => values.reduce((a, b) => a + b, 0) / values.length;

/** To one decimal. Exactly in the middle (x.25, x.75) it goes to the even one, as the backend's. */
function rounded(value: number): number {
  const middle = Number.isInteger(value * 4) && !Number.isInteger(value * 2);
  if (!middle) return Number(value.toFixed(1));
  const down = Math.floor(value * 10);
  return (down + (down % 2)) / 10;
}

interface Move {
  hand: number;
  seat: number;
  kind: string;
  number: number | null;
}

export class MatchLog {
  /** By hand, and then by seat. */
  dealt = new Map<number, Map<number, Card[]>>();
  moves: Move[] = [];
  /** By hand and duel: who brought in its points. */
  private scored = new Map<string, Count>();

  /** The hand being played. */
  private get hand(): number {
    return Math.max(...this.dealt.keys());
  }

  deal(hand: number, hands: ReadonlyMap<number, readonly Card[]>): void {
    this.dealt.set(hand, new Map([...hands].map(([s, cards]) => [s, [...cards]])));
  }

  move(seat: number | null, kind: string, number: number | null = null): void {
    if (seat !== null && this.dealt.size) this.moves.push({ hand: this.hand, seat, kind, number });
  }

  /** Once a hand. */
  turn(seat: number): void {
    const { hand } = this;
    if (!this.moves.some((m) => m.hand === hand && m.seat === seat && m.kind === "turn"))
      this.move(seat, "turn");
  }

  /** After every move: a claim changes the points of what was already played. */
  score(contests: readonly Contest[]): void {
    if (this.dealt.size)
      contests.forEach((c, i) => this.scored.set(`${this.hand} ${i}`, scorers(c)));
  }

  get points(): Count {
    const all: Count = new Map();
    for (const count of this.scored.values()) for (const [seat, n] of count) add(all, seat, n);
    return all;
  }

  /** How many moves of these each seat made. */
  count(kinds: Kinds): Count {
    const out: Count = new Map();
    for (const { seat, kind } of this.moves) if (kinds(kind)) add(out, seat);
    return out;
  }

  /** The hands in which `seat` made one. */
  handsWith(kind: string, seat: number): Set<number> {
    return new Set(this.moves.filter((m) => m.seat === seat && m.kind === kind).map((m) => m.hand));
  }

  bluffs(): Count {
    const average = mean([...this.dealt.values()].flatMap((d) => [...d.values()].map(strength)));
    const out: Count = new Map();
    for (const { hand, seat, kind, number } of this.moves) {
      const cards = this.dealt.get(hand)!.get(seat);
      if (!cards) continue;
      if (
        (isTruco(kind) && strength(cards) < average) ||
        (isEnvido(kind) && tally(cards) < WEAK_TALLY) ||
        (kind === "declare" && number !== tally(cards))
      )
        add(out, seat);
    }
    return out;
  }
}
saved("truco.log", MatchLog);

const is =
  (...kinds: string[]): Kinds =>
  (kind) =>
    kinds.includes(kind);

/**
 * The points that each player brought their team in a hand or a duel:
 * - the envido's and the flor's: whoever had the best one, or sang it if it was refused
 * - the truco's: who sang it if it was refused, or won the team's last round
 * - all of them, by a claim: who made it
 *
 * Points that nobody in particular won (the rivals folded before a round) are nobody's, unless the
 * player is alone.
 */
export function scorers(contest: Contest): Count {
  const out: Count = new Map();
  const credit = (team: number, seat: number | null, points: number) => {
    const mates = contest.seats.filter((s) => teamOf(s) === team);
    const who = mates.length === 1 ? mates[0] : seat;
    if (who !== null && points > 0) add(out, who, points);
  };
  const { forfeitedTo, winner } = contest;
  if (forfeitedTo !== null) {
    const claim = contest.claims.findLast((c) => c.upheld && teamOf(c.seat) === forfeitedTo);
    credit(forfeitedTo, claim?.seat ?? null, contest.points[forfeitedTo]);
    return out;
  }
  const left = [...contest.points];
  for (const r of [contest.envido, ...(contest.flor?.results ?? [])]) {
    if (!r) continue;
    credit(r.team, r.winner_seat ?? r.chanter, r.points);
    left[r.team] -= r.points;
  }
  if (winner !== null) credit(winner, trucoScorer(contest, winner), left[winner]);
  return out;
}

function trucoScorer(contest: Contest, team: number): number | null {
  if (contest.trucoTakenBy !== null) return contest.trucoTakenBy;
  const last = contest.results.lastIndexOf(team);
  return last < 0 ? null : roundWinner(contest.rounds[last]).seat;
}

/** The most; the lowest seat of those who tie. */
function most(count: Count): [seat: number, value: number] | null {
  const [best] = [...count].sort((a, b) => b[1] - a[1] || a[0] - b[0]);
  return best && best[1] > 0 ? best : null;
}

const fact = (key: string, seat: number, value: number, hand?: Dealt): Fact => ({
  key,
  seat,
  value,
  hand_no: hand?.hand_no ?? null,
  cards: hand?.cards ?? [],
});

/** Everybody's hands, by seat. */
function bySeat(log: MatchLog): [seat: number, hands: Dealt[]][] {
  const out = new Map<number, Dealt[]>();
  for (const [hand_no, dealt] of log.dealt)
    for (const [seat, cards] of dealt)
      out.set(seat, [...(out.get(seat) ?? []), { value: 0, hand_no, cards }]);
  return [...out].sort((a, b) => a[0] - b[0]);
}

/** The first of the ones that are worth the most. */
function best(hands: Dealt[], worth: (cards: readonly Card[]) => number): Dealt {
  return hands
    .map((h) => ({ ...h, value: worth(h.cards as Card[]) }))
    .reduce((a, b) => (b.value > a.value ? b : a));
}

export function facts(log: MatchLog, winner: number): Fact[] {
  const players = bySeat(log);
  const averages = players.map(([seat, hands]): [number, number] => [
    seat,
    mean(hands.map((h) => strength(h.cards as Card[]))),
  ]);
  const [lucky, unlucky] = [
    averages.reduce((a, b) => (b[1] > a[1] ? b : a)),
    averages.reduce((a, b) => (b[1] < a[1] ? b : a)),
  ];
  const counted = (key: string, count: Count): Fact[] => {
    const top = most(count);
    return top ? [fact(key, ...top)] : [];
  };
  /** The best single hand; the earliest of those that tie, and then the lowest seat. */
  const single = (key: string, worth: (cards: readonly Card[]) => number): Fact => {
    const [[seat, hand]] = players
      .map(([s, hands]): [number, Dealt] => [s, best(hands, worth)])
      .sort(([a, x], [b, y]) => y.value - x.value || x.hand_no - y.hand_no || a - b);
    return fact(key, seat, hand.value, hand);
  };
  return [
    ...counted("mvp", new Map([...log.points].filter(([s]) => teamOf(s) === winner))),
    fact("luckiest", lucky[0], rounded(lucky[1])),
    ...(unlucky[0] === lucky[0] ? [] : [fact("unluckiest", unlucky[0], rounded(unlucky[1]))]),
    single("strongest_hand", strength),
    single("best_tally", tally),
    ...counted("liar", log.bluffs()),
    ...counted("envido_king", log.count(is("envido_resolved"))),
    ...counted("rounds", log.count(is("round"))),
    ...counted(
      "loudest",
      log.count((kind) => isTruco(kind) || isEnvido(kind)),
    ),
    ...counted("prudent", log.count(is("no_quiero", ...DECK))),
  ];
}

/** The most points that each team was behind by after any hand, from what each hand gave. */
export function furthestBehind(hands: readonly (readonly [number, number])[]): [number, number] {
  let lead = 0;
  const behind: [number, number] = [0, 0];
  for (const points of hands) {
    lead += points[0] - points[1];
    behind[0] = Math.max(behind[0], -lead);
    behind[1] = Math.max(behind[1], lead);
  }
  return behind;
}

/** Each player's own, by seat; a fact's number is always the one here. */
export function summaries(
  log: MatchLog,
  hands: readonly (readonly [number, number])[],
): PlayerSummary[] {
  const counts = {
    rounds: log.count(is("round")),
    envidos: log.count(is("envido_resolved")),
    truco_calls: log.count(isTruco),
    envido_calls: log.count(isEnvido),
    bluffs: log.bluffs(),
    quieros: log.count(is("quiero")),
    no_quieros: log.count(is("no_quiero")),
    decks: log.count(is(...DECK)),
    good_bluffs: log.count(is("bluff_won")),
    signals: log.count(is("signal")),
    points: log.points,
  };
  const behind = furthestBehind(hands);
  return bySeat(log).map(([seat, dealt]) => {
    const own = Object.fromEntries(
      Object.entries(counts).map(([key, count]) => [key, count.get(seat) ?? 0]),
    ) as Record<keyof typeof counts, number>;
    const turns = log.handsWith("turn", seat);
    const signalled = log.handsWith("signal", seat);
    const famous = dealt.some((h) => BEST_THREE.every((card) => has(h.cards as Card[], card)));
    return {
      ...own,
      seat,
      strength: rounded(mean(dealt.map((h) => strength(h.cards as Card[])))),
      best_hand: best(dealt, strength),
      best_tally: best(dealt, tally),
      signal_turns: turns.size,
      signal_hands: [...turns].filter((hand) => signalled.has(hand)).length,
      behind: behind[teamOf(seat)],
      feats: [
        ...FEATS.filter((feat) => log.handsWith(feat, seat).size),
        ...(famous ? ["famous_hand"] : []),
      ],
    };
  });
}
