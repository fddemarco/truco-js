/**
 * A room as this browser sees it (ADR 0011): the table kit's session (polling, the countdown,
 * coming and going) over the room's own requests. Its one token is this person's; when the
 * host starts, the same token is their seat in the game.
 */
import { api, errorMessage, type GameOptions, type RoomBot, type RoomView } from "$lib/api/client";
import type { Character } from "$lib/avatar/avatar";
import { speedOf } from "$lib/animation";
import { drawTeamNames } from "$lib/game";
import { t } from "$lib/i18n.svelte";
import { log } from "$lib/log";
import { profile } from "$lib/profile.svelte";
import { loadSetup } from "$lib/setup/setup";
import { seatHeader, TableSession, type ApiResult } from "$lib/table/session.svelte";
import {
  loadRoom,
  pruneGames,
  saveHost,
  saveHostedBots,
  saveRoom,
  takeSeat,
} from "$lib/table/storage";
import type { TableView } from "$lib/table/types";
import { toOptions } from "./options";

/** Create a room set as this player's last table, with them in it. */
export async function createRoom(): Promise<{ id: string } | { error: string }> {
  const options = toOptions(loadSetup(), profile.scoring, {
    team_names: drawTeamNames(),
    speed: speedOf(profile.timing),
  });
  const res = await api
    .POST("/api/rooms", { body: { options, name: profile.name, character: profile.character } })
    .catch(() => null);
  if (!res?.data) return { error: res ? errorMessage(res.error) : t("play.noServer") };
  pruneGames();
  saveRoom(res.data.id, res.data.token);
  return { id: res.data.id };
}

/**
 * The room's game is on: take this person's seat in it (or watch, if they had none), and for
 * the host what their browser needs to run it. Also after a reload, as the seat can be another
 * one since the last game.
 */
export async function enterGame(gameId: string, token: string): Promise<void> {
  const params = { path: { game_id: gameId }, header: seatHeader(token) };
  const [mine, run] = await Promise.all([
    api.GET("/api/games/{game_id}", { params }).catch(() => null),
    api.GET("/api/rooms/{game_id}/started", { params }).catch(() => null),
  ]);
  if (!mine) return; // offline: what was stored still holds
  takeSeat(gameId, mine.data?.me ?? null, token);
  if (!run?.data) return;
  saveHost(gameId, run.data.host_token);
  saveHostedBots(gameId, run.data.bots ?? {});
}

export class RoomSession extends TableSession<RoomView> {
  protected override readonly inRoom = true;
  /** Out of the room: removed by the host, or never in it. */
  out = $state(false);
  private left = false; // the game took over: nobody is leaving

  me = $derived(this.view?.me != null ? this.view.seats[this.view.me] : null);
  isHost = $derived(this.me?.host ?? false);

  constructor(gameId: string, onGone: () => void) {
    super(gameId, onGone);
    this.useToken(loadRoom(gameId));
  }

  private useToken(token: string | null): void {
    this.tokens = token === null ? {} : { 0: token };
    this.seat = token === null ? null : 0;
    this.out = token === null;
  }

  protected override seatLost(): void {
    log.info("room.out", { game_id: this.gameId });
    this.useToken(null);
    this.latest = null;
    void this.refresh(); // as anyone with the link: the room, or its game already started
  }

  protected override turned(next: TableView): void {
    this.left = true;
    super.turned(next);
  }

  protected override async leave(): Promise<void> {
    if (this.left || !this.token) return;
    await api
      .POST("/api/games/{game_id}/leave", {
        params: { path: { game_id: this.gameId }, header: seatHeader(this.token) },
        keepalive: true,
      })
      .catch(() => {});
  }

  /** Come in: the server gives the place. */
  async enter(name: string, character: Character): Promise<void> {
    const res = await this.reach(
      api.POST("/api/rooms/{game_id}/join", {
        params: { path: { game_id: this.gameId } },
        body: { name, character },
      }),
    );
    if (!res) return;
    if (!res.data) {
      // Started meanwhile: the next look shows the game.
      if (res.response.status === 409) void this.refresh();
      this.fail(res.error, res.response.status);
      return;
    }
    saveRoom(this.gameId, res.data.token);
    this.useToken(res.data.token);
    log.info("room.joined", { game_id: this.gameId });
    await this.refresh();
  }

  // --- the host's ---------------------------------------------------------------------------

  private get params() {
    return { path: { game_id: this.gameId }, header: seatHeader(this.token ?? "") };
  }

  private ask(request: Promise<unknown>): Promise<void> {
    return this.send(request as Promise<ApiResult<unknown>>);
  }

  /** What is chosen shows at once; the answer brings where it left everyone. */
  async configure(options: GameOptions): Promise<void> {
    if (this.view) this.view = { ...this.view, options };
    await this.ask(api.PUT("/api/rooms/{game_id}/options", { params: this.params, body: options }));
    if (this.error || this.offline) this.view = this.latest;
  }

  move(member: string, place: number): Promise<void> {
    return this.ask(
      api.POST("/api/rooms/{game_id}/move", { params: this.params, body: { member, place } }),
    );
  }

  shuffle(): Promise<void> {
    return this.ask(api.POST("/api/rooms/{game_id}/shuffle", { params: this.params }));
  }

  setBots(bots: RoomBot[]): Promise<void> {
    return this.ask(api.PUT("/api/rooms/{game_id}/bots", { params: this.params, body: { bots } }));
  }

  remove(member: string): Promise<void> {
    const { path, header } = this.params;
    return this.ask(
      api.DELETE("/api/rooms/{game_id}/members/{member}", {
        params: { path: { ...path, member }, header },
      }),
    );
  }

  /** Start with these bots in the free places; the next look brings the game. */
  async begin(bots: RoomBot[]): Promise<void> {
    const res = await this.reach(
      api.POST("/api/rooms/{game_id}/start", { params: this.params, body: { bots } }),
    );
    if (!res) return;
    if (!res.data && res.response.status !== 409) this.fail(res.error, res.response.status);
    else await this.refresh();
  }
}
