/**
 * What `referee.ts` checks of the interactive mode, where the table decides and the engine is the
 * referee: cantos out of turn (13) or sung wrong (12.3), pardons (10.3), tantos that may be a lie
 * (11.4), reclamos (11.7, 11.8), and who meddles in a duelo (15.6).
 */
import { Contest, forEnvido, given, LADDER, teamOf, type Rules } from "./contest.ts";

const ENVIDO = ["envido", "real_envido", "falta_envido"];
/** What starts a duelo, and closes the reclamos of the one before (15.9). */
const STARTS = ["jugar", "tapar", "me_voy_al_mazo", ...ENVIDO, ...LADDER, "flor", "contraflor", "contraflor_al_resto"]; // prettier-ignore

/** What the cantos can go back to (10.3, 12.4, 13.5). */
type Cantos = {
  cantos: string[];
  envidoBy: number | null;
  level: number;
  holder: number | null;
  sung: { level: number; seat: number } | null;
  envidoStops: boolean;
  trucoStops: boolean;
  trucoBefore: [number, number | null];
  irregular: boolean;
};

/** 11.7: the numbers these cards can show. */
function shows(cards: string[], number: number): boolean {
  const all = cards.map(forEnvido);
  return all.some(
    ([n, suit], i) =>
      n === number || all.some(([m, other], j) => j > i && other === suit && 20 + n + m === number),
  );
}

export class LiveContest extends Contest {
  private envidoStops = false; // sung in turn: nobody plays until it is answered (13.2)
  private trucoStops = false;
  private trucoBefore: [number, number | null] = [0, null];
  private irregular = false;
  private undo: { team: number; asked: boolean; state: Cantos } | null = null;
  private saying: number[] | null = null; // who may say a tanto, from the mano on
  private speaks: number | undefined;
  private said = new Map<number, number | null>();
  private bestSeat: number | null = null;
  private claimed = new Set<number>(); // teams
  private inMazo = new Set<number>();
  private shown = new Set<number>();
  private forfeited: number | null = null;
  private meddled: number | null = null; // the first team that did
  private open = false;
  /** Scored already, as far as the engine has to say. */
  waiting = false;

  has = (seat: number) => this.order.includes(seat);
  closeReclamos = () => (this.open = false);

  protected override paid(team: number): number {
    return this.forfeited ?? team;
  }
  /** All of it, what is won and what will be, is `team`'s (11.7, 15.6). */
  private forfeit(team: number) {
    const all = this.points[0] + this.points[1];
    this.forfeited = team;
    this.points = team ? [0, all] : [all, 0];
    if (this.wins(team, all)) this.over = true;
  }

  private stopped(): boolean {
    return (this.envidoBy !== null && this.envidoStops) || (!!this.sung && this.trucoStops);
  }
  /** A ronda waits for the canto that stops it. */
  protected override closeRonda() {
    if (!this.stopped()) super.closeRonda();
  }

  private state(): Cantos {
    const { envidoBy, level, holder, sung, envidoStops, trucoStops, trucoBefore, irregular } = this;
    const cantos = [...this.cantos];
    return { cantos, envidoBy, level, holder, sung, envidoStops, trucoStops, trucoBefore, irregular }; // prettier-ignore
  }
  /** The truco as it was before the last canto. */
  private unsing() {
    [this.level, this.holder] = this.trucoBefore;
    this.sung = null;
  }

  /** Somebody with a flor to sing before anything else, if it is time to. */
  private florWaits(): number | undefined {
    if (this.results.length) return undefined;
    const sung = this.envidoBy !== null || this.sung;
    const turn = this.next();
    return (sung ? this.active : turn === undefined ? [] : [turn]).find((s) => this.owesFlor(s));
  }

  act(seat: number, kind: string, card: string | null, number: number): string | null {
    if (this.over) return `seat ${seat} moved (${kind}) in a mano that was over (7.6)`;
    const asked = this.undo;
    if (!["pedir_perdon", "aceptar_perdon", "mostrar"].includes(kind)) this.undo = null;
    if (this.florCalls.length) return this.answerFlor(seat, kind);
    if (this.saying) return this.say(seat, kind, number);
    const flor = this.florWaits();
    if (kind === "flor") return this.singFlor(seat) ?? (this.cards && flor === undefined ? "a flor nobody waited for" : null); // prettier-ignore
    if (flor !== undefined) return `seat ${seat} (${kind}) before the flor of seat ${flor}`;
    if (!this.active.includes(seat)) return `seat ${seat} (${kind}) had left the mano (8.1)`;
    const wrong = this.live(seat, kind, card, asked);
    if (!this.over) this.closeRonda(); // what it waited for may have just been answered
    return wrong;
  }

  private live(
    seat: number,
    kind: string,
    card: string | null,
    asked: LiveContest["undo"],
  ): string | null {
    const team = teamOf(seat);
    const inTurn = seat === this.next();
    const waits = this.envidoBy ?? this.sung?.seat ?? null;
    const answers = waits !== null && teamOf(waits) !== team;
    const before = this.state();
    if (ENVIDO.includes(kind) || LADDER.includes(kind)) this.undo = { team, asked: false, state: before }; // prettier-ignore

    if (kind === "jugar") {
      const stopped = this.stopped();
      // 13.5: what was sung out of turn is over.
      if (this.envidoBy !== null) [this.cantos, this.envidoBy] = [[], null];
      if (this.sung) this.unsing();
      const wrong = this.apply(seat, kind, card, stopped);
      return wrong ?? (inTurn ? null : `seat ${seat} played out of turn (7.1)`);
    }
    if (ENVIDO.includes(kind)) {
      const raises = this.envidoBy !== null;
      this.envidoStops = inTurn || (raises && this.envidoStops);
      return this.apply(seat, kind, card, true) ?? (raises && !answers ? `seat ${seat} raised its own team's ${kind} (10.1)` : null); // prettier-ignore
    }
    if (LADDER.includes(kind)) {
      const level = LADDER.indexOf(kind) + 1;
      const late = this.envidoBy !== null && this.sung; // 13.6
      const own = this.sung && teamOf(this.sung.seat) === team;
      const lower = level <= (this.sung?.level ?? this.level);
      if (this.sung)
        [this.level, this.holder] = [this.sung.level, team]; // 12.1
      else this.trucoStops = false;
      this.trucoBefore = [this.level, this.holder];
      this.trucoStops ||= inTurn;
      this.irregular = level !== this.level + 1 || (this.level > 0 && this.holder !== team); // 12.3
      this.sung = { level, seat };
      return late || own || lower ? `seat ${seat} couldn't sing ${kind} (12)` : null;
    }
    if (kind === "quiero" || kind === "no_quiero") {
      const envido = this.envidoBy !== null;
      if (envido) this.waiting = kind === "no_quiero";
      if (envido && kind === "quiero")
        [this.saying, this.speaks] = [[...this.active], this.active[0]];
      return this.apply(seat, kind, card, true) ?? (answers ? null : `seat ${seat} answered (${kind}) its own team (10.1)`); // prettier-ignore
    }
    if (kind === "objetar") {
      const may = answers && this.envidoBy === null && this.irregular;
      this.unsing();
      return may ? null : `seat ${seat} objected to a canto that was right (12.4)`;
    }
    if (kind === "pedir_perdon") {
      if (!asked || asked.team !== team || asked.asked) return `seat ${seat} had nothing to take back (10.3)`; // prettier-ignore
      asked.asked = true;
      return null;
    }
    if (kind === "aceptar_perdon") {
      if (!asked?.asked || asked.team === team) return `seat ${seat} pardoned nothing (10.3)`;
      Object.assign(this, asked.state);
      if (this.envidoBy !== null) this.envidoSinger = teamOf(this.envidoBy);
      this.undo = null;
      return null;
    }
    if (kind === "mostrar") {
      this.shown.add(seat);
      return null;
    }
    if (kind === "tapar") this.quit([seat]);
    else if (kind === "me_voy_al_mazo") this.quit([seat], true);
    else if (kind === "nos_vamos_al_mazo" && this.order.length > 2)
      this.quit(this.active.filter((s) => teamOf(s) === team), true); // prettier-ignore
    else return `seat ${seat} did something else (${kind})`;
    return null;
  }

  /** 8. Also of a duelo that hadn't started (15.5). */
  quit(seats: number[], mazo = false) {
    if (mazo) seats.forEach((s) => this.inMazo.add(s));
    this.leave(seats);
    // 8.5: the rivals' envido, if it waited, gets its no quiero from the last one to leave.
    const all = !this.active.some((s) => teamOf(s) === teamOf(seats[0]));
    if (all && this.envidoBy !== null) this.waiting = teamOf(this.envidoBy) !== teamOf(seats[0]);
  }

  /** 11.4: whoever's team is behind speaks, once, in turn from the mano. */
  private say(seat: number, kind: string, number: number): string | null {
    const order = this.saying!;
    const late = seat === this.speaks ? null : `seat ${seat} said its tanto, and it was seat ${this.speaks}'s turn (11.4)`; // prettier-ignore
    if (kind !== "declarar" && kind !== "son_buenas") return `seat ${seat} (${kind}) with the tantos to say (11.4)`; // prettier-ignore
    const best = this.bestSeat === null ? -1 : this.said.get(this.bestSeat)!;
    const tanto = kind === "declarar" ? number : null;
    this.said.set(seat, tanto);
    const closer = this.bestSeat !== null && order.indexOf(seat) < order.indexOf(this.bestSeat);
    if (tanto !== null && (tanto > best || (tanto === best && closer))) this.bestSeat = seat; // 11.6
    const at = order.indexOf(seat);
    const rest = [...order.slice(at + 1), ...order.slice(0, at)];
    this.speaks = rest.find((s) => !this.said.has(s) && (this.bestSeat === null || teamOf(s) !== teamOf(this.bestSeat))); // prettier-ignore
    if (this.speaks === undefined) {
      this.saying = null;
      this.waiting = this.open = true;
    }
    return late ?? (best < 0 && tanto === null ? `seat ${seat} said son buenas to nobody (11.5)` : null); // prettier-ignore
  }
  protected override says(): number {
    return this.bestSeat!;
  }
  override resolved(...[calls, accepted, team, points, by]: Parameters<Contest["resolved"]>) {
    this.waiting = false;
    const wrong = super.resolved(calls, accepted, team, points, by);
    const won = accepted && by !== this.bestSeat ? `seat ${by} won the envido, not ${this.bestSeat} (11.6)` : null; // prettier-ignore
    if (!this.over) this.closeRonda();
    return wrong ?? won;
  }

  /** Whether a reclamo of `team` is right; null without the cards. */
  private lied(team: number): boolean | null {
    if (!this.cards) return null;
    const best = this.bestSeat!;
    const false_ = (s: number) => !shows(this.cards![s], this.said.get(s)!);
    if (teamOf(best) !== team) return this.inMazo.has(best) || false_(best); // 11.7
    const played = (s: number) => this.cardsPlayed.filter((p) => p === s).length === 3;
    return [...this.said].some(
      ([s, n]) => n !== null && teamOf(s) !== team && (this.shown.has(s) || played(s)) && false_(s),
    ); // 11.8 // prettier-ignore
  }
  private cardsPlayed: number[] = [];
  protected override apply(seat: number, kind: string, card: string | null, waits: boolean) {
    if (kind === "jugar") this.cardsPlayed.push(seat);
    return super.apply(seat, kind, card, waits);
  }
  reclamo(seat: number, upheld: boolean): string | null {
    const team = teamOf(seat);
    const may = this.open && this.forfeited === null && !this.claimed.has(team);
    const right = may ? this.lied(team) : null;
    this.claimed.add(team);
    if (upheld) this.forfeit(team);
    if (!may) return `seat ${seat} claimed when it couldn't (11.7, 15.9)`;
    return right === null || right === upheld ? null : `seat ${seat}'s reclamo was ${upheld ? "" : "not "}upheld (11.7)`; // prettier-ignore
  }

  /** 15.6 */
  meddle(team: number) {
    if (this.meddled === null) {
      this.meddled = team;
      this.forfeit(1 - team);
    } else if (this.meddled !== team) this.annul();
  }
  /** 15.5, 15.6: 0 a 0. */
  annul() {
    this.points = [0, 0];
    this.over = true;
  }
  isActive = (seat: number) => this.active.includes(seat);
}

/** A mano, with the duelos it has, one at a time. */
export class LiveMano {
  contests: LiveContest[] = [];
  over = false;
  before: number[];
  private pairs: number[][];
  private conceded = new Set<number>(); // 15.5
  private meddling: number | null = null;
  private pica: boolean;
  private rules: Rules;
  private cards: string[][] | null;

  constructor(
    order: number[],
    pica: boolean,
    rules: Rules,
    before: number[],
    cards: string[][] | null,
  ) {
    [this.pica, this.rules, this.before, this.cards] = [pica, rules, before, cards];
    const n = order.length;
    // 15.2, 15.4: against the one in front with the same number.
    const rival = (s: number) => (n === 6 ? (s + 3) % 6 : 3 - s);
    const pairs = order.map((s) => [s, rival(s)]);
    const first = ([a, b]: number[]) => order.indexOf(a) < order.indexOf(b);
    this.pairs = pica ? pairs.filter(first) : [order];
    this.settle();
  }

  get current(): LiveContest {
    return this.contests.at(-1)!;
  }
  private now(contests: LiveContest[]): number[] {
    const points = given(contests, this.pica && this.rules.scoring.pica_pica === "diferencia");
    return this.before.map((n, t) => n + points[t]);
  }

  /** The next duelo, once this one is over and scored. */
  settle() {
    for (;;) {
      const last = this.contests.at(-1);
      if (last) {
        last.scores = this.now(this.contests.slice(0, -1)); // a reclamo may have changed it
        const won = Math.max(...this.now(this.contests)) >= this.rules.target;
        const ends = won && !(this.pica && this.rules.scoring.pica_pica === "diferencia");
        if (last.waiting || (!last.over && !ends)) return;
        if (ends || this.contests.length === this.pairs.length) return void (this.over = true);
      }
      const pair = this.pairs[this.contests.length];
      const duelo = new LiveContest(pair, this.pica, this.rules, this.now(this.contests), this.cards); // prettier-ignore
      this.contests.push(duelo);
      const gone = pair.filter((s) => this.conceded.has(s));
      if (gone.length === 2) duelo.annul();
      else if (gone.length) duelo.quit(gone, true);
    }
  }

  action(seat: number, kind: string, card: string | null, number: number): string | null {
    if (kind === "reclamar") return null; // `game.reclamo` says how it went
    if (this.over) return `seat ${seat} moved (${kind}) in a mano that was over (7.6)`;
    const later = this.pairs.slice(this.contests.length).some((p) => p.includes(seat));
    if (later) {
      const may = kind === "me_voy_al_mazo" && !this.conceded.has(seat);
      this.conceded.add(seat);
      return may ? null : `seat ${seat} (${kind}) had its duelo to wait for (15.5)`;
    }
    if (!this.current.has(seat)) return `seat ${seat} (${kind}) had played its duelo (15.4)`;
    const wrong = this.current.act(seat, kind, card, number);
    if (STARTS.includes(kind)) this.contests.slice(0, -1).forEach((c) => c.closeReclamos());
    this.settle();
    return wrong;
  }
  reclamo(seat: number, upheld: boolean): string | null {
    const wrong = this.contests.find((c) => c.has(seat))?.reclamo(seat, upheld) ?? null;
    if (!this.over) this.settle();
    return wrong;
  }

  sena(seat: number): string | null {
    if (this.over) return `seat ${seat} made a seña with the mano over`;
    if (!this.current.has(seat)) this.meddling = seat;
    else if (!this.current.isActive(seat)) return `seat ${seat} made a seña and had left (8.1)`;
    return null;
  }
  interference(seat: number, team: number): string | null {
    const right = this.meddling === seat && teamOf(seat) === team;
    this.meddling = null;
    this.current.meddle(team);
    this.settle();
    return right ? null : `seat ${seat} got a warning for nothing (15.6)`;
  }
}
