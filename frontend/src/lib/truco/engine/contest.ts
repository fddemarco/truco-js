/**
 * Playing a full table hand, or one duel of a pica-pica hand (cap. 7, 8, 10-13). `picaPica.ts`
 * chains the duels.
 *
 * `actionsFor(seat)` says what a seat can do and `apply(action, seat)` does it; `toAct` is who the
 * game waits for. Who may act in each phase is in docs/state-machine.md, and what each mode allows
 * in `config.ts`.
 */
import type { ActionKind, GameView } from "$lib/api/client";
import { luck } from "../../local/game/luck.ts";
import { saved } from "../../local/game/saved.ts";
import { act, declare, IllegalMove, play, sameAction, signalling, type Action } from "./actions.ts";
import {
  DECLARATIONS,
  ENVIDO_CALLS,
  florValue,
  isEnvido,
  isEnvidoChain,
  isFlor,
  isTruco,
  provableTallies,
  saidInOrder,
  tally,
  TRUCO_CALLS,
  type EnvidoCall,
  type FlorCall,
  type TrucoCall,
} from "./calls.ts";
import { sameCard, type Card } from "./cards.ts";
import {
  LEAK,
  NOTICE,
  playersOf,
  SIGNALS,
  SIGNALS_PER_TURN,
  type Config,
  type Signal,
  type SignalEvent,
  type SignalSeen,
} from "./config.ts";
import { handWinner, roundWinner, type Play, type Result } from "./rounds.ts";
import {
  byDifference,
  envidoPoints,
  FLOR_POINTS,
  florPoints,
  trucoNoQuiero,
  trucoQuiero,
} from "./scoring.ts";
import { other, side, teamOf } from "./seats.ts";

export type Phase = NonNullable<GameView["phase"]>;

/** The truco so far: how many levels were sung and accepted, which team may raise (12.1). */
interface Truco {
  level: number;
  accepted: number;
  holder: number | null;
  /** The calls sung, for their points. */
  calls: TrucoCall[];
}

/** A call waiting for an answer. */
export interface Pending {
  family: "envido" | "truco";
  chanter: number;
  /** Sung by the player in turn: nobody plays until it is answered (13.2). */
  in_turn: boolean;
  /** A retruco or a vale cuatro out of sequence, or without the right to it (12.3). */
  irregular: boolean;
  /** What to go back to if it lapses or is objected to. */
  before: { envido: EnvidoCall[]; truco: Truco };
}

export interface EnvidoResult {
  calls: EnvidoCall[];
  accepted: boolean;
  team: number;
  points: number;
  /**
   * What the table heard each seat say; null is "son buenas", and who stayed silent isn't here.
   * Strict: in turn, from the real tallies (11.5). Interactive: what they declared.
   */
  tallies: Map<number, number | null>;
  winner_seat: number | null;
  /** Who sang the call that got a no quiero. */
  chanter: number | null;
}

/** A flor that was paid: one that nobody could answer, or two teams' against each other. */
export interface FlorResult {
  calls: FlorCall[];
  /** They were compared. */
  accepted: boolean;
  team: number;
  points: number;
  /** The best one's, once compared, and what it was worth. */
  winner_seat: number | null;
  value: number | null;
  chanter: number | null;
}

interface Flor {
  /** The seats that sang theirs. */
  sung: number[];
  /** The chain waiting for an answer, and who sang the last of it. */
  calls: FlorCall[];
  chanter: number | null;
  /** Two teams' flores met: no more are sung. */
  settled: boolean;
  results: FlorResult[];
}

/**
 * The envido declarations of the interactive mode, from the opener (11.4-11.6). Whoever's team has
 * the best number stays silent, and speaks once the turn comes round again with it behind. Each
 * player speaks once at most.
 */
export class Declaration {
  declared = new Map<number, number | null>();
  /** The seat with the best number so far. */
  best: number | null = null;
  /** Who declares now; null once nobody else has to. */
  current: number | null;

  readonly order: number[];

  constructor(order: number[]) {
    this.order = order;
    this.current = order[0];
  }

  /** A tie goes to whoever is closer to the opener (11.6). */
  beats(seat: number, number: number): boolean {
    if (this.best === null) return true;
    const best = this.declared.get(this.best) ?? 0;
    if (number !== best) return number > best;
    return this.order.indexOf(seat) < this.order.indexOf(this.best);
  }

  say(seat: number, number: number | null): void {
    this.declared.set(seat, number);
    if (number !== null && this.beats(seat, number)) this.best = seat;
    const at = this.order.indexOf(seat) + 1;
    const rest = [...this.order.slice(at), ...this.order.slice(0, at)];
    this.current =
      rest.find(
        (s) => !this.declared.has(s) && (this.best === null || teamOf(s) !== teamOf(this.best)),
      ) ?? null;
  }
}
saved("truco.declaration", Declaration);

/** The moves that start a duel for good (15.9). */
const starts = (kind: ActionKind) =>
  ["play", "cover", "fold"].includes(kind) || isEnvido(kind) || isTruco(kind) || isFlor(kind);
/** The ones after which the last call can still be withdrawn. */
const KEEP_PARDON: readonly ActionKind[] = ["apologize", "accept_apology", "signal", "show"];

const copy = <T>(value: T): T => structuredClone(value);

export class Contest {
  /** The cards dealt, and the ones each seat still holds. */
  readonly dealt: Map<number, readonly Card[]>;
  readonly hands: Map<number, Card[]>;
  readonly active: Set<number>;
  rounds: Play[][] = [[]];
  results: Result[] = [];
  turn: number;
  phase: Phase = "playing";
  pending: Pending[] = [];
  envidoCalls: EnvidoCall[] = [];
  envido: EnvidoResult | null = null;
  truco: Truco = { level: 0, accepted: 0, holder: null, calls: [] };
  /** Who sang the truco, the retruco... that got a no quiero. */
  trucoTakenBy: number | null = null;
  /** Null where the table plays without it (1.6). */
  flor: Flor | null;
  points: [number, number] = [0, 0];
  /** The team that won the hand itself. */
  winner: number | null = null;
  /** A team reached the target in this contest. */
  matchPoint = false;
  /** Its first move that counts was made (15.9). */
  started = false;

  /**
   * The seats that people play. A partner's signal never escapes them, and in the interactive mode
   * they see each other's with their own eyes.
   */
  people = new Set<number>();
  /** The signals each seat made as moves since the last move of the game. */
  private signalsMade = new Map<number, number>();
  private noticed = new Map<number, SignalSeen[]>();

  // Interactive only.
  /** Whose cards went into the deck: their envido can't be proven (8.3). */
  readonly inDeck = new Set<number>();
  readonly shown = new Set<number>();
  declaration: Declaration | null = null;
  claimsOpen = false;
  claims: { seat: number; upheld: boolean }[] = [];
  /** The team that takes every point of this contest (11.7, 15.6). */
  forfeitedTo: number | null = null;
  private interferenceBy: number | null = null;
  signalEvents: SignalEvent[] = [];
  /** How it was before the last call, for it to be withdrawn by agreement (10.3, 12.5). */
  private undo: {
    team: number;
    proposed: boolean;
    state: Pick<Contest, "pending" | "envidoCalls" | "truco">;
  } | null = null;

  /**
   * `seats` is in play order, and the first one leads. `scores` is the match's when it starts, and
   * `picaPica` says that this is a duel of a pica-pica hand.
   */
  readonly config: Config;
  readonly seats: number[];
  scores: readonly [number, number];
  readonly picaPica: boolean;

  constructor(
    config: Config,
    seats: number[],
    hands: ReadonlyMap<number, readonly Card[]>,
    scores: readonly [number, number],
    picaPica = false,
  ) {
    this.config = config;
    this.seats = seats;
    this.scores = scores;
    this.picaPica = picaPica;
    this.dealt = new Map(seats.map((s) => [s, [...hands.get(s)!]]));
    this.hands = new Map(seats.map((s) => [s, [...hands.get(s)!]]));
    this.active = new Set(seats);
    this.turn = seats[0];
    this.flor = config.scoring.flor
      ? { sung: [], calls: [], chanter: null, settled: false, results: [] }
      : null;
  }

  get opener(): number {
    return this.seats[0];
  }

  get finished(): boolean {
    return this.phase === "finished";
  }

  get toAct(): number | null {
    const flor = this.florTurn;
    if (flor !== null) return flor;
    if (this.phase === "playing") return this.turn;
    if (this.phase === "declaring") return this.declaration!.current;
    if (this.phase === "finished") return null;
    // Any active rival may answer (10.1): the first one after who sang is the one waited for.
    const { chanter } = this.pendingCall()!;
    return this.after(chanter).find((s) => this.active.has(s) && teamOf(s) !== teamOf(chanter))!;
  }

  /** The seat that must sing its flor, or answer a rival's, before anything else goes on. */
  get florTurn(): number | null {
    const f = this.flor;
    if (!f || (this.phase !== "playing" && this.phase !== "answering")) return null;
    if (f.chanter !== null) return this.florRival(f.chanter);
    if (f.settled || this.results.length) return null;
    const call = this.pendingCall();
    // An envido or a truco was sung: every flor goes first, also on the side that sang.
    const order = call ? [...this.after(call.chanter), call.chanter] : [this.turn];
    return order.find((s) => this.owesFlor(s)) ?? null;
  }

  get liveScores(): [number, number] {
    return [this.scores[0] + this.points[0], this.scores[1] + this.points[1]];
  }

  /** The call to answer now: an envido goes first (11.11, 13.6). */
  pendingCall(): Pending | null {
    return this.pending.findLast((p) => p.family === "envido") ?? this.pending.at(-1) ?? null;
  }

  /** The signals `seat` noticed by chance. People see each other's live (`signalEvents`). */
  signalsSeen(seat: number): SignalSeen[] {
    return [...(this.noticed.get(seat) ?? [])];
  }

  // --- moves --------------------------------------------------------------------------

  actionsFor(seat: number): Action[] {
    if (!this.seats.includes(seat)) return [];
    const flor = this.florTurn;
    if (flor !== null) return seat === flor ? this.florMoves() : [];
    if (!this.interactive && seat !== this.toAct) return [];
    const moves = this.canClaim(seat) ? [act("claim")] : [];
    if (this.phase === "declaring") moves.push(...this.movesDeclaring(seat));
    else if (this.active.has(seat)) {
      if (this.phase === "playing") moves.push(...this.movesPlaying(seat));
      if (this.phase === "answering") moves.push(...this.movesAnswering(seat));
    }
    return moves.filter((a, i) => moves.findIndex((b) => sameAction(a, b)) === i);
  }

  apply(action: Action, seat: number): void {
    if (!this.actionsFor(seat).some((a) => sameAction(a, action)))
      throw new IllegalMove(`${action.kind} is not legal for seat ${seat} now`);
    const { kind } = action;
    const team = teamOf(seat);
    if (starts(kind)) this.started = true;
    if (kind !== "signal") this.signalsMade.clear();
    if (isEnvido(kind) || isTruco(kind)) {
      const { pending, envidoCalls, truco } = this;
      this.undo = { team, proposed: false, state: copy({ pending, envidoCalls, truco }) };
    } else if (!KEEP_PARDON.includes(kind)) this.undo = null;

    if (isEnvido(kind)) this.singEnvido(kind, seat);
    else if (isTruco(kind)) this.singTruco(kind, seat);
    else if (isFlor(kind)) this.singFlor(kind, seat);
    else this.make(action, seat, team);

    this.settleCalls();
    // The player in turn left the hand: once nothing blocks, the next one plays.
    if (this.phase === "playing" && !this.active.has(this.turn)) this.advance();
  }

  private make({ kind, card, number, signal }: Action, seat: number, team: number): void {
    switch (kind) {
      case "play": {
        const hand = this.hands.get(seat)!;
        const [played] = hand.splice(
          hand.findIndex((c) => sameCard(c, card as Card)),
          1,
        );
        this.rounds.at(-1)!.push([seat, played]);
        this.lapseOutOfTurn();
        return this.advance();
      }
      case "quiero":
      case "no_quiero": {
        const accepted = kind === "quiero";
        if (this.flor && this.flor.chanter !== null) return this.settleFlor(accepted);
        const { family, chanter } = this.takePending();
        if (family === "envido") {
          if (accepted) this.acceptEnvido();
          else this.resolveEnvido(false, chanter);
        } else if (accepted) {
          this.truco.accepted = this.truco.level;
          this.truco.holder = team;
        } else {
          this.trucoTakenBy = chanter;
          this.finish(teamOf(chanter), { rejected: true });
        }
        return;
      }
      case "fold":
      case "cover":
        return this.leave(seat, kind === "fold");
      case "team_fold":
        for (const s of this.seats)
          if (teamOf(s) === team && this.active.delete(s)) this.inDeck.add(s);
        return this.fold(team);
      case "signal":
        return this.makeSignal(seat, signal!);
      case "declare":
      case "son_buenas":
        return this.say(seat, number);
      case "claim":
        return this.claim(seat);
      case "challenge":
        this.truco = copy(this.takePending().before.truco);
        return;
      case "apologize":
        this.undo!.proposed = true;
        return;
      case "accept_apology":
        Object.assign(this, copy(this.undo!.state));
        this.undo = null;
        return;
      case "show":
        this.shown.add(seat);
    }
  }

  // --- what the pica-pica hand and the match do to it -----------------------------------

  /** Every point of this contest, the ones already won and the rest, goes to `team`. */
  awardAllTo(team: number): void {
    const total = this.points[0] + this.points[1];
    this.points = [0, 0];
    this.forfeitedTo = team;
    this.award(team, total);
  }

  /** It counts 0-0, and isn't played again (15.6). */
  annul(): void {
    this.points = [0, 0];
    this.enter("finished");
  }

  /** `seat` had put their cards into the deck before this duel started (15.5). */
  concede(seat: number): void {
    this.leave(seat, true);
  }

  /** Somebody from outside this duel meddled in it (15.6). */
  interference(team: number): void {
    if (this.interferenceBy === null) {
      this.interferenceBy = team;
      this.awardAllTo(other(team));
    } else if (this.interferenceBy !== team) this.annul();
  }

  /** A timed signal by one of its players. */
  recordSignal(event: SignalEvent): void {
    if (!this.active.has(event.seat))
      throw new IllegalMove("only active players can make signals (8.1)");
    const { target } = event;
    if (
      target !== null &&
      (!this.seats.includes(target) ||
        target === event.seat ||
        teamOf(target) !== teamOf(event.seat))
    )
      throw new IllegalMove("a signal can only be aimed at a partner at the table");
    this.signalEvents.push(event);
    // People watch it happen. A bot has no eyes: it notices by chance, as in the strict mode.
    this.notice(
      event.seat,
      event.signal,
      this.seats.filter((s) => !this.people.has(s)),
    );
  }

  /** Interactive: the signals that a bot may make now, as many as in the strict mode. */
  botSignals(seat: number): readonly Signal[] {
    const may =
      this.interactive &&
      this.partners &&
      !this.picaPica &&
      seat === this.toAct &&
      this.active.has(seat) &&
      (this.phase === "playing" || this.phase === "answering") &&
      this.signalsLeft(seat);
    return may ? SIGNALS : [];
  }

  /** It isn't timed: a person who noticed it sees it when they look at the bot. */
  botSignal(seat: number, signal: Signal): void {
    if (!this.botSignals(seat).includes(signal))
      throw new IllegalMove(`seat ${seat} can't make a signal now`);
    this.makeSignal(seat, signal);
  }

  // --- the moves of each phase ----------------------------------------------------------

  private get interactive(): boolean {
    return this.config.mode === "interactive";
  }

  private get players(): number {
    return playersOf(this.config.format);
  }

  private get partners(): boolean {
    return this.players > 2;
  }

  private movesPlaying(seat: number): Action[] {
    const moves: Action[] = [];
    // The calls out of turn that still wait (13.4).
    if (this.interactive) moves.push(...this.answers(seat), ...this.pardon(seat));
    if (seat === this.turn) moves.push(...this.hands.get(seat)!.map(play));
    if (this.envidoOpen()) moves.push(...this.envidoMoves());
    if (this.interactive) {
      if (!this.pending.some((p) => p.family === "truco")) moves.push(...this.trucoMoves());
    } else if (this.truco.level === 0 || this.truco.holder === teamOf(seat)) {
      moves.push(...this.trucoMoves()); // only the team with the right to it raises (12.1)
    }
    return [...moves, ...this.anytime(seat)];
  }

  private movesAnswering(seat: number): Action[] {
    const moves = this.answers(seat);
    if (this.interactive) moves.push(...this.pardon(seat));
    if (this.envidoOpen()) moves.push(...this.envidoMoves()); // the envido goes first (13.6)
    return [...moves, ...this.anytime(seat)];
  }

  private movesDeclaring(seat: number): Action[] {
    const { current, best } = this.declaration!;
    if (seat !== current) return [];
    return [...DECLARATIONS.map(declare), ...(best === null ? [] : [act("son_buenas")])];
  }

  /** The answers to the call that waits; any active rival may give one (10.1). */
  private answers(seat: number): Action[] {
    const pending = this.pendingCall();
    if (!pending || teamOf(pending.chanter) === teamOf(seat)) return [];
    const moves = [act("quiero"), act("no_quiero")];
    if (pending.family === "envido") return [...moves, ...this.envidoMoves()];
    moves.push(...this.trucoMoves());
    if (pending.irregular) moves.push(act("challenge")); // 12.3
    return moves;
  }

  /** The last call can be withdrawn by agreement (10.3, 12.5). */
  private pardon(seat: number): Action[] {
    if (!this.undo) return [];
    const own = this.undo.team === teamOf(seat);
    if (own && !this.undo.proposed) return [act("apologize")];
    return !own && this.undo.proposed ? [act("accept_apology")] : [];
  }

  private anytime(seat: number): Action[] {
    const moves = [act("fold")];
    if (this.interactive) moves.push(act("cover"));
    if (!this.picaPica && this.partners) moves.push(act("team_fold"));
    if (this.interactive && !this.shown.has(seat)) moves.push(act("show"));
    if (!this.interactive && this.partners && this.signalsLeft(seat))
      moves.push(...SIGNALS.map(signalling));
    return moves;
  }

  private signalsLeft(seat: number): boolean {
    return (this.signalsMade.get(seat) ?? 0) < SIGNALS_PER_TURN;
  }

  /** Strict: the next level. Interactive: any higher one; skipping one is irregular (12.3). */
  private trucoMoves(): Action[] {
    const { level } = this.truco;
    return TRUCO_CALLS.slice(level, this.interactive ? undefined : level + 1).map(act);
  }

  private envidoMoves(): Action[] {
    return ENVIDO_CALLS.filter((c) => isEnvidoChain([...this.envidoCalls, c])).map(act);
  }

  /** In the first round, before a truco is accepted (11.2), and unless a flor voids it. */
  private envidoOpen(): boolean {
    return (
      !this.flor?.sung.length &&
      !this.envidoCalls.length &&
      !this.results.length &&
      this.truco.accepted === 0
    );
  }

  // --- transitions ----------------------------------------------------------------------

  private enter(phase: Phase): void {
    this.phase = phase;
    if (phase !== "declaring") this.declaration = null;
    if (phase === "finished") this.pending = []; // no call has effect any more (11.10)
  }

  /** A call sung in turn stops the play until it is answered (13.2). */
  private settleCalls(): void {
    if (this.phase === "playing" || this.phase === "answering")
      this.enter(this.pending.some((p) => p.in_turn) ? "answering" : "playing");
  }

  private after(seat: number): number[] {
    const at = this.seats.indexOf(seat);
    return [...this.seats.slice(at + 1), ...this.seats.slice(0, at)];
  }

  private advance(): void {
    const played = this.rounds.at(-1)!.map(([s]) => s);
    const next = this.after(this.turn).find((s) => this.active.has(s) && !played.includes(s));
    if (next === undefined) this.closeRound();
    else this.turn = next;
  }

  private closeRound(): void {
    const { team, seat } = roundWinner(this.rounds.at(-1)!);
    this.results.push(team);
    const decided = handWinner(this.results, teamOf(this.opener));
    if (decided !== null) return this.finish(decided);
    // After a tie the opener leads (7.6), and for who left, the one to their right (7.4).
    const next = team === null ? this.opener : seat;
    this.turn = this.active.has(next) ? next : this.after(next).find((s) => this.active.has(s))!;
    this.rounds.push([]);
  }

  /** One player leaving isn't the team's answer in a full table hand (8.5). */
  private leave(seat: number, intoDeck: boolean): void {
    this.active.delete(seat);
    if (intoDeck) this.inDeck.add(seat);
    if (![...this.active].some((s) => teamOf(s) === teamOf(seat))) this.fold(teamOf(seat));
  }

  /** A whole team left: the calls that wait count as refused (8.5, 15.7). */
  private fold(team: number): void {
    const early = this.leftEarly(team);
    const rivals = (p: Pending) => teamOf(p.chanter) !== team;
    this.trucoTakenBy =
      this.pending.find((p) => p.family === "truco" && rivals(p))?.chanter ?? null;
    while (this.pending.length && !this.finished) {
      const pending = this.pending.pop()!;
      if (pending.family === "envido" && rivals(pending))
        this.resolveEnvido(false, pending.chanter);
    }
    // Their own truco, with nobody to take it back from, is no call refused.
    if (!this.finished) this.finish(other(team), { rejected: this.trucoTakenBy !== null, early });
  }

  /** Before playing a card, with nothing sung: a table may count it double (`early_fold`). */
  private leftEarly(team: number): boolean {
    return (
      !this.truco.calls.length &&
      !this.envidoCalls.length &&
      !this.flor?.sung.length &&
      !this.rounds.some((round) => round.some(([s]) => teamOf(s) === team))
    );
  }

  /** `rejected`: the last truco wasn't accepted, and its chain's no quiero is what it pays. */
  private finish(team: number, { rejected = false, early = false } = {}): void {
    this.winner = team;
    this.enter("finished");
    const { scoring } = this.config;
    const { calls, accepted } = this.truco;
    const points =
      rejected && calls.length
        ? trucoNoQuiero(scoring, calls)
        : trucoQuiero(
            scoring,
            calls.filter((c) => TRUCO_CALLS.indexOf(c) < accepted),
          );
    this.award(team, early ? Math.max(points, scoring.early_fold) : points);
  }

  private award(team: number, points: number): void {
    const to = this.forfeitedTo ?? team;
    this.points[to] += points;
    const { scoring } = this.config;
    if (this.picaPica && byDifference(scoring)) return; // only the whole hand scores
    if (this.liveScores[to] < scoring.target) return;
    this.matchPoint = true; // the match ends at once (11.10)
    this.enter("finished");
  }

  private takePending(): Pending {
    const pending = this.pendingCall()!;
    this.pending.splice(this.pending.indexOf(pending), 1);
    return pending;
  }

  /** A card was played: the calls out of turn that nobody answered lapse (13.5). */
  private lapseOutOfTurn(): void {
    for (const { family, before } of this.pending.filter((p) => !p.in_turn))
      if (family === "envido") this.envidoCalls = [...before.envido];
      else this.truco = copy(before.truco);
    this.pending = this.pending.filter((p) => p.in_turn);
  }

  // --- signals --------------------------------------------------------------------------

  private makeSignal(seat: number, signal: Signal): void {
    this.signalsMade.set(seat, (this.signalsMade.get(seat) ?? 0) + 1);
    this.notice(seat, signal, this.seats);
  }

  /**
   * Only the faces across the table can be seen (14.4), and in a duel the rival's. Partners notice
   * it by one chance, and rivals by another.
   */
  private notice(seat: number, signal: Signal, observers: readonly number[]): void {
    for (const observer of observers) {
      if (observer === seat) continue;
      if (!this.picaPica && side(observer, this.players) === side(seat, this.players)) continue;
      const partner = teamOf(observer) === teamOf(seat);
      const chance = !partner ? LEAK : this.people.has(observer) ? 1 : NOTICE;
      if (luck.rng.random() >= chance) continue;
      const seen = this.noticed.get(observer) ?? [];
      this.noticed.set(observer, [...seen, { seat, signal, round: this.results.length }]);
    }
  }

  // --- singing --------------------------------------------------------------------------

  /** A new call, or a raise of the one of its family, which answers it. */
  private call(family: Pending["family"], seat: number, irregular: boolean): Pending {
    const inTurn = !this.interactive || seat === this.turn; // 13.1
    const before = { envido: [...this.envidoCalls], truco: copy(this.truco) };
    const pending = { family, chanter: seat, in_turn: inTurn, irregular, before };
    this.pending.push(pending);
    return pending;
  }

  private raise(call: Pending, seat: number): void {
    call.chanter = seat;
    call.in_turn ||= !this.interactive || seat === this.turn; // raised in turn, it blocks (13.2)
  }

  private singEnvido(call: EnvidoCall, seat: number): void {
    const raised = this.pending.find((p) => p.family === "envido");
    if (raised) this.raise(raised, seat);
    else this.call("envido", seat, false);
    this.envidoCalls.push(call);
  }

  private singTruco(call: TrucoCall, seat: number): void {
    const level = TRUCO_CALLS.indexOf(call) + 1;
    const team = teamOf(seat);
    const skips = level !== this.truco.level + 1;
    const raised = this.pending.find((p) => p.family === "truco");
    if (raised && teamOf(raised.chanter) !== team) {
      // It accepts the level before.
      this.truco.accepted = this.truco.level;
      this.truco.holder = team;
      this.raise(raised, seat);
      raised.irregular = skips;
      raised.before.truco = copy(this.truco);
    } else {
      const withoutRight = this.truco.level > 0 && this.truco.holder !== team;
      this.call("truco", seat, skips || withoutRight);
    }
    this.truco.level = level;
    this.truco.calls.push(call);
  }

  /**
   * While an envido waits for its answer: what a quiero is worth if each team wins it, and what a
   * no quiero gives to who sang (Annex B.2, B.3, 11.9).
   */
  envidoStakes(): [number, number, number] | null {
    const pending = this.pending.find((p) => p.family === "envido");
    if (!pending || !this.envidoCalls.length) return null;
    return [
      this.envidoWorth(true, 0),
      this.envidoWorth(true, 1),
      this.envidoWorth(false, teamOf(pending.chanter)),
    ];
  }

  private at(winner: number) {
    return { picaPica: this.picaPica, scores: this.liveScores, winner };
  }

  private envidoWorth(accepted: boolean, team: number): number {
    return envidoPoints(this.config.scoring, this.envidoCalls, accepted, this.at(team));
  }

  private acceptEnvido(): void {
    if (!this.interactive) return this.resolveEnvido(true, null);
    this.declaration = new Declaration(this.seats.filter((s) => this.active.has(s)));
    this.enter("declaring");
  }

  /** Strict, or refused: nobody declares anything that the engine doesn't know. */
  private resolveEnvido(accepted: boolean, chanter: number | null): void {
    let tallies: EnvidoResult["tallies"] = new Map();
    let winner: number | null = null;
    if (accepted) {
      const order = this.seats.filter((s) => this.active.has(s));
      const real = new Map(order.map((s) => [s, tally(this.dealt.get(s)!)]));
      ({ said: tallies, winner } = saidInOrder(order, real));
    }
    this.payEnvido(accepted, tallies, winner, chanter);
  }

  private payEnvido(
    accepted: boolean,
    tallies: EnvidoResult["tallies"],
    winner: number | null,
    chanter: number | null,
  ): void {
    const team = teamOf((winner ?? chanter)!);
    const points = this.envidoWorth(accepted, team);
    const calls = [...this.envidoCalls];
    this.envido = { calls, accepted, team, points, tallies, winner_seat: winner, chanter };
    this.award(team, points);
  }

  /** The first number said is the one that counts (11.4). */
  private say(seat: number, number: number | null): void {
    const declaration = this.declaration!;
    declaration.say(seat, number);
    if (declaration.current !== null) return;
    this.enter("playing"); // or back to answering, if a truco still waits
    this.claimsOpen = true;
    this.payEnvido(true, declaration.declared, declaration.best, null);
  }

  // --- claims (11.7, 11.8) ----------------------------------------------------------------

  private canClaim(seat: number): boolean {
    return (
      this.claimsOpen &&
      this.forfeitedTo === null &&
      !this.claims.some((c) => teamOf(c.seat) === teamOf(seat))
    );
  }

  /** The engine, as referee, looks at what was declared and at the cards. */
  private claim(seat: number): void {
    const team = teamOf(seat);
    const { tallies, winner_seat, team: paid } = this.envido!;
    const proves = (s: number) => provableTallies(this.dealt.get(s)!).has(tallies.get(s)!);
    const upheld =
      team !== paid
        ? // The winner has to show cards that make the number, which they can't from the deck.
          this.inDeck.has(winner_seat!) || !proves(winner_seat!)
        : // A loser's false number only counts if their cards ended up in sight.
          [...tallies].some(
            ([s, n]) => teamOf(s) !== team && n !== null && this.exposed(s) && !proves(s),
          );
    this.claims.push({ seat, upheld });
    if (upheld) this.awardAllTo(team);
  }

  private exposed(seat: number): boolean {
    const played = this.rounds.flat().filter(([s]) => s === seat).length;
    return this.shown.has(seat) || played === this.dealt.get(seat)!.length;
  }

  // --- flor -----------------------------------------------------------------------------

  private owesFlor(seat: number): boolean {
    return (
      this.active.has(seat) &&
      !this.flor!.sung.includes(seat) &&
      !this.rounds[0].some(([s]) => s === seat) &&
      florValue(this.dealt.get(seat)!) !== null
    );
  }

  /** The flores of who is still in the hand, from the opener on. */
  private flores(): [seat: number, value: number][] {
    return this.seats.flatMap((s) => {
      const value = this.active.has(s) ? florValue(this.dealt.get(s)!) : null;
      return value === null ? [] : [[s, value]];
    });
  }

  /** The first rival after `chanter` with one, who answers theirs. */
  private florRival(chanter: number): number | null {
    const seats = this.flores().map(([s]) => s);
    return (
      this.after(chanter).find((s) => seats.includes(s) && teamOf(s) !== teamOf(chanter)) ?? null
    );
  }

  private florMoves(): Action[] {
    const { chanter, calls } = this.flor!;
    if (chanter === null) return [act("flor")]; // singing it isn't a choice
    const last = calls.at(-1);
    return [
      ...(last === "flor" ? [] : [act("quiero")]),
      act("no_quiero"),
      ...(last === "flor" ? [act("contraflor")] : []),
      ...(last === "contraflor_al_resto" ? [] : [act("contraflor_al_resto")]),
    ];
  }

  private singFlor(call: FlorCall, seat: number): void {
    const f = this.flor!;
    f.calls.push(call);
    f.chanter = seat;
    if (call !== "flor") return;
    f.sung.push(seat);
    // The envido of this hand is void, even one already sung.
    this.pending = this.pending.filter((p) => p.family !== "envido");
    this.envidoCalls = [];
    if (this.florRival(seat) === null) this.payFlor(false, teamOf(seat), FLOR_POINTS, seat);
  }

  private settleFlor(accepted: boolean): void {
    const f = this.flor!;
    f.settled = true;
    if (!accepted) {
      const team = teamOf(f.chanter!);
      return this.payFlor(false, team, this.florWorth(false, team), f.chanter);
    }
    // A tie goes to the first from the opener (11.6).
    const best = this.flores().reduce((a, b) => (b[1] > a[1] ? b : a));
    const team = teamOf(best[0]);
    this.payFlor(true, team, this.florWorth(true, team), null, best);
  }

  private payFlor(
    accepted: boolean,
    team: number,
    points: number,
    chanter: number | null,
    [winner_seat, value]: [number | null, number | null] = [null, null],
  ): void {
    const f = this.flor!;
    f.results.push({ calls: f.calls, accepted, team, points, winner_seat, value, chanter });
    f.calls = [];
    f.chanter = null;
    this.award(team, points);
  }

  private florWorth(accepted: boolean, team: number): number {
    const { calls } = this.flor!;
    return florPoints(this.config.scoring, calls, accepted, this.flores().length, this.at(team));
  }

  /** As `envidoStakes`, while a contraflor waits for its answer. */
  florStakes(): [number, number, number] | null {
    const f = this.flor;
    if (!f || f.chanter === null || f.calls.at(-1) === "flor") return null;
    return [
      this.florWorth(true, 0),
      this.florWorth(true, 1),
      this.florWorth(false, teamOf(f.chanter)),
    ];
  }
}
saved("truco.contest", Contest);
