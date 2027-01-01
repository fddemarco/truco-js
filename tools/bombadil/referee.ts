/**
 * A second referee for truco. It reads what the engine logged (`window.__trucoLogs`), plays each
 * mano again by docs/reglamento-truco.md, and says where the two disagree. It is written from the
 * reglamento and not from backend/app/truco, so a mistake there isn't copied here.
 *
 * Every mode: who deals, when a mano is a pica-pica, and that a card comes out once a mano. Strict:
 * also whose turn it is, who may answer and raise, who wins, and every point, in the reglamento and
 * in the other versions of docs/truco-variants.md. Who wins an envido or a flor needs the cards
 * dealt: `games.py` adds them to the log (`hands`), which the page doesn't have.
 */
export interface Entry {
  event: string;
  fields: Record<string, string | number | boolean | null | undefined>;
}
/** The table's rules. `scoring` is the app's (`lib/scoring.ts`); docs/truco-variants.md says what
 * each variant does, and `versions.json` has the five versions made of them. */
export type Rules = {
  players: 2 | 4 | 6;
  strict: boolean;
  target: number;
  /** No pica-pica manos. */
  redondas: boolean;
  scoring: Scoring;
};
export type Scoring = {
  target?: number;
  falta?: string;
  flor?: boolean;
  early_mazo?: number;
  pica_pica?: string;
  chains?: { chain: string[]; quiero: number; no_quiero: number | null }[];
};

const teamOf = (seat: number) => seat % 2;
const list = (value: unknown) => JSON.parse(String(value)) as never;

/** Anexo A: the higher, the better. */
function rank(card: string): number {
  const [number, , suit] = card.split(" ");
  const bravas: Record<string, number> = { "1 espadas": 14, "1 bastos": 13, "7 espadas": 12, "7 oros": 11 }; // prettier-ignore
  const common = [0, 8, 9, 10, 1, 2, 3, 4, 0, 0, 5, 6, 7]; // by number
  return bravas[`${number} ${suit}`] ?? common[Number(number)];
}

/** A card's number for the envido, and its suit (11.1). */
function forEnvido(card: string): [number, string] {
  const [number, , suit] = card.split(" ");
  return [Number(number) > 7 ? 0 : Number(number), suit];
}
/** The best `n` cards of one suit, added up; null without that many. */
function best(cards: string[], n: number): number | null {
  const sums = ["espadas", "bastos", "oros", "copas"].flatMap((suit) => {
    const same = cards.map(forEnvido).filter((c) => c[1] === suit);
    const values = same.map((c) => c[0]).sort((a, b) => b - a);
    return values.length < n ? [] : [values.slice(0, n).reduce((a, b) => a + b, 0)];
  });
  return sums.length ? Math.max(...sums) : null;
}
/** 11.1 */
function tanto(cards: string[]): number {
  const pair = best(cards, 2);
  return pair === null ? best(cards, 1)! : 20 + pair;
}
/** Three of one suit, at a table with flor. */
function flor(cards: string[]): number | null {
  const three = best(cards, 3);
  return three === null ? null : 20 + three;
}

const LADDER = ["truco", "retruco", "vale_cuatro"];
const FLOR = ["flor", "contraflor", "contraflor_al_resto"];
/** Anexo B: the only ways the envido goes up. */
const CHAIN = /^(envido )?(envido )?(real_envido )?(falta_envido )?$/;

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
  private played = new Set<number>();
  private cantos: string[] = [];
  private envidoBy: number | null = null; // who sang the last one, while it waits
  private envidoDone = false;
  private level = 0; // the truco querido: 0 none
  private holder: number | null = null; // the team that quiso it, which may raise (12.1)
  private sung: { level: number; seat: number } | null = null;
  private flores = new Set<number>(); // who sang one
  private florCalls: string[] = [];
  private florBy = 0;
  private florAnswer: string | null = null;
  private florSettled = false; // two teams' flores met: no more are sung

  private order: number[];
  private duelo: boolean;
  private rules: Rules;
  private scores: number[];
  private cards: string[][] | null;

  // Written out: Node runs this file by only taking its types away.
  constructor(
    order: number[],
    duelo: boolean,
    rules: Rules,
    scores: number[],
    cards: string[][] | null,
  ) {
    [this.order, this.duelo, this.rules, this.scores] = [order, duelo, rules, scores];
    this.cards = cards;
    this.active = [...order];
    this.leader = order[0];
  }

  /** The seats from `seat` to its right, still in the mano. */
  private from(seat: number): number[] {
    const at = this.order.indexOf(seat);
    return this.order
      .map((_, i) => this.order[(at + i) % this.order.length])
      .filter((s) => this.active.includes(s));
  }
  /** Who has to play now (7.1, 7.4). */
  private next(): number | undefined {
    return this.from(this.leader).find((s) => !this.ronda.some((p) => p.seat === s));
  }
  /** Who answers `seat`: the first rival to its right (10.1, strict). */
  private answers(seat: number): number | undefined {
    return this.from(seat).find((s) => teamOf(s) !== teamOf(seat));
  }

  private finish(team: number, points: number) {
    this.points[team] += points;
    this.over = true;
  }
  /** Whether `team` has just won the partido (11.10, 15.1). Not in a duelo by difference. */
  private wins(team: number, points: number): boolean {
    if (this.duelo && this.rules.scoring.pica_pica === "diferencia") return false;
    return this.scores[team] + points >= this.rules.target;
  }

  private closeRonda() {
    if (!this.ronda.length || this.next() !== undefined) return;
    const highest = Math.max(...this.ronda.map((p) => rank(p.card)));
    const top = this.ronda.filter((p) => rank(p.card) === highest);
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

  /** What a falta envido gives `team` (11.9, 15.8, and the table's `falta`). */
  private falta(team: number): number {
    if (this.duelo) return 6;
    const { target, scoring } = this.rules;
    const scores = this.scores.map((n, t) => n + this.points[t]);
    const ahead = Math.max(...scores);
    const decides =
      scoring.falta === "partido" ||
      ((scoring.falta ?? "reglamento") === "reglamento" && ahead <= Math.floor(target / 2));
    return target - (decides ? scores[team] : ahead);
  }
  /** Anexo B, without the falta; where it doesn't add up, the highest canto. */
  private sum(calls: string[]): number {
    const envidos = 2 * calls.filter((c) => c === "envido").length;
    const real = calls.includes("real_envido") ? 3 : 0;
    return this.rules.scoring.chains?.length ? Math.max(envidos, real) : envidos + real;
  }
  private envido(accepted: boolean, team: number): number {
    if (!accepted) return Math.max(1, this.sum(this.cantos.slice(0, -1)));
    return this.cantos.at(-1) === "falta_envido" ? this.falta(team) : this.sum(this.cantos);
  }
  /** Who has the most of `value`, the closest to the mano in a tie (11.6). */
  private most(value: (cards: string[]) => number | null): number {
    const of = (s: number) => value(this.cards![s]) ?? -1;
    return this.active.reduce((a, b) => (of(b) > of(a) ? b : a));
  }

  /** Who wins the envido: from the mano on, round and round, each says theirs only if it beats the
   * rivals' best, and keeps quiet while their team is ahead (11.4). */
  private says(): number {
    const value = (s: number) => tanto(this.cards![s]);
    // In a tie, who is closer to the mano (11.6).
    const beats = (a: number, b: number) =>
      value(a) - value(b) || this.active.indexOf(b) - this.active.indexOf(a);
    let ahead = this.active[0];
    for (let quiet = 0, at = 1; quiet < this.active.length; at++) {
      const s = this.active[at % this.active.length];
      const says = teamOf(s) !== teamOf(ahead) && beats(s, ahead) > 0;
      [ahead, quiet] = says ? [s, 0] : [ahead, quiet + 1];
    }
    return ahead;
  }

  private leave(seats: number[]) {
    this.active = this.active.filter((s) => !seats.includes(s));
    const team = teamOf(seats[0]);
    if (this.active.some((s) => teamOf(s) === team)) return this.closeRonda();
    if (this.over) return;
    const nothing = !this.cantos.length && !this.sung && !this.level && !this.flores.size;
    const early = nothing && !this.order.some((s) => teamOf(s) === team && this.played.has(s));
    // 8.5: nobody is left to answer, so it is a no quiero to the truco, if it waits for one.
    const refused = this.sung && teamOf(this.sung.seat) !== team;
    const due = refused ? this.sung!.level : this.level + 1;
    this.finish(1 - team, early ? (this.rules.scoring.early_mazo ?? 1) : due);
  }

  /** What a move breaks, if anything. */
  move(seat: number, kind: string, card: string | null): string | null {
    if (this.over) return `seat ${seat} moved (${kind}) in a mano that was over (7.6)`;
    if (this.florCalls.length) return this.answerFlor(seat, kind);
    if (kind === "flor") return this.singFlor(seat);
    const waits = this.envidoBy ?? this.sung?.seat ?? null;
    const turn = waits === null ? this.next() : this.answers(waits);
    const late = turn === seat ? null : `seat ${seat} (${kind}), and it was seat ${turn}'s turn (7.1, 10.1)`; // prettier-ignore
    return this.apply(seat, kind, card, waits !== null) ?? late;
  }

  private apply(seat: number, kind: string, card: string | null, waits: boolean): string | null {
    if (this.owesFlor(seat)) return `seat ${seat} (${kind}) had a flor to sing first`;
    if (kind === "jugar") {
      const hand = this.cards?.[seat];
      this.ronda.push({ seat, card: card! });
      this.played.add(seat);
      this.closeRonda();
      if (waits) return `seat ${seat} played with a canto to answer (13.2)`;
      return !hand || hand.includes(card!) ? null : `seat ${seat} didn't have the ${card} (5.5)`;
    }
    if (kind.endsWith("envido")) {
      this.cantos.push(kind);
      this.envidoBy = seat;
      this.envidoSinger = teamOf(seat);
      if (!CHAIN.test(this.cantos.join(" ") + " ")) return `${this.cantos} isn't a chain (Anexo B)`;
      if (this.flores.size) return `${kind} sung after a flor`;
      if (this.envidoDone) return `${kind} sung after the envido was over (11.2)`;
      return this.results.length || this.level ? `${kind} sung too late (11.2)` : null;
    }
    if (LADDER.includes(kind)) {
      const level = LADDER.indexOf(kind) + 1;
      if (this.sung) [this.level, this.holder] = [this.sung.level, teamOf(seat)]; // raising is a quiero (12.1)
      const wrong = this.level > 0 && this.holder !== teamOf(seat);
      this.sung = { level, seat };
      if (wrong) return `seat ${seat} sang ${kind}, which was the others' to raise (12.1)`;
      return level === this.level + 1 ? null : `${kind} sung over level ${this.level} (12.1)`;
    }
    if (kind === "quiero" || kind === "no_quiero") {
      if (this.envidoBy !== null) {
        this.envidoBy = null; // scored when it is resolved (13.6)
        this.envidoDone = true;
      } else if (!this.sung) return `seat ${seat} answered ${kind} with nothing sung (10.4)`;
      else if (kind === "no_quiero") this.finish(teamOf(this.sung.seat), this.sung.level);
      else {
        [this.level, this.holder] = [this.sung.level, teamOf(seat)];
        this.sung = null;
      }
    } else if (kind === "me_voy_al_mazo") this.leave([seat]);
    else if (kind === "nos_vamos_al_mazo")
      this.leave(this.order.filter((s) => teamOf(s) === teamOf(seat)));
    return null;
  }

  // --- flor (docs/truco-variants.md) ---------------------------------------------------------

  private owesFlor(seat: number): boolean {
    if (!this.rules.scoring.flor || !this.cards || this.florSettled) return false;
    return !this.played.has(seat) && !this.flores.has(seat) && flor(this.cards[seat]) !== null;
  }
  private singFlor(seat: number): string | null {
    // It voids the envido of the mano, even one already sung.
    [this.cantos, this.envidoBy] = [[], null];
    const again = this.flores.has(seat);
    this.flores.add(seat);
    [this.florCalls, this.florBy, this.florAnswer] = [["flor"], seat, null];
    if (!this.rules.scoring.flor) return "a flor at a table without it";
    if (again || this.florSettled) return `seat ${seat} sang a flor that was no longer in play`;
    return !this.cards || flor(this.cards[seat]) !== null ? null : `seat ${seat} had no flor`;
  }
  private answerFlor(seat: number, kind: string): string | null {
    if (teamOf(seat) === teamOf(this.florBy)) return `seat ${seat} answered its own team's flor`;
    if (FLOR.includes(kind)) {
      if (FLOR.indexOf(kind) <= FLOR.indexOf(this.florCalls.at(-1)!)) return `${kind} didn't raise`;
      this.florCalls.push(kind);
      this.florBy = seat;
      return !this.cards || flor(this.cards[seat]) !== null ? null : `seat ${seat} had no flor`;
    }
    this.florAnswer = kind;
    if (kind === "quiero" && this.florCalls.length === 1) return "a flor can't be querida";
    return kind.endsWith("quiero") ? null : `seat ${seat} (${kind}) had a flor to answer`;
  }
  /** The flor the engine has just scored. */
  florResolved(calls: string[], accepted: boolean, team: number, points: number): string | null {
    const sung = this.florCalls;
    const answered = this.florAnswer !== null;
    const holders = this.cards && this.active.filter((s) => flor(this.cards![s]) !== null);
    let due: number | null = answered ? (sung.length > 2 ? 6 : 4) : 3;
    if (accepted) due = sung.at(-1) === "contraflor" ? 6 : holders && this.falta(team) + 3 * holders.length; // prettier-ignore
    const winner = accepted ? (this.cards ? teamOf(this.most(flor)) : team) : teamOf(this.florBy);
    const rival = holders?.some((s) => teamOf(s) !== teamOf(this.florBy));
    this.points[team] += points;
    if (this.wins(team, this.points[team])) this.over = true;
    this.florCalls = [];
    if (answered) this.florSettled = true;
    if (calls.join() !== sung.join()) return `flor ${calls} scored, ${sung} sung`;
    if (!answered && rival) return "a flor was paid before the rival's answered it";
    if (team !== winner) return `the flor went to team ${team}, not ${winner}`;
    return due === null || due === points ? null : `${calls} gave ${points}, not ${due} (flor)`;
  }

  /** The envido the engine has just scored. */
  resolved(
    calls: string[],
    accepted: boolean,
    team: number,
    points: number,
    by: number | null,
  ): string | null {
    const due = this.envido(accepted, team);
    const singer = this.envidoSinger;
    const winner = accepted && this.cards ? this.says() : null;
    this.points[team] += points;
    // 11.10: an envido that reaches the target ends the partido.
    // A mazo that was its no quiero has already given the truco, which then doesn't count.
    if (this.wins(team, points)) {
      this.over = true;
      this.points = [0, 0];
      this.points[team] = points;
    }
    if (calls.join() !== this.cantos.join()) return `envido ${calls} scored, ${this.cantos} sung`;
    if (!accepted && team !== singer) return `a refused envido went to who refused it`;
    if (winner !== null && winner !== by) return `seat ${by} won the envido, and seat ${winner} had it (11.6)`; // prettier-ignore
    return due === points ? null : `${calls} ${accepted ? "" : "no "}querido gave ${points}, not ${due} (Anexo B)`; // prettier-ignore
  }
  private envidoSinger = 0;
}

interface Mano {
  number: number;
  first: number;
  pica: boolean;
  contests: Contest[];
  cards: Set<string>;
  seats: Set<number>;
  hands: string[][] | null;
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
  const given = ({ pica, contests }: Mano): number[] => {
    const all = contests.reduce((p, c) => p.map((n, t) => n + c.points[t]), [0, 0]);
    const least = pica && scoring.pica_pica === "diferencia" ? Math.min(...all) : 0;
    return all.map((n) => n - least);
  };
  /** The contest `seat` plays in: of a pica-pica, the duelo going on or the one they open. */
  const contestOf = (m: Mano, seat: number): Contest | null => {
    if (!score) return null;
    const last = m.contests.at(-1);
    if (last && (!m.pica || !last.over)) return last;
    const before = given(m).map((n, t) => n + score![t]);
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
      mano = { number, first: (at + 1) % players, pica, contests: [], cards: new Set(), seats: new Set(), hands }; // prettier-ignore
      if (dealer !== null && at !== (dealer + 1) % players) say(`seat ${at} dealt after ${dealer} (5.7)`); // prettier-ignore
      dealer = at;
      if (hands && new Set(hands.flat()).size !== 3 * players) say("the deal isn't three cards each (5.5)"); // prettier-ignore
      if (score && lastPica !== null) {
        const most = Math.max(...score);
        picas ||= most >= 5;
        const due: boolean = players > 2 && !redondas && picas && most < target - 5 && !lastPica;
        if (due !== pica) say(`a ${fields.hand_kind} mano at ${score} (15.1)`);
        if (most >= target) say(`dealt at ${score}, with the partido over (1.3)`);
      }
      lastPica = pica;
    } else if (event === "game.action" && mano) {
      const card = fields.card ? String(fields.card) : null;
      if (fields.kind === "jugar" && card) {
        if (mano.cards.has(card)) say(`the ${card} was played twice (5.1)`);
        mano.cards.add(card);
      }
      if (strict && fields.kind !== "sena")
        say(contestOf(mano, seat)?.move(seat, String(fields.kind), card) ?? null);
    } else if (/^game\.(envido|flor)_resolved$/.test(event) && mano && strict) {
      const { calls, accepted, team, points, winner_seat } = fields;
      const contest = mano.contests.at(-1);
      const result = [list(calls), !!accepted, Number(team), Number(points)] as const;
      if (event === "game.flor_resolved") say(contest?.florResolved(...result) ?? null);
      else say(contest?.resolved(...result, winner_seat == null ? null : Number(winner_seat)) ?? null); // prettier-ignore
    } else if (event === "game.mano_finished") {
      const points: number[] = list(fields.points);
      const now: number[] = list(fields.score);
      if (strict && mano && score) {
        const due = given(mano);
        if (due.join() !== points.join()) say(`gave ${points}, not ${due} (12.2)`);
        const total = score.map((n, t) => Math.min(target, n + points[t]));
        if (total.join() !== now.join()) say(`${score} and ${points} made ${now} (16.2)`);
      }
      score = now;
      mano = null;
    } else if (event === "game.finished" && strict && score) {
      if (score[Number(fields.winner)] !== target) say(`won at ${score} (1.3)`);
    }
  }
  return wrong;
}
