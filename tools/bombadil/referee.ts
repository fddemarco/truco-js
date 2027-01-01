import { Contest, given, type Rules } from "./contest.ts";
import { LiveMano } from "./live.ts";

/**
 * A second referee for truco. It reads what the engine logged (`window.__trucoLogs`), plays each
 * mano again by docs/reglamento-truco.md, and says where the two disagree. It is written from the
 * reglamento and not from backend/app/truco, so a mistake there isn't copied here.
 *
 * Every mode: who deals, when a mano is a pica-pica, that a card comes out once a mano, whose turn it is, who may answer and raise, who wins, and every point, in the reglamento and
 * in the other versions of docs/truco-variants.md. What only the interactive has is in `live.ts`. Who wins an envido or a flor needs the cards
 * dealt: `games.py` adds them to the log (`hands`), which the page doesn't have.
 */
export interface Entry {
  event: string;
  fields: Record<string, string | number | boolean | null | undefined>;
}
export type { Rules, Scoring } from "./contest.ts";

const list = (value: unknown) => JSON.parse(String(value)) as never;

interface Mano {
  number: number;
  first: number;
  pica: boolean;
  contests: Contest[];
  cards: Set<string>;
  seats: Set<number>;
  hands: string[][] | null;
  live: LiveMano | null; // interactive
}

/** Where a game's log and the reglamento disagree. Empty: nowhere. */
export function judge(entries: readonly Entry[], rules: Rules): string[] {
  const { players, strict, target, redondas, scoring } = rules;
  const wrong: string[] = [];
  let score: number[] | null = null; // null: the log starts in the middle of the partido
  let mano: Mano | null = null;
  let number = 0;
  const say = (what: string | null) => what && wrong.push(`mano ${number}: ${what}`);

  /** A mano's points: in a pica-pica, its duelos', or only the difference between them. */
  const due = (m: Mano): number[] =>
    given(m.live?.contests ?? m.contests, m.pica && scoring.pica_pica === "diferencia");
  /** The contest `seat` plays in: of a pica-pica, the duelo going on or the one they open. */
  const contestOf = (m: Mano, seat: number): Contest | null => {
    if (!score) return null;
    const last = m.contests.at(-1);
    if (last && (!m.pica || !last.over)) return last;
    const before = due(m).map((n, t) => n + score![t]);
    let order = Array.from({ length: players }, (_, i) => (m.first + i) % players);
    if (m.pica) {
      const opens = order.find((s) => !m.seats.has(s)) ?? seat;
      // 15.2: the rival with the same number
      order = [opens, players === 6 ? (opens + 3) % 6 : 3 - opens];
      order.forEach((s) => m.seats.add(s));
    }
    const contest = new Contest(order, m.pica, rules, before, m.hands);
    m.contests.push(contest);
    return contest;
  };

  let dealer: number | null = null;
  let picas = false; // somebody got to 5
  let ended = false; // the mano, but not its reclamos
  const warnings = [0, 0]; // 19.2
  const total = (m: Mano) => m.live!.before.map((n, t) => Math.min(target, n + due(m)[t]));
  let lastPica: boolean | null = null; // null: the log hasn't the last mano's deal
  for (const { event, fields } of entries) {
    if (fields.source !== "engine") continue;
    const seat = Number(fields.seat);
    if (event === "game.dealt") {
      const at = Number(fields.dealer);
      number = Number(fields.hand_number);
      if (number === 1) [score, dealer, picas, lastPica] = [[0, 0], null, false, false];
      const pica = players > 2 && fields.hand_kind === "pica_pica";
      const hands = fields.hands ? (list(fields.hands) as string[][]) : null;
      const live = null;
      mano = { number, first: (at + 1) % players, pica, contests: [], cards: new Set(), seats: new Set(), hands, live }; // prettier-ignore
      if (dealer !== null && at !== (dealer + 1) % players) say(`seat ${at} dealt after ${dealer} (5.7)`); // prettier-ignore
      dealer = at;
      if (hands && new Set(hands.flat()).size !== 3 * players) say("the deal isn't three cards each (5.5)"); // prettier-ignore
      if (score && lastPica !== null) {
        const most = Math.max(...score);
        picas ||= most >= 5;
        const must: boolean = players > 2 && !redondas && picas && most < target - 5 && !lastPica;
        if (must !== pica) say(`a ${fields.hand_kind} mano at ${score} (15.1)`);
        if (most >= target) say(`dealt at ${score}, with the partido over (1.3)`);
      }
      lastPica = pica;
      if (!strict && score) {
        const order = Array.from({ length: players }, (_, i) => (mano!.first + i) % players);
        mano.live = new LiveMano(order, pica, rules, score, hands);
      }
      ended = false;
    } else if (event === "game.action" && mano) {
      const card = fields.card ? String(fields.card) : null;
      if (fields.kind === "jugar" && card) {
        if (mano.cards.has(card)) say(`the ${card} was played twice (5.1)`);
        mano.cards.add(card);
      }
      if (mano.live) say(mano.live.action(seat, String(fields.kind), card, Number(fields.number)));
      if (strict && fields.kind !== "sena")
        say(contestOf(mano, seat)?.move(seat, String(fields.kind), card) ?? null);
    } else if (/^game\.(envido|flor)_resolved$/.test(event) && mano && (strict || mano.live)) {
      const { calls, accepted, team, points, winner_seat } = fields;
      const contest = mano.live ? mano.live.current : mano.contests.at(-1);
      const result = [list(calls), !!accepted, Number(team), Number(points)] as const;
      if (event === "game.flor_resolved") say(contest?.florResolved(...result) ?? null);
      else say(contest?.resolved(...result, winner_seat == null ? null : Number(winner_seat)) ?? null); // prettier-ignore
      mano.live?.settle();
    } else if (event === "game.sena" && mano?.live) say(mano.live.sena(seat));
    else if (event === "game.interference" && mano?.live) {
      warnings[Number(fields.team)]++;
      say(mano.live.interference(seat, Number(fields.team)));
    } else if (event === "game.reclamo" && mano?.live) {
      say(mano.live.reclamo(seat, !!fields.upheld));
      // 11.7, 16.8: after the mano it changes the scoreboard, and even who won.
      if (ended) {
        score = total(mano);
        const now = String(list(fields.score_after));
        if (score.join() !== now) say(`a reclamo left it at ${now}, not ${score} (11.7)`);
      }
    } else if (event === "game.mano_finished") {
      const points: number[] = list(fields.points);
      const now: number[] = list(fields.score);
      if (mano && score && (strict || mano.live)) {
        if (mano.live && !mano.live.over) say("it ended, and it wasn't over (7.6)");
        if (due(mano).join() !== points.join()) say(`gave ${points}, not ${due(mano)} (12.2)`);
        const sum = score.map((n, t) => Math.min(target, n + points[t]));
        if (sum.join() !== now.join()) say(`${score} and ${points} made ${now} (16.2)`);
      }
      score = now;
      ended = true;
      if (strict) mano = null; // interactive: until the next deal there are reclamos
    } else if (event === "game.finished" && score) {
      const lost = warnings.findIndex((n) => n >= 2);
      if (fields.result === "sancion") {
        if (lost !== 1 - Number(fields.winner)) say(`lost by ${warnings} warnings (19.2)`);
      } else if (score[Number(fields.winner)] !== target) say(`won at ${score} (1.3)`);
    }
  }
  return wrong;
}
