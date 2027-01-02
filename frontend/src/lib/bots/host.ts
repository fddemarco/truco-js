/**
 * Client-side bots at a real table: the host's browser plays their seats, in every format and
 * mode (docs/adr/0010-client-side-bots-play-every-mode.md). One against
 * one the rated bots play (`roster.ts`); with partners, the team bots (`teams.ts`), and each
 * duel of a pica-pica hand is played one against one by the same seat (`Hosted.solo`).
 *
 * The server keeps the game and sends each bot's seat what it knows in the sim's codes
 * (`GET /api/games/{id}/bot`: its cards, the score at the deal, every move, the points, the
 * tallies said). `rebuild` turns that into a sim `Duel`: the rival's unplayed cards are unknown,
 * so it deals them at random among those consistent with what happened (same legal moves, same
 * points, same tallies said); bots only see an `Observation`, which hides them again anyway.
 * `HostBots` asks for the state when a bot's turn comes, picks the move and sends it. The
 * answer to a move brings the state of whichever of our bots plays next (`then`, `next`), so a
 * run of bot moves costs one request each.
 *
 * With partners, `rebuildTeamTable` does the same on a sim `TeamTable`: every other seat's unplayed cards
 * are dealt at random among those that replay the moves, but for the partners this browser plays
 * too, whose cards it knows (`mates`; only the champion that shares its cards reads them); the server sends only this seat's own
 * signals among the moves and, apart, the signals it noticed (`seen`), which replace the sim's.
 *
 * The sims play by the strict rulebook, with the table's falta envido. They have no flor: the
 * server sings and answers it, and then says the envido is over (`flor`). When no deal replays the hand (a call out of turn) the bot has no answer: `HostBots` sends no action and the server's
 * bot plays that move. The server also plays by itself what the sims don't know at all
 * (declaring the envido, a pardon, an objection).
 */
import { api, type BotState } from "$lib/api/client";
import { log } from "$lib/log";
import { build, Observation, observe, type Bot } from "./bots/index.ts";
import { observeTeam, TeamObservation, type TeamBot } from "./bots/team.ts";
import { Duel } from "./sim/duel.ts";
import { isSignal, TeamTable } from "./sim/teamTable.ts";
import { Rng } from "./sim/rng.ts";
import { botSpec, CHAMPION, ratedBot } from "./roster.ts";
import { buildChampion, buildNet } from "./teamChampions.ts";
import { buildTeamBot, isShared, signalsKey, soloSpec, teamChampion, teamNet } from "./teams.ts";

type State = Pick<
  BotState,
  | "seat"
  | "target"
  | "opener"
  | "score"
  | "hand"
  | "moves"
  | "points"
  | "said"
  | "to_act"
  | "falta"
  | "flor"
>;

/**
 * A duel of a pica-pica hand (`duel`: its two seats, team 0's first) as the one against one
 * sim seats it, each player at their team's number. Any other state comes back as it is.
 */
export function duelState(s: BotState): BotState {
  if (!s.duel.length) return s;
  const at = (seat: number | null) => (seat === null ? null : seat % 2);
  return {
    ...s,
    seat: s.seat % 2,
    to_act: at(s.to_act),
    opener: at(s.opener),
    moves: s.moves.map(([seat, a]) => [seat % 2, a]),
    said: s.duel.map((seat) => s.said[seat]),
    players: 2,
    duel: [],
  };
}

const TRIES = 4000;

function replays(d: Duel, s: State, cards: number[], legal: number[]): boolean {
  d.deal(cards, s.opener!, s.score[0], s.score[1], s.target);
  for (const [seat, action] of s.moves) {
    if (d.finished || d.toAct !== seat) return false;
    const n = d.legal(legal);
    let ok = false;
    for (let i = 0; i < n; i++) if (legal[i] === action) ok = true;
    if (!ok) return false;
    d.apply(action);
  }
  return !d.finished && d.toAct === s.seat;
}

/**
 * The hand as a sim duel the bot's seat can act in, or null if no deal of the rival's hidden
 * cards replays it. `strict` = false accepts a deal that replays the moves even if the points
 * or tallies differ (custom call points, a lie in the envido); the server's are
 * what the bot sees either way.
 */
export function rebuild(s: State, rng: Rng, strict = true): Duel | null {
  if (s.opener === null || s.opener === undefined || s.to_act !== s.seat) return null;
  const rival = 1 - s.seat;
  const shown = s.moves.filter(([seat, a]) => seat === rival && a < 40).map(([, a]) => a);
  const known = new Set([...s.hand, ...shown]);
  const unseen = Array.from({ length: 40 }, (_, i) => i).filter((c) => !known.has(c));
  const d = new Duel();
  d.falta = s.falta;
  d.noEnvido = s.flor;
  const legal: number[] = [];
  for (let t = 0; t < TRIES; t++) {
    const hidden = [...shown];
    const pool = [...unseen];
    while (hidden.length < 3) hidden.push(pool.splice(rng.int(pool.length), 1)[0]);
    const cards = s.seat === 0 ? [...s.hand, ...hidden] : [...hidden, ...s.hand];
    if (!replays(d, s, cards, legal)) continue;
    if (!strict) {
      d.points.set(s.points);
      d.said.set(s.said);
      return d;
    }
    if (s.flor) {
      // The flor's points are the server's: the sim plays none.
      d.points.set(s.points);
      return d;
    }
    if (d.points[0] !== s.points[0] || d.points[1] !== s.points[1]) continue;
    if (d.said[rival] !== s.said[rival]) continue;
    return d;
  }
  return strict ? rebuild(s, rng, false) : null;
}

/** The bot's move for its seat in `s`, one of `s.legal`; null when its sim can't tell (the
 * server's bot plays that move). */
export function decide(bot: Bot, s: BotState, rng: Rng): number | null {
  const d = rebuild(s, rng);
  if (d) {
    const action = bot.act(observe(d, s.seat, new Observation()), rng);
    if (s.legal.includes(action)) return action;
  }
  log.info("bots.host_fallback", { seat: s.seat, rebuilt: d !== null });
  return null;
}

type TeamState = State & Pick<BotState, "players" | "seen" | "legal" | "mates">;

const TEAM_TRIES = 400;

function replaysTeamTable(m: TeamTable, s: TeamState, cards: number[], legal: number[]): boolean {
  m.deal(cards, s.players, s.opener!, s.score[0], s.score[1], s.target);
  for (const [seat, action] of s.moves) {
    if (m.finished || m.toAct !== seat) return false;
    const n = m.legal(legal);
    let ok = false;
    for (let i = 0; i < n; i++) if (legal[i] === action) ok = true;
    if (!ok) return false;
    if (isSignal(action)) m.forceSeen = 0; // who noticed comes from the server (`seen`)
    m.apply(action);
  }
  return !m.finished && m.toAct === s.seat;
}

/**
 * The hand as a sim team table the bot's seat can act in, or null if no deal of the hidden cards
 * replays it. Prefers a deal that gives the same points and tallies said; either way the
 * server's points, tallies said and the signals this seat noticed are what the bot sees.
 */
export function rebuildTeamTable(s: TeamState, rng: Rng): TeamTable | null {
  if (s.opener === null || s.opener === undefined || s.to_act !== s.seat) return null;
  const n = s.players;
  // What is known of each hand: the bots' own partners' (`mates`), and the cards the others played.
  const shown: number[][] = Array.from({ length: n }, (_, seat) => [...(s.mates[seat] ?? [])]);
  for (const [seat, a] of s.moves)
    if (a < 40 && seat !== s.seat && !s.mates[seat]) shown[seat].push(a);
  const known = new Set([...s.hand, ...shown.flat()]);
  const unseen = Array.from({ length: 40 }, (_, i) => i).filter((c) => !known.has(c));
  const m = new TeamTable();
  // Interactive signals are gestures at the table, not moves: the bot has none to make.
  if (!s.legal.some(isSignal) && !s.moves.some(([, a]) => isSignal(a))) m.signalsPerTurn = 0;
  m.falta = s.falta;
  m.noEnvido = s.flor;
  const legal: number[] = [];
  let fallback: number[] | null = null;
  let matched = false;
  for (let t = 0; t < TEAM_TRIES; t++) {
    const pool = [...unseen];
    const cards: number[] = [];
    for (let seat = 0; seat < n; seat++) {
      const hand = seat === s.seat ? [...s.hand] : [...shown[seat]];
      while (hand.length < 3) hand.push(pool.splice(rng.int(pool.length), 1)[0]);
      cards.push(...hand);
    }
    if (!replaysTeamTable(m, s, cards, legal)) continue;
    fallback ??= cards;
    let same = s.flor || (m.points[0] === s.points[0] && m.points[1] === s.points[1]);
    for (let seat = 0; same && seat < n; seat++) same = m.said[seat] === (s.said[seat] ?? -1);
    if ((matched = same)) break;
  }
  if (!fallback) return null;
  if (!matched) replaysTeamTable(m, s, fallback, legal);
  m.points[0] = s.points[0];
  m.points[1] = s.points[1];
  for (let seat = 0; seat < n; seat++) m.said[seat] = s.said[seat] ?? -1;
  m.nSeen = 0;
  for (const [who, signal, round] of s.seen) {
    const k = m.nSeen++;
    m.seenBy[k] = s.seat;
    m.seenSeat[k] = who;
    m.seenSignal[k] = signal;
    m.seenRound[k] = round;
  }
  return m;
}

/** A team bot's move for its seat in `s`, one of `s.legal`, or null as in `decide`. */
export function decideTeam(bot: TeamBot, s: BotState, rng: Rng): number | null {
  const m = rebuildTeamTable(s, rng);
  if (m) {
    const action = bot.act(observeTeam(m, s.seat, new TeamObservation()), rng);
    if (s.legal.includes(action)) return action;
  }
  log.info("bots.host_fallback", { seat: s.seat, rebuilt: m !== null, players: s.players });
  return null;
}

export type HostedBot = { token: string; name: string };

/** A seat's bot: who plays it one against one (a whole match or a duel), and with partners.
 * `shared` plays instead of `team` while the state brings every partner's cards. */
type Hosted = { token: string; solo: Bot; team: TeamBot | null; shared: TeamBot | null };

/** The one against one and team players of a `client_bot` name. The champion is each mode's
 * own: whoever sits as one champion plays as the other, at the same level, where the table asks
 * for it, and so does one of the other nets (`TEAM_NETS`). */
function hosted(h: HostedBot, players: number): Hosted | null {
  const name = signalsKey(h.name);
  const champion = buildChampion(name, players);
  const net = teamNet(name);
  const own = champion ?? buildNet(name, players) ?? buildTeamBot(h.name);
  const solo1 = net ? CHAMPION.key + (net.level ? `~${net.level}` : "") : null;
  const rated =
    champion || net
      ? (ratedBot(solo1 ?? name.replace(teamChampion(), CHAMPION.key)) ?? CHAMPION).spec
      : botSpec(h.name);
  if (!own && !rated) return null;
  const solo = build(rated ?? soloSpec(h.name)!);
  const team = own ?? (players > 2 ? buildChampion(teamChampion(), players) : null);
  solo.reset?.();
  const shared = isShared(h.name) ? buildChampion(h.name, players) : null;
  team?.reset?.();
  shared?.reset?.();
  return { token: h.token, solo, team, shared };
}

/** The client-side bots this browser plays in one game. */
export class HostBots {
  private readonly gameId: string;
  private readonly names: Map<number, HostedBot>;
  private readonly seats = new Map<number, Hosted | null>();
  private readonly rng = new Rng(Date.now() >>> 0);
  private busy = false;
  /** The state our last move's answer brought, when the turn is still one of our bots'. */
  private kept: BotState | null = null;

  constructor(gameId: string, hosted: Record<number, HostedBot>) {
    this.gameId = gameId;
    this.names = new Map(Object.entries(hosted).map(([seat, h]) => [Number(seat), h]));
  }

  has(seat: number | null | undefined): boolean {
    return seat !== null && seat !== undefined && this.names.has(seat);
  }

  /** The cards one of ours was dealt this hand, in the sim's codes. */
  async hand(seat: number): Promise<number[] | null> {
    const token = this.names.get(seat)?.token;
    if (!token) return null;
    const { data } = await api.GET("/api/games/{game_id}/bot", {
      params: { path: { game_id: this.gameId }, header: { "X-Seat-Token": token } },
    });
    return data?.hand ?? null;
  }

  /** The seat's bot, built when it first plays (the table's size is known by then). */
  private bot(seat: number, players: number): Hosted | null {
    let bot = this.seats.get(seat);
    if (bot === undefined) {
      const h = this.names.get(seat)!;
      bot = hosted(h, players);
      this.seats.set(seat, bot);
      if (!bot) log.warn("bots.host_unknown", { game_id: this.gameId, seat, name: h.name });
    }
    return bot;
  }

  /** The bot's move in `state`, or null to leave it to the server's bot. */
  private decide(seat: number, state: BotState): number | null {
    const bot = this.bot(seat, state.players);
    if (!bot) return null;
    if (state.players === 2 || state.duel.length)
      return decide(bot.solo, duelState(state), this.rng);
    const whole = Object.keys(state.mates).length === state.players / 2 - 1;
    const team = (whole && bot.shared) || bot.team;
    return team ? decideTeam(team, state, this.rng) : null;
  }

  /**
   * If `seat` is one of ours and it is its turn, play its move. Returns whose turn it is after
   * the move (null: nobody's, the hand is over), or undefined if it didn't move.
   */
  async play(seat: number): Promise<number | null | undefined> {
    const token = this.names.get(seat)?.token;
    if (!token || this.busy) return undefined;
    this.busy = true;
    try {
      const headers = { "X-Seat-Token": token };
      const params = { path: { game_id: this.gameId }, header: headers };
      const kept = this.kept?.seat === seat ? this.kept : null;
      this.kept = null; // used once: after a refused move the server is asked again
      const state = kept ?? (await api.GET("/api/games/{game_id}/bot", { params })).data;
      if (state?.to_act !== seat) return undefined;
      const action = this.decide(seat, state);
      const then = [...this.names].filter(([s]) => s !== seat).map(([, h]) => h.token);
      const sent = await api.POST("/api/games/{game_id}/bot", { params, body: { action, then } });
      log.info("bots.host_move", { game_id: this.gameId, seat, action, ok: !!sent.data });
      if (!sent.data) return undefined;
      if (sent.data.finished) return null;
      this.kept = sent.data.to_act === seat ? sent.data : (sent.data.next ?? null);
      return sent.data.to_act ?? null;
    } catch {
      return undefined; // offline: the next poll tries again
    } finally {
      this.busy = false;
    }
  }
}
