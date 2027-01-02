/**
 * Offline games: tables where every human plays on this device run in this browser, with the
 * backend's own game code (Pyodide in a worker, ./worker.ts), so they need no network once
 * the page has loaded and moves don't wait on the server.
 *
 * Their ids start with `local.` (the server's never have a dot). The API client sends their
 * requests here instead of the network (`isLocalRequest`, see $lib/api/client), and gets the
 * same JSON back, so TableSession, its polling and the client-side bots work unchanged. Each
 * game is saved in localStorage after every change, so a reload picks it up again; only the
 * LOCAL_KEEP most recent are kept.
 */
import { log, type Fields, type Level } from "$lib/log";
import { ENGINE_URL } from "./engine";
import type { WorkerReply, WorkerRequest } from "./protocol";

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

interface Saved {
  at: number;
  data: string;
}

function readSaved(gameId: string): Saved | null {
  try {
    const raw = localStorage.getItem(SAVE_PREFIX + gameId);
    return raw ? (JSON.parse(raw) as Saved) : null;
  } catch {
    return null;
  }
}

/** A saved offline game (the worker's pickle, base64), for a bug report. */
export function savedLocalGame(gameId: string): string | null {
  return readSaved(gameId)?.data ?? null;
}

/** Keep a game (the worker's pickle), and only the LOCAL_KEEP most recent games. */
export function saveLocalGame(gameId: string, data: string, now = Date.now()): void {
  const keys = Array.from({ length: localStorage.length }, (_, i) => localStorage.key(i)).filter(
    (k): k is string => !!k?.startsWith(SAVE_PREFIX) && k !== SAVE_PREFIX + gameId,
  );
  const others = keys
    .map((k) => ({ k, at: readSaved(k.slice(SAVE_PREFIX.length))?.at ?? 0 }))
    .sort((a, b) => b.at - a.at);
  for (const { k } of others.slice(LOCAL_KEEP - 1)) localStorage.removeItem(k);
  const entry = JSON.stringify({ at: now, data } satisfies Saved);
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

export class LocalTable {
  private worker: Worker | null = null;
  private next = 1;
  private waiting = new Map<number, (reply: WorkerReply) => void>();
  private restored = new Set<string>();

  constructor(private makeWorker: () => Worker) {}

  private call(msg: Message): Promise<WorkerReply> {
    if (!this.worker) {
      this.worker = this.makeWorker();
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

  /** Start the engine (Pyodide takes a second or two): true once it answers. */
  async ready(): Promise<boolean> {
    return (await this.call({ kind: "ready" })).kind === "ready";
  }

  /** Answer an API request for an offline game, or `POST /api/games` to create one. */
  async fetch(request: Request): Promise<Response> {
    const url = new URL(request.url, "http://x");
    const gameId = url.pathname.split("/")[3] ?? "";
    if (isLocalGame(gameId) && !this.restored.has(gameId)) {
      // The first request for a game since the page loaded: put back the saved game.
      this.restored.add(gameId);
      const saved = readSaved(gameId);
      if (saved) await this.call({ kind: "restore", gameId, data: saved.data });
    }
    const headers: Record<string, string> = {};
    request.headers.forEach((v, k) => (headers[k] = v));
    const body = request.method === "GET" ? null : (await request.text()) || null;
    const reply = await this.call({
      kind: "request",
      method: request.method,
      path: url.pathname,
      query: Object.fromEntries(url.searchParams),
      headers,
      body,
    });
    if (reply.kind !== "response") {
      const message = reply.kind === "failed" ? reply.message : "unexpected reply";
      throw new TypeError(`offline table: ${message}`);
    }
    if (reply.save) {
      this.restored.add(reply.save.gameId);
      saveLocalGame(reply.save.gameId, reply.save.data);
    }
    return new Response(JSON.stringify(reply.body), {
      status: reply.status,
      headers: { "content-type": "application/json" },
    });
  }
}

export const localTable = new LocalTable(
  () => new Worker(new URL("./worker.ts", import.meta.url), { type: "module" }),
);

let available: Promise<boolean> | null = null;

/**
 * Whether this browser can play offline: module workers and the engine's files (which a
 * build without them, `pnpm pyodide` failing, doesn't have). Asked once; it also starts the
 * engine, so the first game doesn't wait for it.
 */
export function localGamesAvailable(): Promise<boolean> {
  available ??= (async () => {
    if (typeof Worker === "undefined") return false;
    try {
      const res = await fetch(ENGINE_URL);
      if (!res.ok) return false;
      return await localTable.ready();
    } catch {
      return false;
    }
  })();
  return available;
}

/** Start the engine once the page on screen has settled. Returns what calls it off. */
export function warmLocalTable(): () => void {
  const start = () => void localGamesAvailable();
  // Safari has no requestIdleCallback.
  if (typeof requestIdleCallback === "undefined") {
    const timer = setTimeout(start, 500);
    return () => clearTimeout(timer);
  }
  const idle = requestIdleCallback(start, { timeout: 1500 });
  return () => cancelIdleCallback(idle);
}
