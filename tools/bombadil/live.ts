/**
 * What `referee.ts` checks of the interactive mode, where the table decides and the engine is the
 * referee: calls out of turn (13) or sung wrong (12.3), pardons (10.3), tallies that may be a lie
 * (11.4), claims (11.7, 11.8), and who meddles in a duel (15.6).
 */
import { Contest, forEnvido, given, LADDER, teamOf, type Rules } from "./contest.ts";

const ENVIDO = ["envido", "real_envido", "falta_envido"];
/** What starts a duel, and closes the claims of the one before (15.9). */
const STARTS = ["play", "cover", "fold", ...ENVIDO, ...LADDER, "flor", "contraflor", "contraflor_al_resto"]; // prettier-ignore

/** What the calls can go back to (10.3, 12.4, 13.5). */
type Calls = {
  calls: string[];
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
  private undo: { team: number; asked: boolean; state: Calls } | null = null;
  private saying: number[] | null = null; // who may say a tally, from the opener on
  private speaks: number | undefined;
  private said = new Map<number, number | null>();
  private bestSeat: number | null = null;
  private claimed = new Set<number>(); // teams
  private inDeck = new Set<number>();
  private shown = new Set<number>();
  private forfeited: number | null = null;
  private meddled: number | null = null; // the first team that did
  private open = false;
  /** Scored already, as far as the engine has to say. */
  waiting = false;

  has = (seat: number) => this.order.includes(seat);
  closeClaims = () => (this.open = false);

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
  /** A round waits for the call that stops it. */
  protected override closeRound() {
    if (!this.stopped()) super.closeRound();
  }

  private state(): Calls {
    const { envidoBy, level, holder, sung, envidoStops, trucoStops, trucoBefore, irregular } = this;
    const calls = [...this.calls];
    return { calls, envidoBy, level, holder, sung, envidoStops, trucoStops, trucoBefore, irregular }; // prettier-ignore
  }
  /** The truco as it was before the last call. */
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
    if (this.over) return `seat ${seat} moved (${kind}) in a hand that was over (7.6)`;
    const asked = this.undo;
    if (!["apologize", "accept_apology", "show"].includes(kind)) this.undo = null;
    if (this.florCalls.length) return this.answerFlor(seat, kind);
    if (this.saying) return this.say(seat, kind, number);
    const flor = this.florWaits();
    if (kind === "flor") return this.singFlor(seat) ?? (this.cards && flor === undefined ? "a flor nobody waited for" : null); // prettier-ignore
    if (flor !== undefined) return `seat ${seat} (${kind}) before the flor of seat ${flor}`;
    if (!this.active.includes(seat)) return `seat ${seat} (${kind}) had left the hand (8.1)`;
    const wrong = this.live(seat, kind, card, asked);
    if (!this.over) this.closeRound(); // what it waited for may have just been answered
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

    if (kind === "play") {
      const stopped = this.stopped();
      // 13.5: what was sung out of turn is over.
      if (this.envidoBy !== null) [this.calls, this.envidoBy] = [[], null];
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
    if (kind === "challenge") {
      const may = answers && this.envidoBy === null && this.irregular;
      this.unsing();
      return may ? null : `seat ${seat} objected to a call that was right (12.4)`;
    }
    if (kind === "apologize") {
      if (!asked || asked.team !== team || asked.asked) return `seat ${seat} had nothing to take back (10.3)`; // prettier-ignore
      asked.asked = true;
      return null;
    }
    if (kind === "accept_apology") {
      if (!asked?.asked || asked.team === team) return `seat ${seat} pardoned nothing (10.3)`;
      Object.assign(this, asked.state);
      if (this.envidoBy !== null) this.envidoSinger = teamOf(this.envidoBy);
      this.undo = null;
      return null;
    }
    if (kind === "show") {
      this.shown.add(seat);
      return null;
    }
    if (kind === "cover") this.quit([seat]);
    else if (kind === "fold") this.quit([seat], true);
    else if (kind === "team_fold" && this.order.length > 2)
      this.quit(this.active.filter((s) => teamOf(s) === team), true); // prettier-ignore
    else return `seat ${seat} did something else (${kind})`;
    return null;
  }

  /** 8. Also of a duel that hadn't started (15.5). */
  quit(seats: number[], deck = false) {
    if (deck) seats.forEach((s) => this.inDeck.add(s));
    this.leave(seats);
    // 8.5: the rivals' envido, if it waited, gets its no quiero from the last one to leave.
    const all = !this.active.some((s) => teamOf(s) === teamOf(seats[0]));
    if (all && this.envidoBy !== null) this.waiting = teamOf(this.envidoBy) !== teamOf(seats[0]);
  }

  /** 11.4: whoever's team is behind speaks, once, from the opener. */
  private say(seat: number, kind: string, number: number): string | null {
    const order = this.saying!;
    const late = seat === this.speaks ? null : `seat ${seat} said its tally, and it was seat ${this.speaks}'s turn (11.4)`; // prettier-ignore
    if (kind !== "declare" && kind !== "son_buenas") return `seat ${seat} (${kind}) with the tallies to say (11.4)`; // prettier-ignore
    const best = this.bestSeat === null ? -1 : this.said.get(this.bestSeat)!;
    const tally = kind === "declare" ? number : null;
    this.said.set(seat, tally);
    const closer = this.bestSeat !== null && order.indexOf(seat) < order.indexOf(this.bestSeat);
    if (tally !== null && (tally > best || (tally === best && closer))) this.bestSeat = seat; // 11.6
    const at = order.indexOf(seat);
    const rest = [...order.slice(at + 1), ...order.slice(0, at)];
    this.speaks = rest.find((s) => !this.said.has(s) && (this.bestSeat === null || teamOf(s) !== teamOf(this.bestSeat))); // prettier-ignore
    if (this.speaks === undefined) {
      this.saying = null;
      this.waiting = this.open = true;
    }
    return late ?? (best < 0 && tally === null ? `seat ${seat} said son buenas to nobody (11.5)` : null); // prettier-ignore
  }
  protected override says(): number {
    return this.bestSeat!;
  }
  override resolved(...[calls, accepted, team, points, by]: Parameters<Contest["resolved"]>) {
    this.waiting = false;
    const wrong = super.resolved(calls, accepted, team, points, by);
    const won = accepted && by !== this.bestSeat ? `seat ${by} won the envido, not ${this.bestSeat} (11.6)` : null; // prettier-ignore
    if (!this.over) this.closeRound();
    return wrong ?? won;
  }

  /** Whether a claim of `team` is right; null without the cards. */
  private lied(team: number): boolean | null {
    if (!this.cards) return null;
    const best = this.bestSeat!;
    const false_ = (s: number) => !shows(this.cards![s], this.said.get(s)!);
    if (teamOf(best) !== team) return this.inDeck.has(best) || false_(best); // 11.7
    const played = (s: number) => this.cardsPlayed.filter((p) => p === s).length === 3;
    return [...this.said].some(
      ([s, n]) => n !== null && teamOf(s) !== team && (this.shown.has(s) || played(s)) && false_(s),
    ); // 11.8 // prettier-ignore
  }
  private cardsPlayed: number[] = [];
  protected override apply(seat: number, kind: string, card: string | null, waits: boolean) {
    if (kind === "play") this.cardsPlayed.push(seat);
    return super.apply(seat, kind, card, waits);
  }
  claim(seat: number, upheld: boolean): string | null {
    const team = teamOf(seat);
    const may = this.open && this.forfeited === null && !this.claimed.has(team);
    const right = may ? this.lied(team) : null;
    this.claimed.add(team);
    if (upheld) this.forfeit(team);
    if (!may) return `seat ${seat} claimed when it couldn't (11.7, 15.9)`;
    return right === null || right === upheld ? null : `seat ${seat}'s claim was ${upheld ? "" : "not "}upheld (11.7)`; // prettier-ignore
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

/** A hand, with the duels it has, one at a time. */
export class LiveHand {
  contests: LiveContest[] = [];
  over = false;
  before: number[];
  private pairs: number[][];
  private conceded = new Set<number>(); // 15.5
  private meddling: number | null = null;
  private spade: boolean;
  private rules: Rules;
  private cards: string[][] | null;

  constructor(
    order: number[],
    spade: boolean,
    rules: Rules,
    before: number[],
    cards: string[][] | null,
  ) {
    [this.spade, this.rules, this.before, this.cards] = [spade, rules, before, cards];
    const n = order.length;
    // 15.2, 15.4: against the one in front with the same number.
    const rival = (s: number) => (n === 6 ? (s + 3) % 6 : 3 - s);
    const pairs = order.map((s) => [s, rival(s)]);
    const first = ([a, b]: number[]) => order.indexOf(a) < order.indexOf(b);
    this.pairs = spade ? pairs.filter(first) : [order];
    this.settle();
  }

  get current(): LiveContest {
    return this.contests.at(-1)!;
  }
  private now(contests: LiveContest[]): number[] {
    const points = given(contests, this.spade && this.rules.scoring.pica_pica === "difference");
    return this.before.map((n, t) => n + points[t]);
  }

  /** The next duel, once this one is over and scored. */
  settle() {
    for (;;) {
      const last = this.contests.at(-1);
      if (last) {
        last.scores = this.now(this.contests.slice(0, -1)); // a claim may have changed it
        const won = Math.max(...this.now(this.contests)) >= this.rules.target;
        const ends = won && !(this.spade && this.rules.scoring.pica_pica === "difference");
        if (last.waiting || (!last.over && !ends)) return;
        if (ends || this.contests.length === this.pairs.length) return void (this.over = true);
      }
      const pair = this.pairs[this.contests.length];
      const duel = new LiveContest(pair, this.spade, this.rules, this.now(this.contests), this.cards); // prettier-ignore
      this.contests.push(duel);
      const gone = pair.filter((s) => this.conceded.has(s));
      if (gone.length === 2) duel.annul();
      else if (gone.length) duel.quit(gone, true);
    }
  }

  action(seat: number, kind: string, card: string | null, number: number): string | null {
    if (kind === "claim") return null; // `game.claim` says how it went
    if (this.over) return `seat ${seat} moved (${kind}) in a hand that was over (7.6)`;
    const later = this.pairs.slice(this.contests.length).some((p) => p.includes(seat));
    if (later) {
      const may = kind === "fold" && !this.conceded.has(seat);
      this.conceded.add(seat);
      return may ? null : `seat ${seat} (${kind}) had its duel to wait for (15.5)`;
    }
    if (!this.current.has(seat)) return `seat ${seat} (${kind}) had played its duel (15.4)`;
    const wrong = this.current.act(seat, kind, card, number);
    if (STARTS.includes(kind)) this.contests.slice(0, -1).forEach((c) => c.closeClaims());
    this.settle();
    return wrong;
  }
  claim(seat: number, upheld: boolean): string | null {
    const wrong = this.contests.find((c) => c.has(seat))?.claim(seat, upheld) ?? null;
    if (!this.over) this.settle();
    return wrong;
  }

  signal(seat: number): string | null {
    if (this.over) return `seat ${seat} made a signal with the hand over`;
    if (!this.current.has(seat)) this.meddling = seat;
    else if (!this.current.isActive(seat)) return `seat ${seat} made a signal and had left (8.1)`;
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
