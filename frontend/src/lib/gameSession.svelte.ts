/**
 * A truco game in this browser: the table kit's session (`$lib/table/session.svelte`: tokens,
 * polling, the deal timer, beats, seats) plus truco's moves and signals, its beats (see
 * $lib/animation, at the profile's timing) and the client-side bots
 * this browser hosts.
 */
import { LOUD, stepBeats, type Beat } from "$lib/animation";
import { api, type GameAction, type GameView } from "$lib/api/client";
import type { BodySpot, Signal } from "$lib/avatar/avatar";
import { play, sfxFor } from "$lib/audio.svelte";
import type { HostBots } from "$lib/bots/host";
import { log } from "$lib/log";
import { profile } from "$lib/profile.svelte";
import { seatHeader, TableSession, type ApiResult } from "$lib/table/session.svelte";
import { loadHostedBots } from "$lib/table/storage";

export { DEAL_LAG_MS, joinSeat, POLL_MS } from "$lib/table/session.svelte";

/** What whoever plays a whole team sings and answers from any of its hands. The tally isn't
 * here: it is said with one's own cards in front. */
const CALLS = new Set([...LOUD, "quiero", "no_quiero"]);

export class TrucoSession extends TableSession<GameView, Beat> {
  swept = $state<number[]>([]); // on a deal, the seats whose cards go back to the deck
  // While beats play (or the table turns to a mate) nothing can be done, and signals stay live.
  display = $derived(
    this.view && (this.busy || this.turning) && this.latest
      ? { ...this.view, signals: this.latest.signals, looks: this.latest.looks, actions: [] }
      : this.withCalls(this.view),
  );
  /** The calls of the mate due to act, while another of the team is in front: sung in their name
   * from any hand. */
  private due = $state.raw<{ seat: number; version: number; calls: GameAction[] } | null>(null);

  // The client-side bots this browser plays (it created the game with some): loaded on demand,
  // since the bots bring their tables.
  private hostBots: Promise<HostBots> | null = null;
  /** Whether this browser's bots wait before moving (a lesson that is speaking): ask them again
   * with `refresh`. */
  holds: ((latest: GameView) => boolean) | null = null;
  /** Hears of each news of the table, before this browser's bots answer it. */
  watches: ((latest: GameView) => void) | null = null;
  /** Whether the table waits before dealing the next hand: it deals when it is asked for. */
  holdsDeal: ((latest: GameView) => boolean) | null = null;

  constructor(gameId: string, onGone: () => void) {
    super(gameId, onGone);
    const hosted = loadHostedBots(gameId);
    if (Object.keys(hosted).length)
      this.hostBots = import("$lib/bots/host").then((m) => new m.HostBots(gameId, hosted));
  }

  /** The cards dealt to a bot this browser plays, in the sim's codes. */
  async botHand(seat: number): Promise<number[] | null> {
    return (await this.hostBots)?.hand(seat) ?? null;
  }

  /** The table with the due mate's calls too: theirs, in turn, before one's own out of turn. */
  private withCalls(view: GameView | null): GameView | null {
    const due = this.dueNow(view);
    if (!view || !due?.calls.length) return view;
    const theirs = new Set(due.calls.map((a) => a.kind));
    return {
      ...view,
      actions: [...view.actions.filter((a) => !theirs.has(a.kind)), ...due.calls],
    };
  }

  private dueNow(view: GameView | null) {
    const { due } = this;
    return view && due?.version === view.version && due.seat !== view.me ? due : null;
  }

  /** Ask for the calls of the mate due to act, if they aren't the one in front. */
  private async loadDue(view: GameView): Promise<void> {
    const seat = this.mates.find((s) => s === view.to_act);
    if (seat === undefined || seat === this.seat) return;
    if (this.due?.seat === seat && this.due.version === view.version) return;
    const res = await this.reach(
      api.GET("/api/games/{game_id}", {
        params: {
          path: { game_id: this.gameId },
          query: { since: this.lastStep },
          header: seatHeader(this.tokens[seat]),
        },
      }),
    );
    if (!res?.data || !("actions" in res.data)) return;
    const { version, actions } = res.data as GameView;
    this.due = { seat, version, calls: actions.filter((a) => CALLS.has(a.kind)) };
  }

  protected override settle(next: GameView): void {
    super.settle(next);
    void this.loadDue(next);
  }

  async act(action: GameAction): Promise<void> {
    const due = this.dueNow(this.view);
    const mate = due?.calls.some((a) => a.kind === action.kind) ? due.seat : null;
    const token = mate === null ? this.token : this.tokens[mate];
    if (!token) return;
    log.info("game.act", {
      game_id: this.gameId,
      seat: mate ?? this.seat,
      kind: action.kind,
      card: action.card ? `${action.card.number}-${action.card.suit}` : null,
      number: action.number,
    });
    const version = this.latest?.version;
    await this.send(
      api.POST("/api/games/{game_id}/act", {
        params: { path: { game_id: this.gameId }, header: seatHeader(token) },
        body: { action, look: mate === null ? this.look : null, since: this.since() },
      }) as Promise<ApiResult<unknown>>,
      // The table only offers legal moves, so a refused one came late (a double tap, a bot that
      // moved first): that's the race, not an error, and the table catches up.
      [400],
    );
    if (this.latest?.version === version) await this.refresh();
  }

  async signal(s: Signal, spot: BodySpot, durationMs: number): Promise<void> {
    const token = this.token;
    // The screen may still be playing a hand that is over: nobody is left to see it.
    if (!token || (this.latest && !this.latest.phase)) return;
    await this.send(
      api.POST("/api/games/{game_id}/signal", {
        params: { path: { game_id: this.gameId }, header: seatHeader(token) },
        body: {
          signal: s,
          spot,
          duration_ms: durationMs,
          target: null,
          look: this.look,
          since: this.since(),
        },
      }) as Promise<ApiResult<unknown>>,
      [400], // the hand ended while it was being made: late too
    );
  }

  override refresh(): Promise<void> {
    if (this.latest && this.holdsDeal?.(this.latest)) return Promise.resolve();
    return super.refresh();
  }

  protected override beatsFor(next: GameView, latest: GameView | null, lastStep: number): Beat[] {
    const steps = next.steps.filter((st) => st.index > lastStep);
    // Arriving at the table, the moves since our last one (or the deal) play from `base`.
    if (!latest && next.base && steps.length) {
      this.view = next.base;
      this.stepOf.set(next.base, steps[0].index - 1);
    }
    const bots = new Set(next.seats.filter((s) => s.kind === "bot").map((s) => s.seat));
    return stepBeats(steps, bots, profile.timing);
  }

  protected override refreshed(latest: GameView, next: GameView): GameView {
    return { ...latest, signals: next.signals, looks: next.looks };
  }

  protected override arrived(next: GameView): void {
    this.watches?.(next);
    void this.driveBots(next);
  }

  /** Pica-pica: only one of the team plays each duel (15.2), so theirs is the hand in front. */
  protected override handOf(view: GameView): number | null {
    return this.mates.find((s) => view.duel?.includes(s)) ?? null;
  }

  /** The turn to play a card: having a call to answer doesn't bring a hand to the front. */
  protected override turnOf(view: GameView): number | null {
    const asked = view.pending?.some((p) => p.family === "flor");
    return view.phase === "playing" && !asked ? (view.to_act ?? null) : null;
  }

  protected override deals(b: Beat): boolean {
    return b.kind === "deal";
  }

  protected override land(b: Beat): void {
    // A new hand: the last one's cards leave the table as the new hands come in.
    if (b.kind === "deal")
      this.swept = this.view?.seats.filter((s) => s.played.length).map((s) => s.seat) ?? [];
    super.land(b);
    const sound = sfxFor(b.kind);
    if (sound) play(sound);
  }

  /**
   * A client-side bot this browser plays has the turn: it moves, and so does the next of ours,
   * at once. The table refreshes after the last of them, and before that only when it has
   * nothing left to play: one refresh brings every move since the last (a partnered hand has
   * dozens, signals included), and they play as beats in order anyway.
   */
  private async driveBots(next: GameView): Promise<void> {
    let turn = next.to_act;
    if (!this.hostBots || turn === null || turn === undefined || turn in this.tokens) return;
    if (this.holds?.(next)) return;
    const bots = await this.hostBots;
    let unseen = false; // moves made that no refresh has asked for
    let asking = false;
    while (bots.has(turn)) {
      const after = await bots.play(turn!);
      if (after === undefined) break;
      turn = after;
      unseen = true;
      // Another duel: whether its bot waits is asked again, with its view, and it is heard of.
      if ((this.holds || this.watches) && turn !== null && next.duel && !next.duel.includes(turn))
        break;
      if (bots.has(turn) && !this.queue.busy && !asking) {
        unseen = false;
        asking = true;
        void this.refresh().finally(() => (asking = false));
      }
    }
    if (unseen) await this.refresh();
  }
}
