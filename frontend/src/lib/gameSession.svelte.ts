/**
 * A truco game in this browser: the table kit's session (`$lib/table/session.svelte`: tokens,
 * polling, the deal timer, beats, seats) plus truco's moves and señas, its beats (see
 * $lib/animation, at the profile's timing) and the client-side bots
 * this browser hosts.
 */
import { stepBeats, type Beat } from "$lib/animation";
import { api, type GameAction, type GameView } from "$lib/api/client";
import type { BodySpot, Sena } from "$lib/avatar/avatar";
import { play, sfxFor } from "$lib/audio.svelte";
import type { HostBots } from "$lib/bots/host";
import { log } from "$lib/log";
import { profile } from "$lib/profile.svelte";
import { seatHeader, TableSession, type ApiResult } from "$lib/table/session.svelte";
import { loadHostedBots } from "$lib/table/storage";
import { isChampionWin, keepChampionWin } from "$lib/training";

export { DEAL_LAG_MS, joinSeat, POLL_MS } from "$lib/table/session.svelte";

export class TrucoSession extends TableSession<GameView, Beat> {
  swept = $state<number[]>([]); // on a deal, the seats whose cards go back to the mazo
  // While beats play nothing can be done, and señas stay live.
  display = $derived(
    this.view && this.busy && this.latest
      ? { ...this.view, senas: this.latest.senas, looks: this.latest.looks, actions: [] }
      : this.view,
  );

  // The client-side bots this browser plays (it created the game with some): loaded on demand,
  // since the bots bring their tables.
  private hostBots: Promise<HostBots> | null = null;
  // The partido's end was checked for a win over the champion to keep ($lib/training).
  private trainingChecked = false;

  constructor(gameId: string, onGone: () => void) {
    super(gameId, onGone);
    const hosted = loadHostedBots(gameId);
    if (Object.keys(hosted).length)
      this.hostBots = import("$lib/bots/host").then((m) => new m.HostBots(gameId, hosted));
  }

  async act(action: GameAction): Promise<void> {
    const token = this.token;
    if (!token) return;
    log.info("game.act", {
      game_id: this.gameId,
      seat: this.seat,
      kind: action.kind,
      card: action.card ? `${action.card.number}-${action.card.suit}` : null,
      number: action.number,
    });
    await this.send(
      api.POST("/api/games/{game_id}/act", {
        params: { path: { game_id: this.gameId }, header: seatHeader(token) },
        body: { action, look: this.look, since: this.since() },
      }) as Promise<ApiResult<unknown>>,
    );
  }

  async sena(s: Sena, spot: BodySpot, durationMs: number): Promise<void> {
    const token = this.token;
    if (!token) return;
    await this.send(
      api.POST("/api/games/{game_id}/sena", {
        params: { path: { game_id: this.gameId }, header: seatHeader(token) },
        body: {
          sena: s,
          spot,
          duration_ms: durationMs,
          target: null,
          look: this.look,
          since: this.since(),
        },
      }) as Promise<ApiResult<unknown>>,
    );
  }

  protected override beatsFor(next: GameView, latest: GameView | null, lastStep: number): Beat[] {
    const steps = next.steps.filter((st) => st.index > lastStep);
    // Arriving at the table, the moves since our last one (or the deal) play from `base`.
    if (!latest && next.base && steps.length) this.view = next.base;
    const bots = new Set(next.seats.filter((s) => s.kind === "bot").map((s) => s.seat));
    return stepBeats(steps, bots, profile.timing);
  }

  protected override refreshed(latest: GameView, next: GameView): GameView {
    return { ...latest, senas: next.senas, looks: next.looks };
  }

  protected override arrived(next: GameView): void {
    void this.driveBots(next);
    if (next.result && !this.trainingChecked) {
      this.trainingChecked = true;
      void this.keepWin(next.result.winner);
    }
  }

  /** Beating the champion one against one: the partido goes to the server as training
   * material, quietly (no network, no record: nothing happens). */
  private async keepWin(winner: number | null): Promise<void> {
    const seat = this.seat;
    const token = seat === null ? undefined : this.tokens[seat];
    if (seat === null || !token || !(await isChampionWin(this.gameId, seat, winner))) return;
    await keepChampionWin(this.gameId, seat, token);
  }

  protected override land(b: Beat): void {
    // A new mano: the last one's cards leave the table as the new hands come in.
    if (b.kind === "reparto")
      this.swept = this.view?.seats.filter((s) => s.played.length).map((s) => s.seat) ?? [];
    super.land(b);
    const sound = sfxFor(b.kind);
    if (sound) play(sound);
  }

  /**
   * A client-side bot this browser plays has the turn: it moves, and the table refreshes. When
   * the move passes the turn to another of our bots, that one moves at once, while the refresh
   * is on its way, instead of waiting for it.
   */
  private async driveBots(next: GameView): Promise<void> {
    let turn = next.to_act;
    if (!this.hostBots || turn === null || turn === undefined || turn in this.tokens) return;
    const bots = await this.hostBots;
    while (bots.has(turn)) {
      const after = await bots.play(turn!);
      if (after === undefined) return;
      void this.refresh();
      turn = after;
    }
  }
}
