/**
 * A second referee for truco. It reads what the engine logged (`window.__trucoLogs`), plays each
 * mano again by docs/reglamento-truco.md, and says where the two disagree. It is written from the
 * reglamento and not from backend/app/truco, so a mistake there isn't copied here.
 *
 * Every mode: a card comes out once a mano. Strict, without flor: also who plays next (7.1 to 7.4),
 * who wins (7.6), what each canto is worth (12.2, Anexo B) and what goes on the scoreboard (1.5).
 * The envido's winner is taken from the log, which doesn't have the cards dealt.
 */
export interface Entry {
  event: string;
  fields: Record<string, string | number | boolean | null | undefined>;
}
export type Rules = {
  players: 2 | 4 | 6;
  strict: boolean;
  target: number;
};

const teamOf = (seat: number) => seat % 2;
const list = (value: unknown) => JSON.parse(String(value)) as never;

/** Anexo A: the higher, the better. */
function rank(card: string): number {
  const [number, , suit] = card.split(" ");
  const bravas: Record<string, number> = { "1 espadas": 14, "1 bastos": 13, "7 espadas": 12, "7 oros": 11 }; // prettier-ignore
  const common: Record<string, number> = {
    3: 10,
    2: 9,
    1: 8,
    12: 7,
    11: 6,
    10: 5,
    7: 4,
    6: 3,
    5: 2,
    4: 1,
  };
  return bravas[`${number} ${suit}`] ?? common[number] ?? 0;
}

/** Anexo B, without the falta. */
const sum = (calls: string[]) =>
  calls.reduce((n, c) => n + ({ envido: 2, real_envido: 3 }[c] ?? 0), 0);
const LADDER = ["truco", "retruco", "vale_cuatro"];

interface Play {
  seat: number;
  card: string;
}

/** A mano redonda, or one duelo of a pica-pica (15). */
class Contest {
  points = [0, 0];
  over = false;
  private active: number[];
  private leader: number;
  private ronda: Play[] = [];
  private results: (number | null)[] = [];
  private cantos: string[] = [];
  private envidoBy = 0;
  private level = 0; // the truco querido: 0 none
  private sung: { level: number; team: number } | null = null;

  private order: number[];
  private duelo: boolean;
  private rules: Rules;
  private scores: number[];
  private envidoOpen = false;

  // Written out: Node runs this file by only taking its types away.
  constructor(order: number[], duelo: boolean, rules: Rules, scores: number[]) {
    [this.order, this.duelo, this.rules, this.scores] = [order, duelo, rules, scores];
    this.active = [...order];
    this.leader = order[0];
  }

  /** From `seat`, who is next to the right and still has to play this ronda (7.1, 7.4). */
  private next(): number | undefined {
    const at = this.order.indexOf(this.leader);
    return this.order
      .map((_, i) => this.order[(at + i) % this.order.length])
      .find((s) => this.active.includes(s) && !this.ronda.some((p) => p.seat === s));
  }

  private finish(team: number, points: number) {
    this.points[team] += points;
    this.over = true;
  }

  private closeRonda() {
    if (!this.ronda.length || this.next() !== undefined) return;
    const best = Math.max(...this.ronda.map((p) => rank(p.card)));
    const top = this.ronda.filter((p) => rank(p.card) === best);
    const parda = new Set(top.map((p) => teamOf(p.seat))).size > 1;
    this.results.push(parda ? null : teamOf(top[0].seat));
    this.leader = parda ? this.order[0] : top[0].seat;
    this.ronda = [];
    const winner = this.winner();
    if (winner !== null) this.finish(winner, this.level + 1);
  }

  /** 7.6 */
  private winner(): number | null {
    const [first, second, third] = this.results;
    const n = this.results.length;
    if (n < 2) return null;
    if (first === null && second !== null) return second;
    if (first !== null && (second === null || second === first)) return first;
    if (n < 3) return null;
    return third ?? first ?? teamOf(this.order[0]);
  }

  /** What the envido gives (Anexo B, 11.9, 15.8). */
  private envido(accepted: boolean, team: number): number {
    const { target } = this.rules;
    if (!accepted) return Math.max(1, sum(this.cantos.slice(0, -1)));
    if (this.cantos.at(-1) !== "falta_envido") return sum(this.cantos);
    if (this.duelo) return 6;
    const ahead = Math.max(...this.scores);
    return target - (ahead <= Math.floor(target / 2) ? this.scores[team] : ahead);
  }

  private leave(seats: number[]) {
    this.active = this.active.filter((s) => !seats.includes(s));
    const team = teamOf(seats[0]);
    if (this.active.some((s) => teamOf(s) === team)) return this.closeRonda();
    // 8.5: nobody is left to answer, so it is a no quiero. The truco no querido is worth the
    // level before it, which is the one querido.
    if (!this.over)
      this.finish(1 - team, Math.max(1, this.sung ? this.sung.level : this.level + 1));
  }

  /** What a move breaks, if anything. */
  move(seat: number, kind: string, card: string | null): string | null {
    if (this.over) return `seat ${seat} moved (${kind}) in a mano that was over (7.6)`;
    if (kind === "jugar") {
      const turn = this.next();
      this.ronda.push({ seat, card: card! });
      this.closeRonda();
      return turn === seat ? null : `seat ${seat} played, and it was seat ${turn}'s turn (7.1)`;
    }
    if (kind.endsWith("envido")) {
      this.cantos.push(kind);
      this.envidoBy = teamOf(seat);
      this.envidoOpen = true;
    } else if (LADDER.includes(kind)) {
      const level = LADDER.indexOf(kind) + 1;
      if (this.sung) this.level = this.sung.level; // raising is a quiero (12.1)
      this.sung = { level, team: teamOf(seat) };
      if (level !== this.level + 1) return `${kind} sung over level ${this.level} (12.1)`;
    } else if (kind === "quiero" || kind === "no_quiero") {
      if (this.envidoOpen)
        this.envidoOpen = false; // scored when it is resolved (13.6)
      else if (!this.sung) return `seat ${seat} answered ${kind} with nothing sung (10.4)`;
      else if (kind === "no_quiero") this.finish(this.sung.team, this.sung.level);
      else {
        this.level = this.sung.level;
        this.sung = null;
      }
    } else if (kind === "me_voy_al_mazo") this.leave([seat]);
    else if (kind === "nos_vamos_al_mazo")
      this.leave(this.order.filter((s) => teamOf(s) === teamOf(seat)));
    return null;
  }

  /** The envido the engine has just scored. */
  resolved(calls: string[], accepted: boolean, team: number, points: number): string | null {
    const due = this.envido(accepted, team);
    this.points[team] += points;
    // 11.10: an envido that reaches the target ends the partido.
    // A mazo that was its no quiero has already given the truco, which then doesn't count.
    if (this.scores[team] + points >= this.rules.target) {
      this.over = true;
      this.points = [0, 0];
      this.points[team] = points;
    }
    if (calls.join() !== this.cantos.join()) return `envido ${calls} scored, ${this.cantos} sung`;
    if (!accepted && team !== this.envidoBy) return `a refused envido went to who refused it`;
    return due === points ? null : `${calls} ${accepted ? "" : "no "}querido gave ${points}, not ${due} (Anexo B)`; // prettier-ignore
  }
}

/** Where a game's log and the reglamento disagree. Empty: nowhere. */
export function judge(entries: readonly Entry[], rules: Rules): string[] {
  const { players, strict, target } = rules;
  const wrong: string[] = [];
  let score: number[] | null = null; // null: the log starts in the middle of the partido
  let mano: { number: number; first: number; pica: boolean; contests: Contest[]; cards: Set<string>; seats: Set<number> } | null = null; // prettier-ignore
  const say = (what: string | null) => what && wrong.push(`mano ${mano?.number}: ${what}`);

  /** The contest `seat` plays in: of a pica-pica, the duelo going on or the one they open. */
  const contestOf = (seat: number): Contest | null => {
    if (!mano || !score) return null;
    const last = mano.contests.at(-1);
    if (last && (!mano.pica || !last.over)) return last;
    const from = Array.from({ length: players }, (_, i) => (mano!.first + i) % players);
    const before = mano.contests.reduce((p, c) => p.map((n, t) => n + c.points[t]), score);
    let order = from;
    if (mano.pica) {
      const opens = from.find((s) => !mano!.seats.has(s)) ?? seat;
      // 3.5: who has the same number
      order = [opens, players === 6 ? (opens + 3) % 6 : 3 - opens];
      order.forEach((s) => mano!.seats.add(s));
    }
    mano.contests.push(new Contest(order, mano.pica, rules, before));
    return mano.contests.at(-1)!;
  };

  let dealer: number | null = null;
  for (const { event, fields } of entries) {
    if (fields.source !== "engine") continue;
    if (event === "game.dealt") {
      const at = Number(fields.dealer);
      const number = Number(fields.hand_number);
      if (number === 1) [score, dealer] = [[0, 0], null];
      mano = { number, first: (at + 1) % players, pica: players > 2 && fields.hand_kind === "pica_pica", contests: [], cards: new Set(), seats: new Set() }; // prettier-ignore
      if (dealer !== null && at !== (dealer + 1) % players) say(`seat ${at} dealt after ${dealer} (5.7)`); // prettier-ignore
      dealer = at;
    } else if (event === "game.action" && mano) {
      const card = fields.card ? String(fields.card) : null;
      if (fields.kind === "jugar" && card) {
        if (mano.cards.has(card)) say(`the ${card} was played twice (5.1)`);
        mano.cards.add(card);
      }
      if (strict && fields.kind !== "sena")
        say(contestOf(Number(fields.seat))?.move(Number(fields.seat), String(fields.kind), card) ?? null); // prettier-ignore
    } else if (event === "game.envido_resolved" && mano && strict) {
      const { calls, accepted, team, points } = fields;
      say(mano.contests.at(-1)?.resolved(list(calls), !!accepted, Number(team), Number(points)) ?? null); // prettier-ignore
    } else if (event === "game.mano_finished") {
      const points: number[] = list(fields.points);
      const now: number[] = list(fields.score);
      if (strict && mano && score) {
        const due = mano.contests.reduce((p, c) => p.map((n, t) => n + c.points[t]), [0, 0]);
        if (due.join() !== points.join()) say(`gave ${points}, not ${due} (12.2)`);
        const total = score.map((n, t) => Math.min(target, n + points[t]));
        if (total.join() !== now.join()) say(`${score} and ${points} made ${now} (16.2)`);
      }
      score = now;
      mano = null;
    }
  }
  return wrong;
}
