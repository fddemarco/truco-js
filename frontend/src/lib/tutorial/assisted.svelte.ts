/**
 * Assisted mode at the table: on the player's turn the champion says what it would play.
 *
 * `Assistant` watches the table's view; when it is this seat's turn it asks a `SeatStateSource`
 * for the seat's state in the sim's codes and the champion (`$lib/bots/advisor`, loaded on
 * demand: it brings the bots' tables) for its move. The source is the only part that knows
 * where the game runs: `httpSeatState` asks the API, and an engine in the browser would pass
 * its own.
 */
import { api, type GameAction, type GameView } from "$lib/api/client";
import type { Advisor, SeatStateSource } from "$lib/bots/advisor";
import { log } from "$lib/log";
import { Whisperer, type Line } from "./whispers";

/** The champion's move, and the aside that tells it (casual play's whispers). */
export type Hint = { action: GameAction; code: number; line: Line };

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

/** Whether the view is a moment to suggest a move: this seat's turn, with moves to make. */
export function wantsHint(view: GameView | null, busy: boolean): view is GameView {
  return !!view && !busy && view.me !== null && view.to_act === view.me && view.actions.length > 0;
}

export class Assistant {
  hint = $state.raw<Hint | null>(null);
  /** The view version the hint is for (another view: the hint is stale). */
  private asked: number | null = null;
  private advisor: Promise<{
    advisor: Advisor;
    to: typeof import("$lib/bots/advisor").toGameAction;
  }> | null = null;
  private readonly source: SeatStateSource;
  private readonly whisperer = new Whisperer();

  constructor(source: SeatStateSource) {
    this.source = source;
  }

  private load() {
    this.advisor ??= import("$lib/bots/advisor").then((m) => ({
      advisor: new m.Advisor(),
      to: m.toGameAction,
    }));
    return this.advisor;
  }

  /** Follow the table: a new hint on this seat's turn, none otherwise. */
  async update(view: GameView | null, busy: boolean): Promise<void> {
    if (!wantsHint(view, busy)) {
      this.asked = null;
      this.hint = null;
      return;
    }
    if (this.asked === view.version) return;
    const version = (this.asked = view.version);
    this.hint = null;
    try {
      const [{ advisor, to }, state] = await Promise.all([this.load(), this.source()]);
      if (this.asked !== version || !state) return;
      const code = advisor.suggest(state);
      const action = code === null ? null : to(code, view.actions);
      this.hint =
        action && code !== null ? { action, code, line: this.whisperer.line(code, state) } : null;
      log.debug("tutorial.hint", { version, code });
    } catch {
      if (this.asked === version) this.asked = null; // offline: the next view tries again
    }
  }
}
