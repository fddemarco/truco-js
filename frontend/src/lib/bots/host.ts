/**
 * Client-side bots at a real table: the host's browser plays their seats (strict pica-pica,
 * and with partners, strict parejas and redonda: `teams.ts`).
 *
 * The server keeps the game and sends each bot's seat what it knows in the sim's codes
 * (`GET /api/games/{id}/bot`: its cards, the score at the deal, every move, the points, the
 * tantos said). `rebuild` turns that into a sim `Duel`: the rival's unplayed cards are unknown,
 * so it deals them at random among those consistent with what happened (same legal moves, same
 * points, same tantos said); bots only see an `Observation`, which hides them again anyway.
 * `HostBots` asks for the state when a bot's turn comes, picks the move and sends it. The
 * answer to a move brings the state of whichever of our bots plays next (`then`, `next`), so a
 * run of bot moves costs one request each.
 *
 * With partners, `rebuildMesa` does the same on a sim `Mesa`: every other seat's unplayed cards
 * are dealt at random among those that replay the moves; the server sends only this seat's own
 * señas among the moves and, apart, the señas it noticed (`seen`), which replace the sim's.
 */
import { api, type BotState } from "$lib/api/client";
import { log } from "$lib/log";
import { build, Observation, observe, type Bot } from "./bots/index.ts";
import { observeTeam, TeamObservation, type TeamBot } from "./bots/team.ts";
import { Duel } from "./sim/duel.ts";
import { isSena, Mesa } from "./sim/mesa.ts";
import { Rng } from "./sim/rng.ts";
import { ratedBot } from "./roster.ts";
import { buildTeamBot } from "./teams.ts";

type State = Pick<
  BotState,
  "seat" | "target" | "mano" | "score" | "hand" | "moves" | "points" | "said" | "to_act"
>;

const TRIES = 4000;

function replays(d: Duel, s: State, cards: number[], legal: number[]): boolean {
  d.deal(cards, s.mano!, s.score[0], s.score[1], s.target);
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
 * The mano as a sim duel the bot's seat can act in, or null if no deal of the rival's hidden
 * cards replays it (then the caller falls back to a legal move). `strict` = false accepts a
 * deal that replays the moves even if the points or tantos differ.
 */
export function rebuild(s: State, rng: Rng, strict = true): Duel | null {
  if (s.mano === null || s.mano === undefined || s.to_act !== s.seat) return null;
  const rival = 1 - s.seat;
  const shown = s.moves.filter(([seat, a]) => seat === rival && a < 40).map(([, a]) => a);
  const known = new Set([...s.hand, ...shown]);
  const unseen = Array.from({ length: 40 }, (_, i) => i).filter((c) => !known.has(c));
  const d = new Duel();
  const legal: number[] = [];
  for (let t = 0; t < TRIES; t++) {
    const hidden = [...shown];
    const pool = [...unseen];
    while (hidden.length < 3) hidden.push(pool.splice(rng.int(pool.length), 1)[0]);
    const cards = s.seat === 0 ? [...s.hand, ...hidden] : [...hidden, ...s.hand];
    if (!replays(d, s, cards, legal)) continue;
    if (!strict) return d;
    if (d.points[0] !== s.points[0] || d.points[1] !== s.points[1]) continue;
    if (d.said[rival] !== s.said[rival]) continue;
    return d;
  }
  return strict ? rebuild(s, rng, false) : null;
}

/** The bot's move for its seat in `s`: always one of `s.legal`. */
export function decide(bot: Bot, s: BotState, rng: Rng): number | null {
  if (s.to_act !== s.seat || !s.legal.length) return null;
  const d = rebuild(s, rng);
  if (d) {
    const action = bot.act(observe(d, s.seat, new Observation()), rng);
    if (s.legal.includes(action)) return action;
  }
  log.warn("bots.host_fallback", { seat: s.seat, rebuilt: d !== null });
  return s.legal.find((a) => a < 40) ?? s.legal[0];
}

type TeamState = State & Pick<BotState, "players" | "seen">;

const TEAM_TRIES = 400;

function replaysMesa(m: Mesa, s: TeamState, cards: number[], legal: number[]): boolean {
  m.deal(cards, s.players, s.mano!, s.score[0], s.score[1], s.target);
  for (const [seat, action] of s.moves) {
    if (m.finished || m.toAct !== seat) return false;
    const n = m.legal(legal);
    let ok = false;
    for (let i = 0; i < n; i++) if (legal[i] === action) ok = true;
    if (!ok) return false;
    if (isSena(action)) m.forceSeen = 0; // who noticed comes from the server (`seen`)
    m.apply(action);
  }
  return !m.finished && m.toAct === s.seat;
}

/**
 * The mano as a sim mesa the bot's seat can act in, or null if no deal of the hidden cards
 * replays it. Prefers a deal that gives the same points and tantos said; either way the
 * server's points, tantos said and the señas this seat noticed are what the bot sees.
 */
export function rebuildMesa(s: TeamState, rng: Rng): Mesa | null {
  if (s.mano === null || s.mano === undefined || s.to_act !== s.seat) return null;
  const n = s.players;
  const shown: number[][] = Array.from({ length: n }, () => []);
  for (const [seat, a] of s.moves) if (a < 40 && seat !== s.seat) shown[seat].push(a);
  const known = new Set([...s.hand, ...shown.flat()]);
  const unseen = Array.from({ length: 40 }, (_, i) => i).filter((c) => !known.has(c));
  const m = new Mesa();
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
    if (!replaysMesa(m, s, cards, legal)) continue;
    fallback ??= cards;
    let same = m.points[0] === s.points[0] && m.points[1] === s.points[1];
    for (let seat = 0; same && seat < n; seat++) same = m.said[seat] === (s.said[seat] ?? -1);
    if ((matched = same)) break;
  }
  if (!fallback) return null;
  if (!matched) replaysMesa(m, s, fallback, legal);
  m.points[0] = s.points[0];
  m.points[1] = s.points[1];
  for (let seat = 0; seat < n; seat++) m.said[seat] = s.said[seat] ?? -1;
  m.nSeen = 0;
  for (const [who, sena, ronda] of s.seen) {
    const k = m.nSeen++;
    m.seenBy[k] = s.seat;
    m.seenSeat[k] = who;
    m.seenSena[k] = sena;
    m.seenRonda[k] = ronda;
  }
  return m;
}

/** A team bot's move for its seat in `s`: always one of `s.legal`. */
export function decideTeam(bot: TeamBot, s: BotState, rng: Rng): number | null {
  if (s.to_act !== s.seat || !s.legal.length) return null;
  const m = rebuildMesa(s, rng);
  if (m) {
    const action = bot.act(observeTeam(m, s.seat, new TeamObservation()), rng);
    if (s.legal.includes(action)) return action;
  }
  log.warn("bots.host_fallback", { seat: s.seat, rebuilt: m !== null, players: s.players });
  return s.legal.find((a) => a < 40) ?? s.legal.find((a) => !isSena(a)) ?? s.legal[0];
}

export type HostedBot = { token: string; name: string };

/** The client-side bots this browser plays in one game. */
export class HostBots {
  private readonly gameId: string;
  private readonly seats: Map<
    number,
    | { token: string; bot: Bot; team?: undefined }
    | { token: string; team: TeamBot; bot?: undefined }
  > = new Map();
  private readonly rng = new Rng(Date.now() >>> 0);
  private busy = false;
  /** The state our last move's answer brought, when the turn is still one of our bots'. */
  private kept: BotState | null = null;

  constructor(gameId: string, hosted: Record<number, HostedBot>) {
    this.gameId = gameId;
    for (const [seat, h] of Object.entries(hosted)) {
      if (h.name.startsWith("team:")) {
        const team = buildTeamBot(h.name);
        if (team) {
          team.reset?.();
          this.seats.set(Number(seat), { token: h.token, team });
          continue;
        }
      }
      const rated = ratedBot(h.name);
      if (!rated) {
        log.warn("bots.host_unknown", { game_id: gameId, seat: Number(seat), name: h.name });
        continue;
      }
      const bot = build(rated.spec);
      bot.reset?.();
      this.seats.set(Number(seat), { token: h.token, bot });
    }
  }

  has(seat: number | null | undefined): boolean {
    return seat !== null && seat !== undefined && this.seats.has(seat);
  }

  /**
   * If `seat` is one of ours and it is its turn, play its move. Returns whose turn it is after
   * the move (null: nobody's, the mano is over), or undefined if it didn't move.
   */
  async play(seat: number): Promise<number | null | undefined> {
    const hosted = this.seats.get(seat);
    if (!hosted || this.busy) return undefined;
    this.busy = true;
    try {
      const headers = { "X-Seat-Token": hosted.token };
      const params = { path: { game_id: this.gameId }, header: headers };
      const kept = this.kept?.seat === seat ? this.kept : null;
      this.kept = null; // used once: after a refused move the server is asked again
      const state = kept ?? (await api.GET("/api/games/{game_id}/bot", { params })).data;
      if (!state) return undefined;
      const action = hosted.team
        ? decideTeam(hosted.team, state, this.rng)
        : decide(hosted.bot, state, this.rng);
      if (action === null) return undefined;
      const then = [...this.seats].filter(([s]) => s !== seat).map(([, h]) => h.token);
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
