/**
 * Client-side bots this browser plays at a table of any game (it created the game with some,
 * their seat tokens kept in `storage.ts`): when one has the turn, it reads the table as its seat
 * sees it, with the seat's token, the same view a person gets, and the game's player picks and
 * sends its move. Then the next of our bots, if the turn is still ours; one that keeps the turn
 * plays on from the view its move answered. Truco's bots play
 * through their own state route instead (`$lib/bots/host`).
 */
import { api } from "$lib/api/client";
import { log } from "$lib/log";
import { loadHostedBots } from "./storage";
import type { TableView } from "./types";

export type HostedBot = { token: string; name: string };

/** One move for a bot's seat, chosen from that seat's view and sent with `bot.token`; answers
 * the table after it (null: nothing was sent). */
export type SeatBotPlayer<V> = (view: V, bot: HostedBot) => Promise<V | null>;

/** Moves our bots may chain before the table is fetched again (a chinchón turn is two). */
const MAX_CHAIN = 50;

export class SeatBots<V extends TableView> {
  readonly gameId: string;
  private readonly bots: Record<number, HostedBot>;
  private readonly load: () => Promise<SeatBotPlayer<V>>;
  private player: Promise<SeatBotPlayer<V>> | null = null;
  private running = false;

  constructor(
    gameId: string,
    bots: Record<number, HostedBot>,
    load: () => Promise<SeatBotPlayer<V>>,
  ) {
    this.gameId = gameId;
    this.bots = bots;
    this.load = load;
  }

  /** The bots this browser hosts in a game, or null for none. `load` brings the game's player
   * (and its bots) only when one is needed. */
  static hosted<V extends TableView>(
    gameId: string,
    load: () => Promise<SeatBotPlayer<V>>,
  ): SeatBots<V> | null {
    const bots = loadHostedBots(gameId);
    return Object.keys(bots).length ? new SeatBots(gameId, bots, load) : null;
  }

  has(seat: number | null | undefined): boolean {
    return seat !== null && seat !== undefined && seat in this.bots;
  }

  /** The table as a bot's seat sees it. */
  private async look(bot: HostedBot): Promise<V | undefined> {
    const res = await api.GET("/api/games/{game_id}", {
      params: { path: { game_id: this.gameId }, header: { "X-Seat-Token": bot.token } },
    });
    return res.data as V | undefined;
  }

  /** If one of our bots has the turn in `next`, it moves, and so does the next of ours after
   * it. True if any moved (the caller refreshes the table). One drive at a time. */
  async drive(next: V): Promise<boolean> {
    if (this.running || !next.started || next.result || !this.has(next.to_act)) return false;
    this.running = true;
    let moved = false;
    try {
      let turn = next.to_act;
      let kept: V | null = null; // the seat's view after its move, when it moves again
      for (let i = 0; i < MAX_CHAIN && this.has(turn); i++) {
        const bot = this.bots[turn!];
        const view: V | undefined = kept ?? (await this.look(bot));
        if (!view || view.to_act !== turn || view.result) break;
        this.player ??= this.load();
        const after = await (await this.player)(view, bot);
        if (!after) break;
        log.info("game.seat_bot", { game_id: this.gameId, seat: turn, bot: bot.name });
        moved = true;
        kept = after.to_act === turn ? after : null;
        turn = after.to_act;
      }
    } catch (e) {
      log.warn("game.seat_bot_failed", { game_id: this.gameId, error: String(e) });
    } finally {
      this.running = false;
    }
    return moved;
  }
}
