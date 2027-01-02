import { Contest, given, type Rules } from "./contest.ts";
import { LiveHand } from "./live.ts";

/**
 * A second referee for truco. It reads what the engine logged (`window.__trucoLogs`), plays each
 * hand again by docs/rulebook-truco.md, and says where the two disagree. It is written from the
 * rulebook and not from backend/app/truco, so a mistake there isn't copied here.
 *
 * Every mode: who deals, when a hand is a pica-pica, that a card comes out once a hand, whose turn it is, who may answer and raise, who wins, and every point, in the rulebook and
 * in the other versions of docs/truco-variants.md. What only the interactive has is in `live.ts`. Who wins an envido or a flor needs the cards
 * dealt: `games.py` adds them to the log (`hands`), which the page doesn't have.
 */
export interface Entry {
  event: string;
  fields: Record<string, string | number | boolean | null | undefined>;
}
export type { Rules, Scoring } from "./contest.ts";

const list = (value: unknown) => JSON.parse(String(value)) as never;

interface Hand {
  number: number;
  first: number;
  spade: boolean;
  contests: Contest[];
  cards: Set<string>;
  seats: Set<number>;
  hands: string[][] | null;
  live: LiveHand | null; // interactive
}

/** Where a game's log and the rulebook disagree. Empty: nowhere. */
export function judge(entries: readonly Entry[], rules: Rules): string[] {
  const { players, strict, target, fullTables, scoring } = rules;
  const wrong: string[] = [];
  let score: number[] | null = null; // null: the log starts in the middle of the match
  let opener: Hand | null = null;
  let number = 0;
  const say = (what: string | null) => what && wrong.push(`hand ${number}: ${what}`);

  /** A hand's points: in a pica-pica, its duels', or only the difference between them. */
  const due = (m: Hand): number[] =>
    given(m.live?.contests ?? m.contests, m.spade && scoring.pica_pica === "difference");
  /** The contest `seat` plays in: of a pica-pica, the duel going on or the one they open. */
  const contestOf = (m: Hand, seat: number): Contest | null => {
    if (!score) return null;
    const last = m.contests.at(-1);
    if (last && (!m.spade || !last.over)) return last;
    const before = due(m).map((n, t) => n + score![t]);
    let order = Array.from({ length: players }, (_, i) => (m.first + i) % players);
    if (m.spade) {
      const opens = order.find((s) => !m.seats.has(s)) ?? seat;
      // 15.2: the rival with the same number
      order = [opens, players === 6 ? (opens + 3) % 6 : 3 - opens];
      order.forEach((s) => m.seats.add(s));
    }
    const contest = new Contest(order, m.spade, rules, before, m.hands);
    m.contests.push(contest);
    return contest;
  };

  let dealer: number | null = null;
  let picas = false; // somebody got to 5
  let ended = false; // the hand, but not its claims
  const warnings = [0, 0]; // 19.2
  const total = (m: Hand) => m.live!.before.map((n, t) => Math.min(target, n + due(m)[t]));
  let lastPica: boolean | null = null; // null: the log hasn't the last hand's deal
  for (const { event, fields } of entries) {
    if (fields.source !== "engine") continue;
    const seat = Number(fields.seat);
    if (event === "game.dealt") {
      const at = Number(fields.dealer);
      number = Number(fields.hand_number);
      if (number === 1) [score, dealer, picas, lastPica] = [[0, 0], null, false, false];
      const spade = players > 2 && fields.hand_kind === "pica_pica";
      const hands = fields.hands ? (list(fields.hands) as string[][]) : null;
      const live = null;
      opener = { number, first: (at + 1) % players, spade, contests: [], cards: new Set(), seats: new Set(), hands, live }; // prettier-ignore
      if (dealer !== null && at !== (dealer + 1) % players) say(`seat ${at} dealt after ${dealer} (5.7)`); // prettier-ignore
      dealer = at;
      if (hands && new Set(hands.flat()).size !== 3 * players) say("the deal isn't three cards each (5.5)"); // prettier-ignore
      if (score && lastPica !== null) {
        const most = Math.max(...score);
        picas ||= most >= 5;
        const must: boolean = players > 2 && !fullTables && picas && most < target - 5 && !lastPica;
        if (must !== spade) say(`a ${fields.hand_kind} hand at ${score} (15.1)`);
        if (most >= target) say(`dealt at ${score}, with the match over (1.3)`);
      }
      lastPica = spade;
      if (!strict && score) {
        const order = Array.from({ length: players }, (_, i) => (opener!.first + i) % players);
        opener.live = new LiveHand(order, spade, rules, score, hands);
      }
      ended = false;
    } else if (event === "game.action" && opener) {
      const card = fields.card ? String(fields.card) : null;
      if (fields.kind === "play" && card) {
        if (opener.cards.has(card)) say(`the ${card} was played twice (5.1)`);
        opener.cards.add(card);
      }
      if (opener.live) say(opener.live.action(seat, String(fields.kind), card, Number(fields.number)));
      if (strict && fields.kind !== "signal")
        say(contestOf(opener, seat)?.move(seat, String(fields.kind), card) ?? null);
    } else if (/^game\.(envido|flor)_resolved$/.test(event) && opener && (strict || opener.live)) {
      const { calls, accepted, team, points, winner_seat } = fields;
      const contest = opener.live ? opener.live.current : opener.contests.at(-1);
      const result = [list(calls), !!accepted, Number(team), Number(points)] as const;
      if (event === "game.flor_resolved") say(contest?.florResolved(...result) ?? null);
      else say(contest?.resolved(...result, winner_seat == null ? null : Number(winner_seat)) ?? null); // prettier-ignore
      opener.live?.settle();
    } else if (event === "game.signal" && opener?.live) say(opener.live.signal(seat));
    else if (event === "game.interference" && opener?.live) {
      warnings[Number(fields.team)]++;
      say(opener.live.interference(seat, Number(fields.team)));
    } else if (event === "game.claim" && opener?.live) {
      say(opener.live.claim(seat, !!fields.upheld));
      // 11.7, 16.8: after the hand it changes the scoreboard, and even who won.
      if (ended) {
        score = total(opener);
        const now = String(list(fields.score_after));
        if (score.join() !== now) say(`a claim left it at ${now}, not ${score} (11.7)`);
      }
    } else if (event === "game.hand_finished") {
      const points: number[] = list(fields.points);
      const now: number[] = list(fields.score);
      if (opener && score && (strict || opener.live)) {
        if (opener.live && !opener.live.over) say("it ended, and it wasn't over (7.6)");
        if (due(opener).join() !== points.join()) say(`gave ${points}, not ${due(opener)} (12.2)`);
        const sum = score.map((n, t) => Math.min(target, n + points[t]));
        if (sum.join() !== now.join()) say(`${score} and ${points} made ${now} (16.2)`);
      }
      score = now;
      ended = true;
      if (strict) opener = null; // interactive: until the next deal there are claims
    } else if (event === "game.finished" && score) {
      const lost = warnings.findIndex((n) => n >= 2);
      if (fields.result === "penalty") {
        if (lost !== 1 - Number(fields.winner)) say(`lost by ${warnings} warnings (19.2)`);
      } else if (score[Number(fields.winner)] !== target) say(`won at ${score} (1.3)`);
    }
  }
  return wrong;
}
