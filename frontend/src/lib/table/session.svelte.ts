/**
 * One game as this browser sees it, for any table game: the seat tokens it holds, the latest
 * view from the server, the table on screen (which plays the server's steps as beats), and
 * the transport that keeps it fresh. A game subclasses it for its moves and its beats (truco:
 * `$lib/gameSession.svelte`).
 *
 * Updates: the view is polled `POLL_MS` after the server's last answer, a move's included (the
 * server is stateless serverless functions, so there's no stream to push changes; a poll also
 * keeps this seat online and lets the table deal once its wait is over), one at a time: a tick
 * finding the last poll still out skips. Hidden tabs don't poll. Between hands one more
 * request goes out right when the table's wait ends (`deal_at`), so the deal doesn't wait for
 * the next poll.
 * Tokens go in the X-Seat-Token header, never in URLs.
 */
import { nameBots } from "$lib/avatar/names";
import { api, errorMessage } from "$lib/api/client";
import { DEVELOPER, flags } from "$lib/flags";
import { t } from "$lib/i18n.svelte";
import { log } from "$lib/log";
import { isLocalGame } from "$lib/local/localTable";
import { profile } from "$lib/profile.svelte";
import { finaleOf, type Finale } from "$lib/victory/mvp";
import { BeatQueue, isNewer, type Beat } from "./beats";
import { PingMeter, serverMs, type Ping } from "./ping";
import { running } from "./exit";
import { goneNotice, leaveNotice } from "./notice";
import {
  forgetToken,
  loadHost,
  loadRoom,
  loadTeam,
  loadTokens,
  saveToken,
  touchGame,
} from "./storage";
import { nextDeal, type TableSeatView, type TableView } from "./types";

/** The time between polls. Each is a function call on the server's quota (docs/adr/0008). */
export const POLL_MS = 2000;
/**
 * Polls are conditional (the server's ETag back as If-None-Match): while nothing at the table
 * changed, the server answers an empty 304 without loading the game. A 304 doesn't mark the
 * seat as seen, so the first poll this long after a full one is full too: one in three, every
 * 6 s (the server shows a seat as away 20 s after it was last seen).
 */
export const FULL_POLL_MS = 5000;
/** A poll still unanswered after this long stops holding the next one back. */
export const POLL_STUCK_MS = 5000;
/** How long after `deal_at` the request that deals goes out (clocks are only roughly in sync). */
export const DEAL_LAG_MS = 60;

export const seatHeader = (token: string) => ({ "X-Seat-Token": token });

export type ApiResult<T> = { data?: T; error?: unknown; response: Response };

/** Take an open seat for this browser; the token is saved. Throws if the server is unreachable. */
export async function joinSeat(
  gameId: string,
  seat: number,
  name: string,
  character: TableSeatView["character"] | null = null,
): Promise<{ token: string } | { error: string; status: number }> {
  const res = await api.POST("/api/games/{game_id}/join", {
    params: { path: { game_id: gameId } },
    body: { seat, name, character },
  });
  if (!res.data) return { error: errorMessage(res.error), status: res.response.status };
  saveToken(gameId, seat, res.data.token);
  log.info("game.joined", { game_id: gameId, seat });
  return { token: res.data.token };
}

/** Everything that happens in a beat: most games' have several events in one. */
function kindsOf(b: Beat): string[] {
  const { events = [] } = b as { events?: { kind: string }[] };
  return [b.kind, ...events.map((e) => e.kind)];
}

export class TableSession<V extends TableView, B extends Beat<V> = Beat<V>> {
  readonly gameId: string;
  tokens = $state<Record<number, string>>({});
  host = $state<string | null>(null);
  seat = $state<number | null>(null); // the seat this device is acting as
  revealed = $state(true);
  // `latest` is what the server sent; `view` is the table on screen. The server sends each
  // move as a step with the table right after it; they play as beats and the table shows each
  // step's own view, then catches up with `latest`.
  latest = $state.raw<V | null>(null);
  view = $state.raw<V | null>(null);
  beat = $state.raw<B | null>(null);
  thinking = $state(false); // the beat's player is still thinking: its move isn't made yet
  look = $state<number | null>(null); // the player the camera is on
  offset = $state(0); // server clock minus this device's
  error = $state<string | null>(null);
  offline = $state(false); // the server can't be reached; cleared by the next answer
  ping = $state.raw<Ping | null>(null); // the polls' round trip, online games only
  private readonly pings = new PingMeter();

  mySeats = $derived(
    Object.keys(this.tokens)
      .map(Number)
      .sort((a, b) => a - b),
  );
  local = $derived(this.mySeats.length > 1);
  /** The seats one person plays at once: they pass between them with no curtain. */
  private team = $state<number[]>([]);
  /** Those seats, while this device acts as one of them. */
  mates = $derived(this.seat !== null && this.team.includes(this.seat) ? this.team : []);
  /**
   * Whether the hand in front goes with the turn: it does while it is the one that plays, and
   * stops when another is chosen, until that one's turn comes.
   */
  private follows = true;
  private turn: number | null = null; // whose turn it last was (`turnOf`)
  /** Between two of them: the table on screen is still the last one's. */
  turning = $derived(this.mates.length > 0 && !!this.view && this.view.me !== this.seat);
  token = $derived(this.seat !== null ? this.tokens[this.seat] : undefined);
  /** The game has just ended here: its MVP's scene plays, and the results wait for it. */
  finale = $state.raw<Finale | null>(null);
  private live = false; // seen being played: a game that was over already has no scene
  busy = $derived(this.beat !== null || this.finale !== null);
  openSeats = $derived(this.view?.seats.filter((s) => s.kind === "human" && !s.joined) ?? []);
  plan = $derived(
    this.view && !this.busy && !this.turning ? nextDeal(this.view, this.offset) : null,
  );

  protected lastStep = -1; // the newest step queued or shown
  protected readonly stepOf = new WeakMap<object, number>(); // the step each step's view is of
  protected readonly queue: BeatQueue<B>;
  private gone = false;
  /**
   * A developer build remembers the last beat of each kind of event, and the table before it, to
   * show it again with other times (TimesPanel). The beat is made anew each time.
   */
  seen = $state.raw<Record<string, { before: V | null; again: () => B | undefined }>>({});
  private readonly remakes = new WeakMap<object, () => B | undefined>();
  /** The last full poll's ETag and when it came: what a conditional poll sends. */
  private etag: string | null = null;
  private fullAt = 0;
  /** The time between this game's polls (a game that is a race polls more often). */
  protected readonly pollMs: number = POLL_MS;
  /** Put the next poll `pollMs` from now; null while disconnected. */
  private pollLater: (() => void) | null = null;
  private dealTimer: ReturnType<typeof setTimeout> | null = null;
  private dealAt: number | null = null; // the deal_at dealTimer is set for
  private onGone: () => void;
  /**
   * The game's room (ADR 0011) lives at the same address: a room's session gets the game when
   * it starts, and a game's gets the room when its people go back to it. The page switches.
   */
  protected readonly inRoom: boolean = false;
  onTurned: ((next: TableView) => void) | null = null;
  roomOpen = $state(false); // the game is over here and someone went back to the room

  constructor(gameId: string, onGone: () => void) {
    this.gameId = gameId;
    this.onGone = onGone;
    this.tokens = loadTokens(gameId);
    this.host = loadHost(gameId);
    this.team = loadTeam(gameId);
    this.queue = new BeatQueue<B>(
      (b) => {
        if (this.waitsForHand(b)) return false;
        log.debug("beat.start", {
          game_id: gameId,
          beat: b.id,
          kind: b.kind,
          seat: b.seat,
          ms: b.ms,
          think: b.think,
        });
        const again = this.remakes.get(b);
        if (again) {
          const seen = { before: this.view, again };
          this.seen = { ...this.seen, ...Object.fromEntries(kindsOf(b).map((k) => [k, seen])) };
        }
        // The last step has played out: the next duel's hand.
        if (this.view && b.view !== this.view) this.turnToHand(this.handOf(this.view));
        this.beat = b;
        this.thinking = b.think > 0;
        // While a bot thinks the table stays as it was; then the move is made.
        if (this.thinking) setTimeout(() => this.beat?.id === b.id && this.land(b), b.think);
        else this.land(b);
        return true;
      },
      () => {
        log.debug("beat.idle", { game_id: gameId, version: this.latest?.version });
        this.beat = null;
        this.thinking = false;
        if (this.latest) this.settle(this.latest);
      },
    );
  }

  // --- hooks for a game ------------------------------------------------------------------

  /** The beats for the steps in `next` newer than `lastStep` (none: the table just updates). */
  protected beatsFor(next: V, latest: V | null, lastStep: number): B[] {
    void next;
    void latest;
    void lastStep;
    return [];
  }

  /** A beat's move lands on the table (the game adds its sounds and sweeps). */
  protected land(b: B): void {
    this.thinking = false;
    this.view = b.view;
  }

  /**
   * Playing a whole team, the hand the game says must be in front, whatever was chosen (truco:
   * whoever is in the duel).
   */
  protected handOf(view: V): number | null {
    void view;
    return null;
  }

  /** Whose turn it is, for the hand to go with it: null while something else is waited for. */
  protected turnOf(view: V): number | null {
    return view.to_act ?? null;
  }

  private turnToHand(seat: number | null): void {
    if (seat !== null && this.mates.includes(seat)) this.turnTo(seat);
  }

  /** The hand to have in front with this table on screen: null, the one that is there. */
  private handFor(view: V): number | null {
    const must = this.handOf(view);
    if (must !== null || !this.follows) return must;
    const turn = this.turnOf(view);
    return this.mates.find((s) => s === turn) ?? null;
  }

  /** The hand to see a deal from: the first of the team to play, if a rival opens the hand. */
  private handForDeal(view: V): number | null {
    const must = this.handOf(view);
    const turn = this.turnOf(view);
    if (must !== null || !this.follows || turn === null) return must;
    const order = view.seats.map((_, i) => (turn + i) % view.seats.length);
    return order.find((s) => this.mates.includes(s)) ?? null;
  }

  /** Whether a beat deals new cards. */
  protected deals(b: B): boolean {
    void b;
    return false;
  }

  /**
   * A deal is seen from the hand it is for (`handForDeal`), never from the one in front until
   * then: its cards would show and be changed for others. So the table stays as it was and the
   * beats stop; turning brings them again, the deal included, in that mate's eyes.
   */
  private waitsForHand(b: B): boolean {
    if (!this.view || !this.mates.length || !this.deals(b)) return false;
    const seat = this.handForDeal(b.view);
    if (seat === null || seat === this.view.me) return false;
    this.beat = null;
    this.thinking = false;
    this.turnTo(seat);
    return true;
  }

  /** The same version again: what may change without a new version (truco: signals). */
  protected refreshed(latest: V, next: V): V {
    void next;
    return latest;
  }

  /** A new view arrived: the game's own follow-ups (truco: the host's client-side bots). */
  protected arrived(next: V): void {
    void next;
  }

  // --- transport ---------------------------------------------------------------------------

  /** Connect: fetch the table, then poll. Returns the disconnect. */
  start(): () => void {
    touchGame(this.gameId);
    this.seat = this.mySeats[0] ?? null;
    let timer: ReturnType<typeof setTimeout>;
    // One poll at a time: while the last one is still out (a slow network or server), another
    // would only add load and answer with the same table. One out longer than POLL_STUCK_MS
    // no longer holds the next back.
    let out: number | null = null;
    const poll = async () => {
      const sent = Date.now();
      out = sent;
      try {
        await this.refresh();
      } finally {
        if (out === sent) out = null;
      }
    };
    const later = () => {
      clearTimeout(timer);
      timer = setTimeout(() => {
        later();
        const waiting = out !== null && Date.now() - out < POLL_STUCK_MS;
        if (!document.hidden && !waiting) void poll();
      }, this.pollMs);
    };
    this.pollLater = later;
    later();
    void poll();
    const visible = () => {
      if (!document.hidden) void this.refresh();
    };
    document.addEventListener("visibilitychange", visible);
    // Closing the page (or going elsewhere in the app, below) tells the table this player left.
    const leaving = () => void this.leave();
    window.addEventListener("pagehide", leaving);
    return () => {
      window.removeEventListener("pagehide", leaving);
      leaving();
      this.pollLater = null;
      clearTimeout(timer);
      this.waitForDeal(null);
      document.removeEventListener("visibilitychange", visible);
      this.queue.stop();
    };
  }

  /** The steps we have: none yet means arriving (the server picks what to replay). */
  protected since(): number | null {
    // Turning to a mate: the table on screen again, in their eyes, and the moves after it.
    if (this.latest && this.turning) return Math.max(-1, this.shownStep() - 1);
    return this.latest ? this.lastStep : null;
  }

  /** The step the table on screen is at: behind `lastStep` while beats play. */
  private shownStep(): number {
    return (this.view && this.stepOf.get(this.view)) ?? this.lastStep;
  }

  async refresh(): Promise<void> {
    const token = this.token;
    const started = performance.now();
    const local = isLocalGame(this.gameId);
    // The server checks the tag against the seat, camera and steps asked for, so a poll that
    // asks for anything else simply gets the full table.
    const conditional =
      !local && this.etag !== null && Date.now() - this.fullAt < FULL_POLL_MS
        ? { "If-None-Match": this.etag }
        : {};
    // Other people playing on this device are here too.
    const others = local ? [] : this.mySeats.filter((s) => s !== this.seat);
    const alsoHere = others.length
      ? { "X-Other-Seats": others.map((s) => this.tokens[s]).join(",") }
      : {};
    const request = api
      .GET("/api/games/{game_id}", {
        params: {
          path: { game_id: this.gameId },
          query: { look: this.look, since: this.since() },
          header: { ...(token ? seatHeader(token) : {}), ...conditional, ...alsoHere },
        },
      })
      .then((res) => {
        if (res.data && !local) {
          this.etag = res.response.headers.get("ETag");
          this.fullAt = Date.now();
        }
        return res;
      }) as Promise<ApiResult<unknown>>;
    if (!local) {
      void request.then(
        (res) => {
          if (!res.response.ok) return;
          const took = performance.now() - started;
          this.ping = this.pings.add(took, serverMs(res.response.headers.get("Server-Timing")));
        },
        () => {},
      );
    }
    await this.send(request);
  }

  async join(
    seat: number,
    name: string,
    character: TableSeatView["character"] | null,
  ): Promise<void> {
    const res = await this.reach(joinSeat(this.gameId, seat, name, character));
    if (!res) return;
    if ("error" in res) {
      this.fail(res.error, res.status);
      return;
    }
    this.tokens = loadTokens(this.gameId);
    this.seat = seat;
    await this.refresh();
  }

  /** The host frees a seat whose player lost their token. */
  async resetSeat(seat: number): Promise<void> {
    if (!this.host) return;
    log.info("game.seat_reset", { game_id: this.gameId, seat });
    await this.send(
      api.POST("/api/games/{game_id}/seats/{seat}/reset", {
        params: { path: { game_id: this.gameId, seat }, header: { "X-Host-Token": this.host } },
      }) as Promise<ApiResult<unknown>>,
    );
  }

  /** Give the game up: it ends for everyone and this player's side loses. */
  async forfeit(): Promise<void> {
    if (!this.token) return;
    log.info("game.forfeit", { game_id: this.gameId, seat: this.seat });
    await this.finish(
      api.POST("/api/games/{game_id}/forfeit", {
        params: { path: { game_id: this.gameId }, header: seatHeader(this.token) },
      }) as Promise<ApiResult<unknown>>,
    );
  }

  /** The host ends the game for everyone, with no winner. */
  async end(): Promise<void> {
    if (!this.host) return;
    log.info("game.end", { game_id: this.gameId });
    await this.finish(
      api.POST("/api/games/{game_id}/end", {
        params: { path: { game_id: this.gameId }, header: { "X-Host-Token": this.host } },
      }) as Promise<ApiResult<unknown>>,
    );
  }

  /** The table after it ended comes with this seat's own view. */
  private async finish(request: Promise<ApiResult<unknown>>): Promise<void> {
    const res = await this.reach(request);
    if (!res) return;
    if (res.error !== undefined) this.fail(res.error, res.response.status);
    else await this.refresh();
  }

  /**
   * This device leaves an online table: the others see it at once, and the game ends after
   * the server's wait unless it comes back (any poll does it). `keepalive`: it still goes out
   * while the page closes. If it doesn't, the server notices some seconds later.
   */
  protected async leave(): Promise<void> {
    if (isLocalGame(this.gameId) || !running(this.latest)) return;
    const people = this.latest?.seats.filter((s) => s.kind === "human").length ?? 0;
    if (people <= this.mySeats.length) return; // nobody else to wait for them
    await Promise.allSettled(
      this.mySeats.map((s) =>
        api.POST("/api/games/{game_id}/leave", {
          params: { path: { game_id: this.gameId }, header: seatHeader(this.tokens[s]) },
          keepalive: true,
        }),
      ),
    );
  }

  /** Local multiplayer: act as another seat on this device. */
  choose(seat: number): void {
    if (this.mates.includes(seat)) {
      this.follows = seat === this.turn;
      this.turnTo(seat);
      return;
    }
    this.seat = seat;
    this.revealed = !this.local;
    void this.refresh();
  }

  /** Act as a mate this same person plays: nothing to hide, so their table comes at once. */
  private turnTo(seat: number): void {
    if (seat === this.seat) return;
    this.seat = seat;
    void this.refresh();
  }

  /** Show the last event of this kind again, as it is shown now. False: it can't be, now. */
  replay(kind: string): boolean {
    const seen = this.seen[kind];
    const again = seen && !this.busy && seen.before?.me === this.view?.me && seen.again();
    if (!again) return false;
    this.view = seen.before;
    this.queue.push([again]);
    return true;
  }

  setLook(seat: number | null): void {
    this.look = seat;
    void this.refresh();
  }

  show(next: V): void {
    if ("room" in next !== this.inRoom) {
      this.turned(next);
      return;
    }
    nameBots(next);
    this.roomOpen = false;
    this.offset = next.server_ms - Date.now();
    const latest = this.latest;
    if (!isNewer(latest, next)) {
      // Same version: only what the game says may change did. Older: a stale response, dropped.
      if (latest && next.version === latest.version) {
        this.latest = this.refreshed(latest, next);
        if (!this.queue.busy) this.settle(this.latest);
        this.arrived(next); // a bot move that didn't get through: try again
      } else
        log.debug("game.view_stale", {
          game_id: this.gameId,
          version: next.version,
          latest: latest?.version,
        });
      return;
    }
    if (latest && this.mates.length && next.me !== this.seat) {
      // Asked before turning to a mate: it is the last one's table.
      void this.refresh();
      return;
    }
    if (!latest && this.mates.length) {
      // Arriving at the table: straight to the hand that plays.
      const seat = this.handFor(next);
      if (seat !== null && seat !== next.me) {
        this.turnTo(seat);
        return;
      }
    }
    for (const s of next.steps ?? []) this.stepOf.set(s.view, s.index);
    if (latest && next.me !== latest.me) {
      // Another seat on this device: its own view, from now on.
      const shown = this.shownStep();
      const now = next.steps?.find((s) => s.index === shown);
      const moves = this.mates.length && now ? this.beatsFor(next, latest, shown) : [];
      this.queue.stop();
      this.beat = null;
      this.thinking = false;
      this.lastStep = next.step;
      this.latest = next;
      if (now && moves.length) {
        // A mate's: the moves still playing go on, in their eyes.
        this.view = now.view as V;
        this.queue.push(moves);
      } else this.settle(next);
      if (this.mates.length) {
        this.waitForDeal(next.deal_at ?? null);
        this.arrived(next);
      }
      return;
    }
    const from = this.lastStep;
    const moves = this.beatsFor(next, latest, from);
    if (DEVELOPER)
      // With a table already there, so that making them again doesn't put `base` on screen.
      moves.forEach((b, i) =>
        this.remakes.set(b, () => this.beatsFor(next, latest ?? next, from).at(i)),
      );
    if (latest && next.version !== latest.version) {
      log.debug("game.view", {
        game_id: this.gameId,
        seat: this.seat,
        version: next.version,
        step: next.step,
        beats: moves.length,
        busy: this.queue.busy,
      });
    }
    this.lastStep = Math.max(this.lastStep, next.step);
    this.latest = next;
    this.waitForDeal(next.deal_at ?? null);
    this.arrived(next);
    if (moves.length) this.queue.push(moves);
    else if (!this.queue.busy) this.settle(next);
  }

  /** The other kind of view. The end of a game stays on screen until the player leaves it. */
  protected turned(next: TableView): void {
    if (!this.inRoom && this.latest?.started && !running(this.latest)) this.roomOpen = true;
    else this.onTurned?.(next);
  }

  /** The scene is over, or was skipped. */
  endFinale(): void {
    this.finale = null;
  }

  /** Once the game is over: back to its room, with everyone who was in it. */
  async again(): Promise<void> {
    const token = loadRoom(this.gameId);
    if (!token) return;
    const res = await this.reach(
      api.POST("/api/rooms/{game_id}/again", {
        params: { path: { game_id: this.gameId }, header: seatHeader(token) },
      }),
    );
    if (!res) return;
    if (res.data) this.onTurned?.(res.data);
    else this.fail(res.error, res.response.status);
  }

  /**
   * Between hands the server deals on the first request after `deal_at` (server clock): send
   * one then instead of waiting up to a poll for it. Null clears the timer.
   */
  private waitForDeal(dealAt: number | null): void {
    if (dealAt === this.dealAt) return;
    if (this.dealTimer) clearTimeout(this.dealTimer);
    this.dealTimer = null;
    this.dealAt = dealAt;
    if (dealAt === null) return;
    const wait = Math.max(0, dealAt - this.offset - Date.now()) + DEAL_LAG_MS;
    this.dealTimer = setTimeout(() => {
      this.dealTimer = null;
      if (!document.hidden) void this.refresh();
    }, wait);
  }

  protected settle(next: V): void {
    if (this.view?.version !== next.version) {
      log.debug("game.settled", {
        game_id: this.gameId,
        version: next.version,
        to_act: next.to_act,
      });
    }
    this.view = next;
    this.stepOf.set(next, this.lastStep);
    if (running(next)) this.live = true;
    else if (this.live && next.started) {
      this.live = false;
      if (flags.victories && profile.victories) this.finale = finaleOf(next);
    }
    // Local multiplayer: follow the turn to the next human on this device, behind a curtain.
    // To a mate there is none, and only while the hand in front goes with the turn.
    this.turn = this.turnOf(next) ?? this.turn;
    if (this.turn === this.seat) this.follows = true;
    this.turnToHand(this.handFor(next));
    const turn = next.to_act;
    if (turn === null || turn === undefined || this.mates.includes(turn)) return;
    if (turn in this.tokens && turn !== this.seat) {
      this.seat = turn;
      if (this.local) this.revealed = false;
    }
  }

  /** Send a request answered with a view; `quiet` statuses are expected, not errors. */
  protected async send(request: Promise<ApiResult<unknown>>, quiet: number[] = []) {
    const res = await this.reach(request);
    if (!res) return;
    // Just heard from the server (a move, a deal, a bot's turn): the next poll counts from now.
    this.pollLater?.();
    if (res.data) {
      this.error = null;
      this.show(res.data as V);
    } else if (res.response.status === 304) {
      this.error = null; // a conditional poll: nothing changed
    } else if (!quiet.includes(res.response.status)) this.fail(res.error, res.response.status);
  }

  // The server can't be reached (down, restarting, offline): the client already logged it
  // (api.network_error); say so until a request gets through again.
  protected async reach<T>(request: Promise<T>): Promise<T | null> {
    try {
      const res = await request;
      this.offline = false;
      return res;
    } catch {
      this.offline = true;
      return null;
    }
  }

  /** The host freed our seat (we were away): its token is dead; watch, or join again. */
  protected seatLost(seat: number): void {
    log.warn("game.seat_lost", { game_id: this.gameId, seat });
    forgetToken(this.gameId, seat);
    this.tokens = loadTokens(this.gameId);
    this.seat = this.mySeats[0] ?? null;
    this.latest = null;
    this.lastStep = -1;
    this.error = t("game.seatLost");
    void this.refresh();
  }

  protected fail(err: unknown, status?: number): void {
    if (status === 404) {
      // The game is over and gone (evicted), or the link is wrong: go home instead of
      // polling a 404 forever.
      if (this.gone) return;
      this.gone = true;
      log.warn("game.not_found", { game_id: this.gameId });
      // The hub says why. When its seats didn't fill in time (the lobby's countdown), only
      // the first request after the deadline hears so; the others see the deadline passed.
      const until = this.latest && !this.latest.started ? this.latest.lobby_until : null;
      const expired = until && Date.now() + this.offset >= until;
      leaveNotice(expired ? "lobby_expired" : goneNotice(this.gameId, errorMessage(err)));
      this.onGone();
      return;
    }
    if (status === 403 && this.seat !== null) {
      this.seatLost(this.seat);
      return;
    }
    this.error = errorMessage(err);
    log.warn("game.error", { game_id: this.gameId, seat: this.seat, message: this.error });
  }
}
