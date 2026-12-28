/**
 * The champion's whispers at the table: on the player's turn, an aside about what it would play.
 *
 * `Companion` watches the table's view; when it is this seat's turn it asks a `SeatStateSource`
 * for the seat's state in the sim's codes and the champion (`$lib/bots/advisor`, loaded on
 * demand: it brings the bots' tables) for its move. The source is the only part that knows
 * where the game runs: `httpSeatState` asks the API.
 */
import { api, type GameView } from "$lib/api/client";
import type { Advisor, SeatStateSource } from "$lib/bots/advisor";
import { log } from "$lib/log";
import { Whisperer, type Line } from "./whispers";

/** The seat's state from the API (`GET /api/games/{id}/sim`), with its token. */
export function httpSeatState(gameId: string, token: () => string | undefined): SeatStateSource {
  return async () => {
    const t = token();
    if (!t) return null;
    const res = await api.GET("/api/games/{game_id}/sim", {
      params: { path: { game_id: gameId }, header: { "X-Seat-Token": t } },
    });
    return res.data ?? null;
  };
}

/** Whether the view is a moment to whisper: this seat's turn, with moves to make. */
export function wantsWhisper(view: GameView | null, busy: boolean): view is GameView {
  return !!view && !busy && view.me !== null && view.to_act === view.me && view.actions.length > 0;
}

export class Companion {
  line = $state.raw<Line | null>(null);
  /** The view version the line is for (another view: the line is stale). */
  private asked: number | null = null;
  private advisor: Promise<Advisor> | null = null;
  private readonly source: SeatStateSource;
  private readonly whisperer = new Whisperer();

  constructor(source: SeatStateSource) {
    this.source = source;
  }

  private load() {
    this.advisor ??= import("$lib/bots/advisor").then((m) => new m.Advisor());
    return this.advisor;
  }

  /** Follow the table: a new line on this seat's turn, none otherwise. */
  async update(view: GameView | null, busy: boolean): Promise<void> {
    if (!wantsWhisper(view, busy)) {
      this.asked = null;
      this.line = null;
      return;
    }
    if (this.asked === view.version) return;
    const version = (this.asked = view.version);
    this.line = null;
    try {
      const [advisor, state] = await Promise.all([this.load(), this.source()]);
      if (this.asked !== version || !state) return;
      const code = advisor.suggest(state);
      this.line = code === null ? null : this.whisperer.line(code, state);
      log.debug("truco.whisper", { version, code });
    } catch {
      if (this.asked === version) this.asked = null; // offline: the next view tries again
    }
  }
}
