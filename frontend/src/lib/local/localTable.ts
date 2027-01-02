/**
 * Offline games: tables where every human plays on this device run in this browser, so they need no
 * network once the page has loaded and moves don't wait on the server. A game with an `offline.ts`
 * has its engine in TypeScript, in this page (./game). The rest run the backend's own Python
 * (Pyodide in a worker, ./worker.ts).
 *
 * Their ids start with `local.` (the server's never have a dot). The API client sends their
 * requests here instead of the network (`isLocalRequest`, see $lib/api/client), and gets the
 * same JSON back, so TableSession, its polling and the client-side bots work unchanged. Each
 * game is saved in localStorage after every change, so a reload picks it up again; only the
 * LOCAL_KEEP most recent are kept.
 */
import { byGame } from "$lib/byGame";
import { log, type Fields, type Level } from "$lib/log";
import { ENGINE_URL } from "./engine";
import type { OfflineGame, Request as Asked, Tables } from "./game/tables";
import type { WorkerReply, WorkerRequest } from "./protocol";
import { pythonWorker } from "./python";

export const LOCAL_PREFIX = "local.";
const SAVE_PREFIX = "localgame:";
export const LOCAL_KEEP = 3;

export const isLocalGame = (gameId: string) => gameId.startsWith(LOCAL_PREFIX);

/** A request for an offline game, which this browser answers itself: any game's routes
 * (`/api/games/local.x/...`, `/api/<game>/local.x/...`), so a new game needs no entry here. */
export function isLocalRequest(request: Request): boolean {
  const path = new URL(request.url, "http://x").pathname;
  const [, api, , id] = path.split("/");
  return api === "api" && !!id?.startsWith(LOCAL_PREFIX);
}

/** The games with their engine in TypeScript; each comes when it is first played. */
const IN_PAGE = byGame(import.meta.glob<OfflineGame>("../*/offline.ts", { import: "default" }));

/** The game at `/api/<path>`. Truco was here before the others, at the routes that all share. */
export const gameAt = (path: string): string => {
  const [, , at] = path.split("/");
  return at === "games" || at === "bots" ? "truco" : at;
};

interface Saved {
  at: number;
  data: string;
  /** The game, if its engine in TypeScript saved it. Without it, it is Python's. */
  game?: string;
}

function readSaved(gameId: string): Saved | null {
  try {
    const raw = localStorage.getItem(SAVE_PREFIX + gameId);
    const saved = raw ? (JSON.parse(raw) as Saved) : null;
    // A build without Python has no way to open what Python saved.
    return saved && (saved.game || pythonWorker) ? saved : null;
  } catch {
    return null;
  }
}

/** A saved offline game, as its engine wrote it (Python's: a pickle in base64), for a bug report. */
export const savedLocalGame = (gameId: string): Saved | null => readSaved(gameId);

/** Keep a game, as its engine wrote it, and only the LOCAL_KEEP most recent games. */
export function saveLocalGame(gameId: string, data: string, now = Date.now(), game?: string): void {
  const keys = Array.from({ length: localStorage.length }, (_, i) => localStorage.key(i)).filter(
    (k): k is string => !!k?.startsWith(SAVE_PREFIX) && k !== SAVE_PREFIX + gameId,
  );
  const others = keys
    .map((k) => ({ k, at: readSaved(k.slice(SAVE_PREFIX.length))?.at ?? 0 }))
    .sort((a, b) => b.at - a.at);
  for (const { k } of others.slice(LOCAL_KEEP - 1)) localStorage.removeItem(k);
  const entry = JSON.stringify({ at: now, data, game } satisfies Saved);
  try {
    localStorage.setItem(SAVE_PREFIX + gameId, entry);
  } catch {
    // Storage full: drop the other games and try once more; else it lives in this page only.
    for (const { k } of others) localStorage.removeItem(k);
    try {
      localStorage.setItem(SAVE_PREFIX + gameId, entry);
    } catch {
      /* not kept */
    }
  }
}

/** A log line of the offline table's game code, into the page's log (flat fields, as the
 * backend's JSON lines: lists and objects as JSON text). */
export function logEngine(level: Level, event: string, fields: Record<string, unknown>) {
  const flat: Fields = { source: "engine" };
  for (const [k, v] of Object.entries(fields))
    flat[k] =
      v === null || ["string", "number", "boolean"].includes(typeof v)
        ? (v as Fields[string])
        : JSON.stringify(v);
  log.log(level, event, flat);
}

type Message = WorkerRequest extends infer R ? (R extends unknown ? Omit<R, "id"> : never) : never;

const json = (status: number, body: unknown) =>
  new Response(JSON.stringify(body), { status, headers: { "content-type": "application/json" } });

export class LocalTable {
  private worker: Worker | null = null;
  private next = 1;
  private waiting = new Map<number, (reply: WorkerReply) => void>();
  private restored = new Set<string>();
  /** The tables of the games in TypeScript, once one is played. */
  private tables: Promise<Tables> | null = null;
  /** Each game by then in `tables`. */
  private added = new Map<string, Promise<Tables>>();
  /** The game of each table that the engines in this page have: a full storage may not have kept it. */
  private owners = new Map<string, string>();

  constructor(
    private makeWorker: (() => Worker) | null,
    private inPage: Record<string, () => Promise<OfflineGame>> = {},
  ) {}

  private call(msg: Message): Promise<WorkerReply> {
    if (!this.worker) {
      this.worker = this.makeWorker!();
      this.worker.onmessage = (e: MessageEvent<WorkerReply>) => {
        if (e.data.kind === "log") {
          logEngine(e.data.level, e.data.event, e.data.fields);
          return;
        }
        this.waiting.get(e.data.id)?.(e.data);
        this.waiting.delete(e.data.id);
      };
      // The worker itself didn't load: every call waiting fails.
      this.worker.onerror = (e) => {
        for (const [id, resolve] of this.waiting)
          resolve({ id, kind: "failed", message: e.message || "worker error" });
        this.waiting.clear();
      };
    }
    const id = this.next++;
    return new Promise((resolve) => {
      this.waiting.set(id, resolve);
      this.worker!.postMessage({ ...msg, id } as WorkerRequest);
    });
  }

  /** Starts Python (it takes a second or two): true once it answers. */
  private async python(): Promise<boolean> {
    if (!this.makeWorker || typeof Worker === "undefined") return false;
    const res = await fetch(ENGINE_URL);
    return res.ok && (await this.call({ kind: "ready" })).kind === "ready";
  }

  /** The tables in this page, with this game's engine. */
  private load(game: string): Promise<Tables> {
    this.tables ??= (async () => {
      const [{ Tables }, { luck }] = await Promise.all([
        import("./game/tables"),
        import("./game/luck"),
      ]);
      luck.log = logEngine;
      return new Tables();
    })();
    let added = this.added.get(game);
    if (!added) {
      added = Promise.all([this.tables, this.inPage[game]()]).then(([tables, entry]) => {
        tables.add(entry);
        return tables;
      });
      this.added.set(game, added);
      // Without network the first time: the next try asks again.
      added.catch(() => {
        this.added.delete(game);
        if (!this.owners.size) this.tables = null;
      });
    }
    return added;
  }

  /** Brings the engine of `game`: true once it can be played here. */
  async ready(game: string): Promise<boolean> {
    return this.inPage[game] ? !!(await this.load(game)) : this.python();
  }

  /** Answer an API request for an offline game, or `POST /api/games` to create one. */
  async fetch(request: Request): Promise<Response> {
    const url = new URL(request.url, "http://x");
    const headers: Record<string, string> = {};
    request.headers.forEach((v, k) => (headers[k] = v));
    const asked: Asked = {
      method: request.method,
      path: url.pathname,
      query: Object.fromEntries(url.searchParams),
      headers,
      body: request.method === "GET" ? null : (await request.text()) || null,
    };
    const id = url.pathname.split("/")[3] ?? "";
    const gameId = isLocalGame(id) ? id : null;
    const saved = gameId ? readSaved(gameId) : null;
    // A table says whose it is when it is saved: the routes that all share don't.
    const kept = gameId && (this.owners.get(gameId) ?? (saved && (saved.game ?? "")));
    const game = kept ?? gameAt(url.pathname);
    if (game && this.inPage[game]) return this.answer(game, gameId, saved, asked);
    if (!this.makeWorker) return json(404, { detail: "Game not found" });
    return this.askPython(gameId, saved, asked);
  }

  /** The engine in this page answers. */
  private async answer(
    game: string,
    gameId: string | null,
    saved: Saved | null,
    asked: Asked,
  ): Promise<Response> {
    const tables = await this.load(game);
    // The first request for a game since the page loaded: put back the saved game.
    if (gameId && saved && !tables.has(gameId)) tables.restore(gameId, saved.data);
    try {
      const { status, body, changed } = tables.request(asked);
      if (changed) {
        this.owners.set(changed, game);
        saveLocalGame(changed, tables.save(changed), Date.now(), game);
      }
      return json(status, body);
    } catch (e) {
      const message = e instanceof Error ? (e.stack ?? e.message) : String(e);
      logEngine("error", "engine.failed", { path: asked.path, message });
      throw new TypeError(`offline table: ${message}`, { cause: e });
    }
  }

  private async askPython(
    gameId: string | null,
    saved: Saved | null,
    asked: Asked,
  ): Promise<Response> {
    if (gameId && !this.restored.has(gameId)) {
      this.restored.add(gameId);
      if (saved) await this.call({ kind: "restore", gameId, data: saved.data });
    }
    const reply = await this.call({ kind: "request", ...asked });
    if (reply.kind !== "response") {
      const message = reply.kind === "failed" ? reply.message : "unexpected reply";
      throw new TypeError(`offline table: ${message}`);
    }
    if (reply.save) {
      this.restored.add(reply.save.gameId);
      saveLocalGame(reply.save.gameId, reply.save.data);
    }
    return json(reply.status, reply.body);
  }
}

export const localTable = new LocalTable(pythonWorker, IN_PAGE);

const available = new Map<string, Promise<boolean>>();

/**
 * Whether this browser can play `game` offline. Python needs module workers and its files (which a
 * build without them, `pnpm pyodide` failing, doesn't have). It also brings the engine, so the
 * first game doesn't wait for it, and a yes is kept.
 */
export function localGamesAvailable(game: string): Promise<boolean> {
  let asked = available.get(game);
  if (!asked) {
    asked = localTable.ready(game).catch(() => false);
    available.set(game, asked);
    // The engine in the page may have lacked the network. Python's start isn't tried twice.
    if (game in IN_PAGE) void asked.then((can) => !can && available.delete(game));
  }
  return asked;
}

/** Brings the engine of `game` once the page on screen has settled. Returns what calls it off. */
export function warmLocalTable(game: string): () => void {
  const start = () => void localGamesAvailable(game);
  // Safari has no requestIdleCallback.
  if (typeof requestIdleCallback === "undefined") {
    const timer = setTimeout(start, 500);
    return () => clearTimeout(timer);
  }
  const idle = requestIdleCallback(start, { timeout: 1500 });
  return () => cancelIdleCallback(idle);
}
