/// <reference lib="webworker" />
/**
 * The offline table: the backend's game code (`backend/app/games/local.py` and what it
 * imports) run by Pyodide in this module worker. It answers the API requests of games whose
 * id starts with `local.` (see ./server.ts), with the same JSON the server sends.
 *
 * Pyodide and the pydantic wheels are served from /pyodide/ (`pnpm pyodide` puts them in
 * static/, with the versions the backend locks); the Python sources are bundled into this
 * worker at build time. structlog is stubbed: the game code's log lines (every deal, move,
 * reveal and result, as on the server) are posted to the page, which adds them to its log.
 */
import type { Level } from "$lib/log";
import type { WorkerReply, WorkerRequest } from "./protocol";

// The game code as text, bundled: the engine, the bots' strategy and the game session. Some
// files here (the registry) import the database, but local.py never imports them.
const SOURCES = import.meta.glob(
  [
    "../../../../backend/app/__init__.py",
    "../../../../backend/app/cards/*.py",
    "../../../../backend/app/party/*.py",
    "../../../../backend/app/truco/*.py",
    "../../../../backend/app/truco/party/*.py",
    "../../../../backend/app/truco/party/modifiers/*.py",
    "../../../../backend/app/bots/*.py",
    "../../../../backend/app/games/*.py",
    "../../../../backend/app/escoba/*.py",
    "../../../../backend/app/games/escoba/*.py",
    "../../../../backend/app/chinchon/*.py",
    "../../../../backend/app/games/chinchon/*.py",
    "../../../../backend/app/conga/*.py",
    "../../../../backend/app/games/conga/*.py",
    "../../../../backend/app/chancho/*.py",
    "../../../../backend/app/games/chancho/*.py",
    "../../../../backend/app/casita/*.py",
    "../../../../backend/app/games/casita/*.py",
    "../../../../backend/app/domino/*.py",
    "../../../../backend/app/games/domino/*.py",
    "../../../../backend/app/canasta/*.py",
    "../../../../backend/app/games/canasta/*.py",
    "../../../../backend/app/palabras/*.py",
    "../../../../backend/app/games/palabras/*.py",
    "../../../../backend/app/generala/*.py",
    "../../../../backend/app/games/generala/*.py",
    "../../../../backend/app/naval/*.py",
    "../../../../backend/app/games/naval/*.py",
    "../../../../backend/app/poker/*.py",
    "../../../../backend/app/games/poker/*.py",
  ],
  { query: "?raw", import: "default", eager: true },
) as Record<string, string>;

// The word game's dictionaries: files of their own beside the build (the service worker keeps
// them), written where app/palabras/lexicon.py reads them.
const WORDS = import.meta.glob("../../../../backend/app/palabras/words/*.{dawg,txt}", {
  query: "?url",
  import: "default",
  eager: true,
}) as Record<string, string>;

/** Where a backend file goes in the worker's own file system. */
const gamePath = (file: string) =>
  "/game/" + file.slice(file.indexOf("backend/") + "backend/".length);

async function wordFiles(): Promise<[string, Uint8Array][]> {
  return Promise.all(
    Object.entries(WORDS).map(async ([file, url]): Promise<[string, Uint8Array]> => {
      const res = await fetch(url);
      if (!res.ok) throw new Error(`${url}: ${res.status}`);
      return [gamePath(file), new Uint8Array(await res.arrayBuffer())];
    }),
  );
}

const BOOT = `
import sys, types
sys.path.insert(0, "/game")

import json, traceback

class _Log:
    """structlog's logger, enough for the game code: each line goes to the page."""

    def __init__(self, context=None):
        self.context = context or {}

    def bind(self, **kw):
        return _Log({**self.context, **kw})

    def _emit(self, level, event, kw):
        try:
            _emit_log(level, str(event), json.dumps({**self.context, **kw}, default=str))
        except Exception:
            pass  # logging never breaks a game

    def debug(self, event, **kw):
        self._emit("debug", event, kw)

    def info(self, event, **kw):
        self._emit("info", event, kw)

    def warning(self, event, **kw):
        self._emit("warn", event, kw)

    warn = warning

    def error(self, event, **kw):
        self._emit("error", event, kw)

    def exception(self, event, **kw):
        self._emit("error", event, {**kw, "exc": traceback.format_exc()})

_structlog = types.ModuleType("structlog")
_structlog.get_logger = lambda *args, **kwargs: _Log()
sys.modules["structlog"] = _structlog

from app.games.local import LocalTables
tables = LocalTables()
`;

interface Py {
  runPython(code: string): unknown;
  loadPackage(names: string[]): Promise<unknown>;
  FS: { mkdirTree(path: string): void; writeFile(path: string, data: string | Uint8Array): void };
  globals: { get(name: string): PyTables; set(name: string, value: unknown): void };
}
interface PyTables {
  request(
    method: string,
    path: string,
    query: string,
    headers: string,
    body: string | null,
  ): string;
  dump(gameId: string): string;
  restore(gameId: string, data: string): boolean;
  forget(gameId: string): void;
}

async function boot(): Promise<PyTables> {
  const base = new URL("/pyodide/", self.location.origin).href;
  const words = wordFiles();
  const wheels: string[] = await (await fetch(base + "wheels.json")).json();
  const { loadPyodide } = await import(/* @vite-ignore */ base + "pyodide.mjs");
  const py: Py = await loadPyodide({ indexURL: base });
  await py.loadPackage(wheels.map((w) => base + w));
  const sources = Object.entries(SOURCES).map(([file, text]) => [gamePath(file), text] as const);
  for (const [path, text] of [...sources, ...(await words)]) {
    py.FS.mkdirTree(path.slice(0, path.lastIndexOf("/")));
    py.FS.writeFile(path, text);
  }
  py.globals.set("_emit_log", (level: Level, event: string, fields: string) => {
    self.postMessage({
      id: 0,
      kind: "log",
      level,
      event,
      fields: JSON.parse(fields) as Record<string, unknown>,
    } satisfies WorkerReply);
  });
  py.runPython(BOOT);
  return py.globals.get("tables");
}

let tables: Promise<PyTables> | null = null;

function answer(msg: WorkerRequest, t: PyTables): WorkerReply {
  switch (msg.kind) {
    case "ready":
      return { id: msg.id, kind: "ready" };
    case "restore":
      return { id: msg.id, kind: "restored", ok: t.restore(msg.gameId, msg.data) };
    case "request": {
      const query = JSON.stringify(msg.query);
      const raw = t.request(msg.method, msg.path, query, JSON.stringify(msg.headers), msg.body);
      const out = JSON.parse(raw) as { status: number; body: unknown; changed: string | null };
      // A game that moved is saved by the page (localStorage), to survive a reload.
      const save = out.changed ? { gameId: out.changed, data: t.dump(out.changed) } : null;
      return { id: msg.id, kind: "response", status: out.status, body: out.body, save };
    }
  }
}

self.onmessage = async (e: MessageEvent<WorkerRequest>) => {
  const msg = e.data;
  try {
    tables ??= boot();
    const t = await tables;
    self.postMessage(answer(msg, t));
  } catch (err) {
    const message = err instanceof Error ? err.message : String(err);
    self.postMessage({ id: msg.id, kind: "failed", message } satisfies WorkerReply);
  }
};
