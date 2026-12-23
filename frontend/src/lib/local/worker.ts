/// <reference lib="webworker" />
/**
 * The offline table: the backend's game code (`backend/app/games/local.py` and what it
 * imports) run by Pyodide in this module worker. It answers the API requests of games whose
 * id starts with `local.` (see ./server.ts), with the same JSON the server sends.
 *
 * Pyodide and the pydantic wheels are served from /pyodide/ (`pnpm pyodide` puts them in
 * static/, with the versions the backend locks); the Python sources are bundled into this
 * worker at build time. It starts from the memory of a Python that has already started, and with
 * the bytecode of the sources, both made by the same script: without them it only takes longer. structlog is stubbed: the game code's log lines (every deal, move,
 * reveal and result, as on the server) are posted to the page, which adds them to its log.
 */
import type { Level } from "$lib/log";
import { ENGINE_URL, gunzip, load, unpack, type EngineParts } from "./engine";
import type { WorkerReply, WorkerRequest } from "./protocol";

// The game code as text, bundled: every engine, its bots and its session, so a new game's are
// here too. Some files (the registry) import the database, but local.py never imports them.
const SOURCES = import.meta.glob(
  [
    "../../../../backend/app/__init__.py",
    "../../../../backend/app/*/**/*.py",
    "!../../../../backend/app/routers/**",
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
      const data = await load(url, (res) => {
        if (!res.ok) throw new Error(`${url}: ${res.status}`);
        return res.arrayBuffer();
      });
      return [gamePath(file), new Uint8Array(data)];
    }),
  );
}

const BOOT = `
import random, sys, types
sys.path.insert(0, "/game")
# Every start from the snapshot has the same random numbers ahead: draw a new seed.
random.seed()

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

/** The engine starts without the parts that only save time; the log says which was missing. */
function slower(err: unknown): null {
  const message = err instanceof Error ? err.message : String(err);
  const fields = { message };
  self.postMessage({ id: 0, kind: "log", level: "warn", event: "engine.slow_start", fields });
  return null;
}
const saver = async <T>(part: Promise<T> | null | ""): Promise<T | null> =>
  part ? part.catch(slower) : null;

async function boot(): Promise<PyTables> {
  const root = new URL("/pyodide/", self.location.origin).href;
  const words = wordFiles();
  const parts: EngineParts = await (await fetch(ENGINE_URL)).json();
  const base = root + parts.base;
  // Everything is asked for at once: Pyodide asks for its own files one after the other.
  const snapshot = saver(parts.snapshot && load(root + parts.snapshot, gunzip));
  const bytecode = parts.bytecode.map((file) => saver(load(root + file, gunzip).then(unpack)));
  // Read to the end: a body nobody reads holds its connection, and whoever asks for that file.
  for (const wheel of parts.wheels)
    void load(base + wheel, (res) => res.arrayBuffer()).catch(slower);
  const { loadPyodide } = await import(/* @vite-ignore */ base + "pyodide.mjs");
  const start = (from: Uint8Array | null): Promise<Py> =>
    loadPyodide({ indexURL: base, ...(from ? { _loadSnapshot: from } : {}) });
  const py = await start(await snapshot).catch((err) => {
    slower(err);
    return start(null);
  });
  await py.loadPackage(parts.wheels.map((w) => base + w));
  const sources = Object.entries(SOURCES).map(([file, text]) => [gamePath(file), text] as const);
  const compiled = (await Promise.all(bytecode)).flatMap((files) => files ?? []);
  for (const [path, text] of [...sources, ...compiled, ...(await words)]) {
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
