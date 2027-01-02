/**
 * The tables of this device whose game has its engine in TypeScript. They answer the API's requests
 * with the JSON that the server would (the backend's `app/games/local.py` does it for the rest).
 *
 * A game registers itself with a `lib/<game>/offline.ts` whose default export is an `OfflineGame`.
 */
import type { Schemas } from "$lib/api/client";
import { luck } from "./luck.ts";
import { GameError, invalid, notFound, type SharedView, type TableGame } from "./platform.ts";
import { freeze, thaw } from "./saved.ts";

export const LOCAL_PREFIX = "local.";

// eslint-disable-next-line @typescript-eslint/no-explicit-any
type AnyGame = TableGame<SharedView, any>;
/** What a move's route gets. */
export interface Call<B = unknown> {
  token: string;
  body: B;
}

/** As a method, so that the tables can hold the moves of any game. */
type Move<G> = { move(game: G, call: Call<never>): unknown }["move"];

export interface OfflineGame<G extends AnyGame = AnyGame> {
  /** Its folder's name, and what its tables say they play. */
  id: string;
  /** Where its tables are made: `/api/<path>`. */
  path: string;
  create(id: string, body: never): G;
  /** Its own moves, by method and by what comes after the table's id: `POST /act`. */
  moves: Record<string, Move<G>>;
  /** What it answers with no table. */
  reads?: Record<string, () => unknown>;
}

export interface Request {
  method: string;
  path: string;
  query: Record<string, string>;
  headers: Record<string, string>;
  body: string | null;
}
export interface Answer {
  status: number;
  body: unknown;
  /** The table that changed, to save it. */
  changed: string | null;
}

const no = (status: number, detail: string): Answer => ({
  status,
  body: { detail },
  changed: null,
});
const number = (text: string | undefined): number | null => (text ? Number(text) : null);

export class Tables {
  private entries: OfflineGame[] = [];
  private games = new Map<string, AnyGame>();

  /** Plays this game too, from now on. */
  add(entry: OfflineGame): void {
    if (!this.entries.includes(entry)) this.entries.push(entry);
  }

  has(id: string): boolean {
    return this.games.has(id);
  }

  gameOf(id: string): string {
    return this.games.get(id)!.game;
  }

  save(id: string): string {
    return freeze(this.games.get(id)!);
  }

  /** Puts a saved table back; false if this version of the code can't read it. */
  restore(id: string, data: string): boolean {
    try {
      const game = thaw(data) as AnyGame;
      if (game.id !== id) return false;
      this.games.set(id, game);
      return true;
    } catch {
      return false;
    }
  }

  request({ method, path, query, headers, body }: Request): Answer {
    try {
      const read = this.entries.find((e) => e.reads?.[path])?.reads?.[path];
      if (method === "GET" && read) return { status: 200, body: read(), changed: null };
      const [, , at, id, ...rest] = path.split("/");
      const sent: unknown = body ? JSON.parse(body) : null;
      if (method === "POST" && id === undefined) return this.create(at, sent);
      const game = this.games.get(id);
      if (!game) return no(404, "Game not found");
      return this.run(game, () => {
        const route = `${method} ${rest.length ? `/${rest.join("/")}` : ""}`.trim();
        return this.answer(game, route, query, headers, sent);
      });
    } catch (e) {
      if (e instanceof GameError) return no(e.status, e.message);
      throw e;
    }
  }

  private create(path: string, body: unknown): Answer {
    const entry = this.entries.find((e) => e.path === path);
    if (!entry) return no(404, "Not Found");
    const game = entry.create(LOCAL_PREFIX + luck.token(6), body as never);
    this.games.set(game.id, game);
    const tokens = game.seats.flatMap((s, i) => (s.client_bot && s.token ? [[i, s.token]] : []));
    const created: Schemas["GameCreated"] = {
      id: game.id,
      host_token: game.host_token,
      bot_tokens: Object.fromEntries(tokens),
    };
    return { status: 201, body: created, changed: game.id };
  }

  /** The table deals first, if it is time to. */
  private run(game: AnyGame, answer: () => unknown): Answer {
    const before = game.mark;
    const changed = () => (game.mark === before ? null : game.id);
    game.tick(luck.now());
    try {
      return { status: 200, body: answer(), changed: changed() };
    } catch (e) {
      if (!(e instanceof GameError)) throw e;
      return { ...no(e.status, e.message), changed: changed() };
    } finally {
      game.dropOldSteps();
    }
  }

  private answer(
    game: AnyGame,
    route: string,
    query: Record<string, string>,
    headers: Record<string, string>,
    sent: unknown,
  ): unknown {
    const need = (header: string): string => {
      if (!headers[header]) throw invalid(`${header} header required`);
      return headers[header];
    };
    if (route === "GET")
      return game.view(headers["x-seat-token"] || null, number(query.look), number(query.since));
    if (route === "POST /join") {
      const { seat, name, character } = sent as Schemas["JoinRequest"];
      return { seat, token: game.join(seat, name ?? "", character) };
    }
    if (route === "POST /forfeit") return game.forfeit(need("x-seat-token"));
    if (route === "POST /end") return game.end(need("x-host-token"));
    const [, reset] = /^POST \/seats\/(\d+)\/reset$/.exec(route) ?? [];
    if (reset) return game.resetSeat(need("x-host-token"), Number(reset));
    const move = this.entries.find((e) => e.id === game.game)?.moves[route];
    if (!move) throw notFound("Not Found");
    return move(game, { token: need("x-seat-token"), body: sent as never });
  }
}
