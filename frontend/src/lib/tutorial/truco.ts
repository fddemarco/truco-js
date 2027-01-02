/**
 * The rules the tutorial teaches, as small pure functions: the lessons check answers with
 * them instead of hard-coding them, and the statistics are computed from the deck. They
 * follow the backend engine (`app/truco/`) and cite the rulebook's rule numbers.
 */
import { trucoRank, type Suit } from "$lib/cards";

export interface Card {
  number: number;
  suit: Suit;
}

const SUIT_CODES: Record<string, Suit> = { e: "sword", b: "club", o: "coin", c: "cup" };

/** "1e" → 1 de espadas, "12c" → 12 de copas (e, b, o, c). */
export function card(code: string): Card {
  const m = /^(\d{1,2})([ebco])$/.exec(code);
  if (!m) throw new Error(`bad card code: ${code}`);
  return { number: Number(m[1]), suit: SUIT_CODES[m[2]] };
}

export const cards = (codes: string): Card[] => codes.split(/\s+/).filter(Boolean).map(card);

/** The 40-card Spanish deck: no 8s or 9s (5.1). */
export const DECK: Card[] = (["sword", "club", "coin", "cup"] as Suit[]).flatMap((suit) =>
  [1, 2, 3, 4, 5, 6, 7, 10, 11, 12].map((number) => ({ number, suit })),
);

export const rank = (c: Card): number => trucoRank(c.number, c.suit);

export type Team = 0 | 1;
export type RoundResult = Team | "tie";

/** The round's result: the highest card's team, or tie if rivals tie on top (7.2, 7.3, 7.6). */
export function roundWinner(plays: { team: Team; card: Card }[]): RoundResult {
  const top = Math.max(...plays.map((p) => rank(p.card)));
  const teams = new Set(plays.filter((p) => rank(p.card) === top).map((p) => p.team));
  return teams.size === 1 ? [...teams][0] : "tie";
}

/** Who takes the hand after these rounds, or null while it is still open (7.6). */
export function handWinner(rounds: RoundResult[], handTeam: Team): Team | null {
  const [a, b, c] = rounds;
  if (a === undefined) return null;
  if (a === "tie") {
    if (b === undefined) return null;
    if (b !== "tie") return b;
    if (c === undefined) return null;
    return c === "tie" ? handTeam : c;
  }
  if (b === undefined) return null;
  if (b === "tie" || b === a) return a;
  if (c === undefined) return null;
  return c === "tie" ? a : c;
}

const envidoValue = (c: Card) => (c.number <= 7 ? c.number : 0);

/** The tally of a hand (11.1): 20 + the two best of a suit, or the best single card. */
export function tally(hand: Card[]): number {
  let best = Math.max(0, ...hand.map(envidoValue));
  for (const suit of new Set(hand.map((c) => c.suit))) {
    const values = hand
      .filter((c) => c.suit === suit)
      .map(envidoValue)
      .sort((x, y) => y - x);
    if (values.length >= 2) best = Math.max(best, 20 + values[0] + values[1]);
  }
  return best;
}

export type EnvidoCall = "envido" | "real_envido" | "falta_envido";

/** The chains the rulebook allows (Annex B.2). */
export const ENVIDO_CHAINS: EnvidoCall[][] = [
  ["envido"],
  ["real_envido"],
  ["falta_envido"],
  ["envido", "envido"],
  ["envido", "real_envido"],
  ["envido", "falta_envido"],
  ["real_envido", "falta_envido"],
  ["envido", "envido", "falta_envido"],
  ["envido", "envido", "real_envido"],
  ["envido", "real_envido", "falta_envido"],
  ["envido", "envido", "real_envido", "falta_envido"],
];

export const TARGET = 30;
export const LOWER_HALF_MAX = 15;

/**
 * Points for an envido chain (Annex B, 11.9): not accepted = the chain before its last call
 * (at least 1); accepted = envido 2 + real envido 3 each, or the falta: in the lower half it takes
 * the winner to 30, in the upper half it is what the leader lacks. `scores` = [winner, loser].
 * (Pica-pica hands of a 3 v 3 rulebook match count the falta as 6, 15.8.)
 */
export function envidoPoints(
  chain: EnvidoCall[],
  accepted: boolean,
  scores: [number, number] = [0, 0],
): number {
  const value = (c: EnvidoCall) => (c === "envido" ? 2 : c === "real_envido" ? 3 : 0);
  if (!accepted) {
    const before = chain.slice(0, -1);
    if (before.includes("falta_envido")) throw new Error("falta envido ends a chain");
    return Math.max(
      1,
      before.reduce((sum, c) => sum + value(c), 0),
    );
  }
  if (chain[chain.length - 1] === "falta_envido") {
    return Math.max(...scores) <= LOWER_HALF_MAX
      ? TARGET - scores[0]
      : TARGET - Math.max(...scores);
  }
  return chain.reduce((sum, c) => sum + value(c), 0);
}

export const TRUCO_LADDER = ["truco", "retruco", "vale_cuatro"] as const;
export type TrucoCall = (typeof TRUCO_LADDER)[number];

/** Points of the hand once the truco got to `call` (12.2). No call: 1. */
export function trucoPoints(call: TrucoCall | null, accepted: boolean): number {
  const level = call ? TRUCO_LADDER.indexOf(call) + 1 : 0;
  return accepted ? level + 1 : Math.max(1, level);
}

/**
 * The chance of winning above which "quiero" beats "no quiero": accepting is worth
 * p·Q − (1 − p)·Q, rejecting −N, so accept when p > (Q − N) / 2Q.
 */
export function breakEven(accepted: number, noAccepted: number): number {
  return (accepted - noAccepted) / (2 * accepted);
}

/**
 * A bluff with a hand that can't win: singing gives +N when the rival folds and −Q when
 * they accept, against −base for staying quiet. It pays when the rival folds more often
 * than (Q − base) / (Q + N).
 */
export function bluffBreakEven(accepted: number, noAccepted: number, base: number): number {
  return (accepted - base) / (accepted + noAccepted);
}

function choose(n: number, k: number): number {
  if (k < 0 || k > n) return 0;
  let r = 1;
  for (let i = 1; i <= k; i++) r = (r * (n - k + i)) / i;
  return r;
}

/** Every three-card hand of the deck (9,880). */
export function allHands(deck: Card[] = DECK): Card[][] {
  const hands: Card[][] = [];
  for (let i = 0; i < deck.length; i++)
    for (let j = i + 1; j < deck.length; j++)
      for (let k = j + 1; k < deck.length; k++) hands.push([deck[i], deck[j], deck[k]]);
  return hands;
}

/** How often each tally comes up in a random hand (exact over the 9,880 hands). */
export function tallyDistribution(): Map<number, number> {
  const hands = allHands();
  const counts = new Map<number, number>();
  for (const h of hands) counts.set(tally(h), (counts.get(tally(h)) ?? 0) + 1);
  return new Map([...counts].sort((a, b) => a[0] - b[0]).map(([k, v]) => [k, v / hands.length]));
}

/** The chance that one random hand has a tally of at least `min`. */
export function pTallyAtLeast(dist: Map<number, number>, min: number): number {
  let p = 0;
  for (const [k, v] of dist) if (k >= min) p += v;
  return p;
}

/**
 * The chance that at least one of `specific` cards is among `dealt` cards drawn from the
 * deck: 1 − C(40 − k, n) / C(40, n).
 */
export function pAnyDealt(specific: number, dealt: number, deck = DECK.length): number {
  return 1 - choose(deck - specific, dealt) / choose(deck, dealt);
}

/** The chance that a random hand holds a card passing `test`. */
export function pHandHas(test: (c: Card) => boolean): number {
  return pAnyDealt(DECK.filter(test).length, 3);
}

/** The chance that a random hand holds at least `min` cards passing `test` (hypergeometric). */
export function pHandHasAtLeast(test: (c: Card) => boolean, min: number): number {
  const m = DECK.filter(test).length;
  let p = 0;
  for (let i = min; i <= 3; i++)
    p += (choose(m, i) * choose(DECK.length - m, 3 - i)) / choose(DECK.length, 3);
  return p;
}

/** The four bravas: 1 de espadas, 1 de bastos, 7 de espadas, 7 de oros (Anexo A). */
export const isTopCard = (c: Card) => rank(c) >= 11;

/**
 * Card removal: one rival's tally over the hands left once the `known` cards are out of the
 * deck (your own hand, cards already shown). Exact over C(40 − k, 3) hands.
 */
export function tallyDistributionGiven(known: Card[]): Map<number, number> {
  const isKnown = (c: Card) => known.some((k) => k.number === c.number && k.suit === c.suit);
  const hands = allHands(DECK.filter((c) => !isKnown(c)));
  const counts = new Map<number, number>();
  for (const h of hands) counts.set(tally(h), (counts.get(tally(h)) ?? 0) + 1);
  return new Map([...counts].sort((a, b) => a[0] - b[0]).map(([k, v]) => [k, v / hands.length]));
}

/**
 * The chance that `hand` wins the envido against one rival whose tally follows `rival`
 * (by default: any hand from the cards you don't hold). Ties go to the hand (11.6).
 */
export function pWinEnvido(
  hand: Card[],
  opener: boolean,
  rival: Map<number, number> = tallyDistributionGiven(hand),
): number {
  const mine = tally(hand);
  let p = 0;
  for (const [k, v] of rival) if (k < mine || (k === mine && opener)) p += v;
  return p;
}

/**
 * Bayes' rule on a call: the rival's tally once they sang, if they sing with `threshold` or
 * more and bluff with chance `bluff` below it. P(t | call) ∝ P(call | t) · P(t).
 */
export function posteriorAfterCall(
  prior: Map<number, number>,
  threshold: number,
  bluff: number,
): Map<number, number> {
  const weighted = [...prior].map(([k, v]) => [k, v * (k >= threshold ? 1 : bluff)] as const);
  const total = weighted.reduce((sum, [, v]) => sum + v, 0);
  return new Map(weighted.map(([k, v]) => [k, v / total]));
}

/**
 * The polarized model's equilibrium (a hand that surely wins or surely loses, against a hand
 * that only beats bluffs). Bluffs must be this share of the singing range to leave the rival
 * indifferent between quiero and no quiero: x = (Q − N) / 2Q, the rival's break-even.
 */
export const equilibriumBluffShare = breakEven;

/**
 * And the rival must accept at least this often to leave a bluff indifferent with giving up
 * the hand: 1 − (Q − B) / (Q + N) = (N + B) / (Q + N).
 */
export function minimumAcceptance(accepted: number, noAccepted: number, base: number): number {
  return 1 - bluffBreakEven(accepted, noAccepted, base);
}

/**
 * Break-even in match chances instead of points: accept when the chance of winning the
 * call is above (W_refuse − W_lose) / (W_win − W_lose), where each W is the chance of
 * winning the match from the score after that outcome.
 */
export function equityBreakEven(win: number, lose: number, refuse: number): number {
  return (refuse - lose) / (win - lose);
}

/** What an answer or a call is worth in points, for the charts: the two sides of each break-even
 * above. Accepting at stake `accepted` with chance `p` of winning… */
export const acceptValue = (p: number, accepted: number): number => (2 * p - 1) * accepted;

/**
 * …and singing when the rival refuses with chance `fold` and, if they accept, `p` wins:
 * f·N + (1 − f)(2p − 1)·Q. At p = 0 it is the bluff's value; at f = 0, accepting's.
 */
export function singValue(fold: number, p: number, accepted: number, noAccepted: number): number {
  return fold * noAccepted + (1 - fold) * acceptValue(p, accepted);
}

/**
 * The chance of winning from which singing beats staying quiet (worth (2p − 1)·B) against a
 * rival who refuses with chance `fold`: 1/2 against one who always accepts, 0 from the bluff's
 * break-even on. It joins both formulas in one line, taking the chance to be the same either way.
 */
export function singBreakEven(
  fold: number,
  accepted: number,
  noAccepted: number,
  base: number,
): number {
  if (fold >= bluffBreakEven(accepted, noAccepted, base)) return 0;
  return (1 - (fold * noAccepted) / ((1 - fold) * accepted - base)) / 2;
}

/**
 * How a hand's points split between two equal players: [mine, theirs, share], and the same the
 * other way round. Measured from the champion against itself, 75,000 hands in which nobody was
 * near the end; results under 0.3% left out. A hand can pay both: one takes the envido and the
 * other the truco.
 */
const HAND_POINTS: [number, number, number][] = [
  [1, 0, 0.156],
  [2, 0, 0.104],
  [3, 0, 0.066],
  [1, 1, 0.13],
  [2, 1, 0.06],
  [4, 0, 0.019],
  [2, 2, 0.014],
  [3, 1, 0.01],
  [3, 2, 0.007],
  [5, 0, 0.004],
];

/** The table of each `edge` asked for. */
const chances = new Map<number, number[][]>();

/**
 * W(mine, theirs): the chance of winning the match to 30 between equals, from the scores,
 * whoever leads. Within 4 points of a hundred of the champion's measured chances everywhere
 * (0.7 on average).
 *
 * With an `edge` ε the players aren't equals: I win each uneven hand (1 + ε) times as often as
 * between equals, and the rival (1 − ε). It is a model, for the seminar: no bot was measured.
 */
export function matchChance(mine: number, theirs: number, edge = 0): number {
  let table = chances.get(edge);
  if (!table) {
    const total = HAND_POINTS.reduce((sum, [a, b, q]) => sum + (a === b ? q : 2 * q), 0);
    const W = Array.from({ length: TARGET + 1 }, () => new Array<number>(TARGET + 1).fill(0));
    const at = (a: number, b: number) => W[Math.min(TARGET, a)][Math.min(TARGET, b)];
    for (let a = TARGET; a >= 0; a--)
      for (let b = TARGET; b >= 0; b--) {
        if (a === TARGET || b === TARGET) W[a][b] = a === b ? 0.5 : a === TARGET ? 1 : 0;
        else
          for (const [x, y, q] of HAND_POINTS) {
            if (x === y) W[a][b] += (q / total) * at(a + x, b + y);
            else
              W[a][b] +=
                (q / total) * ((1 + edge) * at(a + x, b + y) + (1 - edge) * at(a + y, b + x));
          }
      }
    table = W;
    chances.set(edge, table);
  }
  return table[Math.min(TARGET, mine)][Math.min(TARGET, theirs)];
}

/** The chance of winning the call from which accepting pays at this score, in matches. */
export function scoreBreakEven(
  mine: number,
  theirs: number,
  accepted: number,
  noAccepted: number,
  edge = 0,
): number {
  return equityBreakEven(
    matchChance(mine + accepted, theirs, edge),
    matchChance(mine, theirs + accepted, edge),
    matchChance(mine, theirs + noAccepted, edge),
  );
}
