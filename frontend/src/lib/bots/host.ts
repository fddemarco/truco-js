/**
 * Client-side bots at a real table: the host's browser plays their seats (strict pica-pica).
 *
 * The server keeps the game and sends each bot's seat what it knows in the sim's codes
 * (`GET /api/games/{id}/bot`: its cards, the score at the deal, every move, the points, the
 * tantos said). `rebuild` turns that into a sim `Duel`: the rival's unplayed cards are unknown,
 * so it deals them at random among those consistent with what happened (same legal moves, same
 * points, same tantos said); bots only see an `Observation`, which hides them again anyway.
 * `HostBots` asks for the state when a bot's turn comes, picks the move and sends it.
 */
import { api, type BotState } from "$lib/api/client";
import { log } from "$lib/log";
import { build, Observation, observe, type Bot } from "./bots/index.ts";
import { Duel } from "./sim/duel.ts";
import { Rng } from "./sim/rng.ts";
import { ROSTER } from "./roster.ts";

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

export type HostedBot = { token: string; name: string };

/** The client-side bots this browser plays in one game. */
export class HostBots {
  private readonly gameId: string;
  private readonly seats: Map<number, { token: string; bot: Bot }> = new Map();
  private readonly rng = new Rng(Date.now() >>> 0);
  private busy = false;

  constructor(gameId: string, hosted: Record<number, HostedBot>) {
    this.gameId = gameId;
    for (const [seat, h] of Object.entries(hosted)) {
      const rated = ROSTER.find((r) => r.key === h.name);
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

  /** If `seat` is one of ours and it is its turn, play its move. True if it moved. */
  async play(seat: number): Promise<boolean> {
    const hosted = this.seats.get(seat);
    if (!hosted || this.busy) return false;
    this.busy = true;
    try {
      const headers = { "X-Seat-Token": hosted.token };
      const params = { path: { game_id: this.gameId }, header: headers };
      const got = await api.GET("/api/games/{game_id}/bot", { params });
      if (!got.data) return false;
      const action = decide(hosted.bot, got.data, this.rng);
      if (action === null) return false;
      const sent = await api.POST("/api/games/{game_id}/bot", { params, body: { action } });
      log.info("bots.host_move", { game_id: this.gameId, seat, action, ok: !!sent.data });
      return !!sent.data;
    } catch {
      return false; // offline: the next poll tries again
    } finally {
      this.busy = false;
    }
  }
}
