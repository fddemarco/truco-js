/**
 * A truco match at the table: the seats play the `Match`, and the table deals between hands. It
 * writes down what happened, for the page to play out and for the end screen.
 *
 * The bots of the page (`lib/bots`) ask for what their seat knows (`botState`) and move in their
 * sims' codes. What their sims can't hold, the engine's bot plays for them (ADR 0010).
 */
import type { BotSettings, BotState, GameView, Schemas } from "$lib/api/client";
import { choice, luck, sample } from "../../local/game/luck.ts";
import { forbidden, GameError, invalid, TableGame, type Seat } from "../../local/game/platform.ts";
import { saved } from "../../local/game/saved.ts";
import { TEAM_LABELS } from "../teams.ts";
import {
  act,
  cardOf,
  IllegalMove,
  SIGNAL_BASE,
  signalCode,
  simCode,
  type Action,
} from "./actions.ts";
import { chooseAction, PRESETS } from "./bots.ts";
import { isEnvido, isFlor, tally } from "./calls.ts";
import { bestRank, cardId, cardName, sameCard, type Card } from "./cards.ts";
import { playersOf, SIGNALS, SPOTS, type BodySpot, type Config, type Signal } from "./config.ts";
import type { Contest, FlorResult } from "./contest";
import { contestsOf, isPicaPica, Match, type Hand } from "./match.ts";
import { roundWinner, type Play } from "./rounds.ts";
import { byDifference, PICA_PICA_FALTA_ENVIDO } from "./scoring.ts";
import { seatsAcross, teamOf } from "./seats.ts";
import { BAD_CARD, MatchLog } from "./stats.ts";
import { buildView, MAX_EVENTS, toStepView } from "./views.ts";

type Settings = Required<BotSettings>;
type Deals = Schemas["FixedDeals"];
export type TrucoSeat = Seat<Settings>;

/**
 * How long the table waits before a deal, in ms: to read the result, and in the interactive mode to
 * claim, which can be done until the deal (11.7).
 */
const DEAL_WAIT = {
  strict: { normal: 3000, fast: 1500, instant: 0 },
  interactive: { normal: 6000, fast: 3000, instant: 1500 },
};
/** The most that a duel gives a team in the sims: a falta envido (15.8) and a vale cuatro. */
const SIM_DUEL_MAX = PICA_PICA_FALTA_ENVIDO + 4;
/** What only the interactive mode asks, which the sims don't have. */
const NOT_IN_SIMS: readonly Action["kind"][] = ["declare", "accept_apology", "challenge"];
const isCall = (code: number, last = 45) => code >= 40 && code <= last;
const says = (e: unknown): string => (e instanceof Error ? e.message : String(e));

export class TrucoTable extends TableGame<GameView, Settings> {
  readonly game = "truco";
  readonly config: Config;
  readonly match: Match;
  readonly stats = new MatchLog();
  teamNames: [string, string];
  /** Its cards, if it is one. */
  private readonly lesson: Deals | null;
  /** The contest that stays in sight between hands. */
  private lastContest: Contest | null = null;
  /** The result that was last told. */
  private told: string | null = null;
  /** The hand so far, in the sims' codes. */
  private simMoves: [seat: number, code: number][] = [];

  constructor(
    id: string,
    config: Config,
    seats: TrucoSeat[],
    speed: "normal" | "fast" | "instant",
    teamNames: [string, string] | null,
    lesson: Deals | null,
  ) {
    if (seats.length !== playersOf(config.format))
      throw invalid(`this match needs ${playersOf(config.format)} seats`);
    super(id, seats, speed);
    this.config = config;
    this.teamNames =
      teamNames ?? (sample(luck.rng, TEAM_LABELS, 2).map((t) => t.en) as [string, string]);
    this.lesson = lesson;
    this.match = new Match(config, lesson?.dealer ?? null);
  }

  // --- requests ---------------------------------------------------------------------------

  act(token: string, action: Action, look: number | null, since: number | null): GameView {
    const seat = this.seen(token, look);
    this.checkRunning();
    this.move(seat, action);
    this.runBots();
    this.touch();
    return this.show(seat, look, since);
  }

  /** Interactive: a signal that is seen while it lasts. */
  signal(
    token: string,
    made: { signal: Signal; spot: BodySpot; duration_ms: number; target: number | null },
    look: number | null,
    since: number | null,
  ): GameView {
    const seat = this.seen(token, look);
    if (this.ended) throw new GameError("the game is over");
    const warnings = [...this.match.warnings];
    const hands = this.match.history.length;
    try {
      if (SPOTS[made.signal] !== made.spot)
        throw new IllegalMove(`${made.signal} is not made on the ${made.spot}`);
      this.match.signal({ seat, start_ms: luck.now(), ...made });
    } catch (e) {
      this.refused("signal_rejected", { seat }, e);
    }
    this.log("signal", { seat, duration_ms: made.duration_ms });
    this.stats.move(seat, "signal");
    for (const team of [0, 1])
      if (this.match.warnings[team] > warnings[team]) {
        this.event({ seat, kind: "interference" });
        this.log("interference", { seat, team }, "warn");
      }
    this.afterChange(hands);
    this.stats.score(contestsOf(this.tableHand));
    if (this.stepEvents.length) this.commit(seat);
    this.runBots();
    this.touch();
    return this.show(seat, look, since);
  }

  /** What a bot of the page knows of the hand. */
  botState(token: string): BotState {
    return this.stateOf(this.seen(token));
  }

  /**
   * A bot of the page moves. Null: its sim can't hold the hand, and the engine's moves for it. If
   * the turn goes to another one whose token is in `then`, its state comes along.
   */
  botAct(token: string, wanted: number | null, then: readonly string[]): BotState {
    const seat = this.seen(token);
    const { hand } = this.match;
    if (this.finished || !this.started || hand?.toAct !== seat)
      throw new GameError("not this seat's turn");
    if (wanted === null) {
      if (this.seats[seat].client_bot === null) throw forbidden("not a client-side bot's seat");
      this.botMove(seat);
    } else {
      const signal = this.botSignals(seat).find((s) => signalCode(s) === wanted);
      const action = hand.actionsFor(seat).find((a) => simCode(a) === wanted);
      if (signal) this.makeBotSignal(seat, signal);
      else if (action) this.move(seat, action);
      else throw new GameError(`illegal move ${wanted}`);
    }
    this.runBots();
    this.touch();
    const state = this.stateOf(seat);
    const turn = state.to_act;
    if (turn !== null && turn !== seat) {
      const { client_bot, token: other } = this.seats[turn];
      if (client_bot !== null && other !== null && then.includes(other))
        state.next = this.stateOf(turn);
    }
    return state;
  }

  // --- the page's bots ----------------------------------------------------------------------

  private botSignals(seat: number): readonly Signal[] {
    if (this.seats[seat].client_bot === null) return [];
    return this.simContest(seat)?.botSignals(seat) ?? [];
  }

  /** It is no move of the game, as a person's isn't: it has no event and no step. */
  private makeBotSignal(seat: number, signal: Signal): void {
    this.simContest(seat)!.botSignal(seat, signal);
    this.simMoves.push([seat, signalCode(signal)]);
    this.stats.move(seat, "signal");
    this.log("bot_signal", { seat });
  }

  /** The hand or duel that `seat` plays, if the sims can hold it: they have no flor to sing. */
  private simContest(seat: number): Contest | null {
    const { hand } = this.match;
    const contest = isPicaPica(hand) ? hand.current : hand;
    return contest?.seats.includes(seat) && contest.florTurn === null ? contest : null;
  }

  private stateOf(seat: number): BotState {
    if (this.seats[seat].client_bot === null) throw forbidden("not a client-side bot's seat");
    const { hand, score } = this.match;
    const contest = this.simContest(seat);
    const toAct = this.finished ? null : (hand?.toAct ?? null);
    const mine = toAct === seat;
    const duel = contest?.picaPica ?? false;
    /** A duel has no signals, and the others' are private: only what this seat noticed. */
    const shows = (who: number, code: number) => code < SIGNAL_BASE || (who === seat && !duel);
    const legal = mine ? hand!.actionsFor(seat).map(simCode) : [];
    const signals = mine ? this.botSignals(seat).map(signalCode) : [];
    const state: Required<BotState> = {
      seat,
      version: this.version,
      players: this.seats.length,
      target: this.config.scoring.target,
      to_act: toAct,
      finished: this.finished,
      legal: [...legal.filter((c) => c !== null && shows(seat, c)), ...signals]
        .map(Number)
        .sort((a, b) => a - b),
      falta: this.simFalta(contest),
      next: null,
      opener: null,
      score: [...score],
      hand: [],
      moves: [],
      points: [0, 0],
      said: this.seats.map(() => -1),
      seen: [],
      mates: {},
      duel: [],
      flor: false,
    };
    if (!contest) return state;
    const ids = (s: number) => contest.dealt.get(s)!.map(cardId);
    const { envido } = contest;
    if (envido?.accepted) for (const [s, n] of envido.tallies) state.said[s] = n ?? -1;
    Object.assign(state, {
      opener: contest.opener,
      score: this.simScore(contest),
      hand: ids(seat),
      moves: this.simMoves.filter(([s, c]) => contest.seats.includes(s) && shows(s, c)),
      points: [...contest.points],
      duel: duel ? contest.seats.toSorted((a, b) => teamOf(a) - teamOf(b)) : [],
      flor: !!contest.flor?.sung.length,
    });
    if (duel) return state;
    state.seen = contest.signalsSeen(seat).map((s) => [s.seat, SIGNALS.indexOf(s.signal), s.round]);
    for (const s of contest.seats)
      if (s !== seat && teamOf(s) === teamOf(seat) && this.seats[s].client_bot !== null)
        state.mates[s] = ids(s);
    return state;
  }

  /**
   * Where a pica-pica hand scores the difference no duel ends the match, but a sim's would: they
   * are told a score far enough from the target, with the same lead.
   */
  private simScore({ picaPica, scores }: Contest): number[] {
    const { scoring } = this.config;
    if (!picaPica || !byDifference(scoring)) return [...scores];
    const excess = Math.max(0, Math.max(...scores) + SIM_DUEL_MAX - (scoring.target - 1));
    return scores.map((s) => Math.max(0, s - excess));
  }

  /** `BotState.falta`: 0 is the rulebook's, and -1 what its winner lacks. */
  private simFalta(contest: Contest | null): number {
    const { falta, target } = this.config.scoring;
    if (contest?.picaPica) return PICA_PICA_FALTA_ENVIDO;
    if (falta === "match") return -1;
    return falta === "leader" ? target - Math.max(...(contest?.scores ?? this.match.score)) : 0;
  }

  // --- what is on the table -------------------------------------------------------------------

  /** The hand being played, or the last one, until the next deal. */
  get tableHand(): Hand | null {
    return this.match.hand ?? (this.lastContest ? this.match.lastHand : null);
  }

  get contest(): Contest | null {
    const { hand } = this.match;
    return isPicaPica(hand) ? hand.current : (hand ?? this.lastContest);
  }

  cardsOf(seat: number): Card[] {
    const { hand } = this.match;
    if (!isPicaPica(hand)) return [...(this.contest?.hands.get(seat) ?? [])];
    const duel = hand.duels.find((d) => d.seats.includes(seat));
    return [...(duel ?? hand).hands.get(seat)!]; // or its duel hasn't started
  }

  /** What `seat` played this hand, in any of its duels. */
  played(seat: number): Card[] {
    return contestsOf(this.tableHand)
      .flatMap((c) => c.rounds.flat())
      .flatMap(([s, card]) => (s === seat ? [card] : []));
  }

  // --- the platform's -------------------------------------------------------------------------

  get finished(): boolean {
    return this.ended !== null || this.match.result !== null;
  }

  protected override sideOf(seat: number): number {
    return teamOf(seat);
  }

  protected override seen(token: string, look: number | null = null): number {
    const seat = super.seen(token);
    if (look !== null && seatsAcross(seat, this.seats.length).includes(look))
      this.seats[seat].look = look;
    return seat;
  }

  online(seat: number, now: number): boolean {
    return this.isOnline(this.seats[seat], now);
  }

  get canDeal(): boolean {
    return this.started && !this.match.hand && !this.finished;
  }

  protected get dealWait(): number {
    return DEAL_WAIT[this.config.mode][this.speed];
  }

  protected buildView(me: number | null, look: number | null, now: number): GameView {
    return buildView(this, me, look, now);
  }

  /** Signals and looks are live, and no part of a step. */
  protected override stepView(me: number | null, now: number): GameView {
    return { ...this.buildView(me, null, now), signals: [], looks: [] };
  }

  protected addSteps(view: GameView, me: number | null, since: number | null): void {
    const { steps, base } = this.stepsSince(me, since, this.match.hand !== null);
    view.steps = steps.map((step) => toStepView(step, me));
    view.base = base;
  }

  protected botToAct(): number | null {
    const seat = this.match.hand?.toAct ?? null;
    if (seat === null || this.seats[seat].kind !== "bot") return null;
    return this.seats[seat].client_bot !== null && this.pagePlays(seat) ? null : seat;
  }

  private pagePlays(seat: number): boolean {
    const legal = this.simContest(seat)?.actionsFor(seat);
    return !!legal && !legal.some((a) => NOT_IN_SIMS.includes(a.kind));
  }

  /** One that fails plays its first legal move, so the game goes on. */
  protected botMove(seat: number): boolean {
    const hand = this.match.hand!;
    const settings = this.seats[seat].bot ?? (PRESETS[0].settings as Settings);
    try {
      this.move(seat, chooseAction(hand, settings, seat));
      return true;
    } catch (e) {
      const kinds = hand.actionsFor(seat).map((a) => a.kind);
      this.log("bot_failed", { seat, phase: hand.phase, legal: kinds, exc: says(e) }, "error");
    }
    const legal = hand.actionsFor(seat);
    const fallback = legal.find((a) => a.kind === "play") ?? legal[0];
    if (!fallback) return false;
    try {
      this.move(seat, fallback);
      return true;
    } catch (e) {
      this.log("bot_stuck", { seat, exc: says(e) }, "error");
      return false;
    }
  }

  // --- deals and moves ------------------------------------------------------------------------

  private event(event: Parameters<typeof this.happened>[0]): void {
    const { seat, kind, number } = this.happened(event, MAX_EVENTS * 2);
    this.stats.move(seat, kind, number);
  }

  /** A lesson's next cards; null: from the deck. */
  private fixedCards(): Map<number, Card[]> | null {
    if (!this.lesson) return null;
    const atMatchPoint = Math.max(...this.match.score) >= this.config.scoring.target - 1;
    const dealt =
      (atMatchPoint && this.lesson.match_point) || this.lesson.hands[this.match.history.length];
    return dealt ? new Map(dealt.map((ids, seat) => [seat, ids.map(cardOf)])) : null;
  }

  protected deal(): void {
    this.simMoves = [];
    const hand = this.match.deal(this.fixedCards());
    this.lastContest = null;
    const people = new Set(this.seats.flatMap((s, i) => (s.kind === "human" ? [i] : [])));
    if (isPicaPica(hand)) hand.seatPeople(people);
    else hand.people = people;
    const { handKind, dealer, history } = this.match;
    const number = history.length + 1;
    this.stats.deal(number, hand.hands);
    this.noteTurn();
    this.event({ kind: "deal", number, hand_kind: handKind });
    this.commit(null);
    this.log("dealt", { hand_number: number, hand_kind: handKind, dealer });
    this.runBots();
  }

  /** A move the rules don't allow is a request's mistake; anything else is the engine's. */
  private refused(event: string, fields: Record<string, unknown>, e: unknown): never {
    if (!(e instanceof IllegalMove)) throw e;
    this.log(event, { ...fields, reason: e.message }, "warn");
    throw new GameError(e.message);
  }

  private move(seat: number, action: Action): void {
    const { match } = this;
    const { kind, card, number } = action;
    const hands = match.history.length;
    const scoreBefore = [...match.score];
    // A new duel may start with the move: what it changed is in the ones there were.
    const before = contestsOf(this.tableHand).map((contest) => ({
      contest,
      envido: contest.envido,
      flores: contest.flor?.results.length ?? 0,
      results: contest.results.length,
    }));
    const contests = before.map((b) => b.contest);
    const flor = contests.find((c) => c.florTurn === seat);
    const mine = contests.find((c) => c.seats.includes(seat) && !c.finished);
    const call = flor ? null : mine?.pendingCall();
    const refused = kind === "no_quiero" && call?.family === "truco" ? call.chanter : null;
    try {
      match.play(action, seat);
    } catch (e) {
      this.refused("action_rejected", { seat, kind }, e);
    }
    const by = this.seats[seat].kind;
    this.log("action", { seat, by, kind, card: card && cardName(card as Card), number });
    if (!flor) this.recordMove(seat, action);
    // The sims have no flor: to them, the envido that it voids was never sung.
    else if (kind === "flor")
      this.simMoves = this.simMoves.filter(([s, c]) => !flor.seats.includes(s) || !isCall(c, 42));

    let upheld: boolean | null = null;
    if (kind === "claim") {
      upheld = contests.map((c) => c.claims.at(-1)).find((c) => c?.seat === seat)?.upheld ?? null;
      const score_after = [...match.score];
      this.log("claim", { seat, upheld, score_before: scoreBefore, score_after });
    }
    // What the call is worth, for everyone to know before it is answered.
    const own = contests.filter((c) => c.seats.includes(seat));
    const stakes = isFlor(kind)
      ? own.map((c) => c.florStakes()).find((s) => s)
      : isEnvido(kind)
        ? own.map((c) => c.envidoStakes()).find((s) => s)
        : null;
    this.event({ seat, kind, card, number, upheld, stakes: stakes ?? null });

    if (refused !== null && mine!.truco.level > 1) this.noteRefused(mine!, refused);
    for (const { contest, results } of before)
      for (let i = results; i < contest.results.length; i++) {
        const { team, seat: top } = roundWinner(contest.rounds[i]);
        this.event({ seat: team === null ? null : top, kind: "round", number: i + 1 });
        this.noteAnchos(contest.rounds[i]);
      }
    for (const { contest, envido, flores } of before) {
      if (contest.envido && !envido) this.envidoResolved(contest);
      contest.flor?.results.slice(flores).forEach((result) => this.florResolved(result));
    }
    this.afterChange(hands);
    this.stats.score(contestsOf(this.tableHand));
    this.noteTurn();
    this.commit(seat);
  }

  /** Keeps it in the sims' codes. */
  private recordMove(seat: number, action: Action): void {
    if (action.kind === "accept_apology" || action.kind === "challenge") {
      // The last call was withdrawn (10.3, 12.3): it goes on as if it was never sung.
      const last = this.simMoves.findLastIndex(([, c]) => isCall(c));
      if (last >= 0) this.simMoves.splice(last, 1);
      return;
    }
    // To cover is to fold for the sims: the player leaves the hand either way (8.1).
    const code = simCode(action.kind === "cover" ? act("fold") : action);
    if (code !== null) this.simMoves.push([seat, code]);
  }

  /** What a move ended; `hands` is how many had ended before it. */
  private afterChange(hands: number): void {
    const { match } = this;
    const score = [...match.score];
    if (match.history.length > hands) {
      const points = [...match.history.at(-1)!.points];
      this.event({ kind: "hand_end", points });
      this.log("hand_finished", { points, score });
    }
    if (!match.hand) this.lastContest ??= contestsOf(match.lastHand).at(-1) ?? null;
    const { result } = match;
    const now = result && JSON.stringify(result);
    if (now === this.told) return;
    this.told = now;
    if (!result) return this.log("result_cleared", { score }); // by a claim
    this.event({ kind: "result", points: score });
    this.log("finished", { result: result.kind, winner: result.winner, score });
  }

  private envidoResolved(contest: Contest): void {
    const { calls, accepted, team, points, tallies, winner_seat } = contest.envido!;
    const won = winner_seat === null ? null : (tallies.get(winner_seat) ?? null);
    const { opener } = contest;
    if (won === 33 && winner_seat === opener && tally(contest.dealt.get(opener)!) === 33)
      this.stats.move(opener, "perfect_envido");
    this.log("envido_resolved", { calls, accepted, team, points, winner_seat });
    this.event({
      seat: winner_seat,
      kind: "envido_resolved",
      points: [0, 1].map((t) => (t === team ? points : 0)),
      number: won,
      tallies: accepted ? this.seats.map((_, s) => tallies.get(s) ?? null) : null,
    });
  }

  private florResolved({ calls, accepted, team, points, winner_seat, value }: FlorResult): void {
    this.log("flor_resolved", { calls, accepted, team, points });
    this.event({
      seat: winner_seat,
      kind: "flor_resolved",
      team,
      points: [0, 1].map((t) => (t === team ? points : 0)),
      number: value,
    });
  }

  // --- only for the stats -----------------------------------------------------------------------

  /** Whose turn to play it is, where a player has partners to make signals to. */
  private noteTurn(): void {
    const { hand } = this.match;
    if (!hand || isPicaPica(hand) || this.seats.length === 2) return;
    if (hand.phase === "playing" && hand.toAct === hand.turn) this.stats.turn(hand.turn);
  }

  /** A retruco or a vale cuatro of `chanter` got a no quiero. */
  private noteRefused(contest: Contest, chanter: number): void {
    if (bestRank(contest.dealt.get(chanter)!) <= BAD_CARD) this.stats.move(chanter, "bluff_won");
    // In the last round, with a four as the only card left: the worst there is.
    const left = contest.hands.get(chanter)!;
    if (contest.results.length === 2 && left.length === 1 && left[0].number === 4)
      this.stats.move(chanter, "master_of_deceit");
  }

  /** The ancho of swords beat a rival's ancho of clubs (Annex A). */
  private noteAnchos(round: readonly Play[]): void {
    const who = (card: Card) => round.find(([, c]) => sameCard(c, card))?.[0];
    const sword = who({ number: 1, suit: "sword" });
    const club = who({ number: 1, suit: "club" });
    if (sword !== undefined && club !== undefined && teamOf(sword) !== teamOf(club))
      this.stats.move(sword, "duel_of_anchos");
  }

  describe(): string {
    const { match, contest, config } = this;
    const cards = (list: readonly Card[]) => list.map(cardName).join(", ");
    const lines = [
      `game ${this.id}: ${config.format} ${config.mode}, target ${config.scoring.target}`,
      `score ${match.score}, hand ${match.history.length + (match.hand ? 1 : 0)} (${match.handKind})`,
      `version ${this.version}, deal at ${this.dealAt}, result ${JSON.stringify(match.result)}, ended ${JSON.stringify(this.ended)}`,
      ...this.seats.map((s, i) => {
        const who = `${s.name} [${s.client_bot ?? s.kind}]`;
        return `  seat ${i} team ${teamOf(i)} ${who}: hand [${cards(this.cardsOf(i))}] played [${cards(this.played(i))}]`;
      }),
    ];
    if (contest) {
      const { phase, toAct, results } = contest;
      lines.push(`phase ${phase}, to act ${toAct}, rounds won by ${JSON.stringify(results)}`);
      if (toAct !== null)
        lines.push(`its legal moves: ${contest.actionsFor(toAct).map((a) => JSON.stringify(a))}`);
    }
    return [...lines, "last events:", ...this.events.slice(-15).map((e) => JSON.stringify(e))].join(
      "\n",
    );
  }
}
saved("truco.table", TrucoTable);
