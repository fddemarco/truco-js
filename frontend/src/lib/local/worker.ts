/// <reference lib="webworker" />
/**
 * The offline table: the backend's game code (`backend/app/games/local.py` and what it
 * imports) run by Pyodide in this module worker. It answers the API requests of games whose
 * id starts with `local.` (see ./server.ts), with the same JSON the server sends.
 *
 * Pyodide and the pydantic wheels are served from /pyodide/ (`pnpm pyodide` puts them in
 * static/, with the versions the backend locks); the Python sources are bundled into this
 * worker at build time. structlog is stubbed: the game code's log lines go nowhere.
 */
import type { WorkerReply, WorkerRequest } from "./protocol";

// The game code as text, bundled: the engine, the bots' strategy and the game session. Some
// files here (the registry) import the database, but local.py never imports them.
const SOURCES = import.meta.glob(
  [
    "../../../../backend/app/__init__.py",
    "../../../../backend/app/truco/*.py",
    "../../../../backend/app/truco/party/*.py",
    "../../../../backend/app/truco/party/modifiers/*.py",
    "../../../../backend/app/bots/*.py",
    "../../../../backend/app/games/*.py",
  ],
  { query: "?raw", import: "default", eager: true },
) as Record<string, string>;

const BOOT = `
import sys, types
sys.path.insert(0, "/game")

class _Quiet:
    def __getattr__(self, name):
        return lambda *args, **kwargs: None

_structlog = types.ModuleType("structlog")
_structlog.get_logger = lambda *args, **kwargs: _Quiet()
sys.modules["structlog"] = _structlog

from app.games.local import LocalTables
tables = LocalTables()
`;

interface Py {
  runPython(code: string): unknown;
  loadPackage(names: string[]): Promise<unknown>;
  FS: { mkdirTree(path: string): void; writeFile(path: string, data: string): void };
  globals: { get(name: string): PyTables };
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
  const wheels: string[] = await (await fetch(base + "wheels.json")).json();
  const { loadPyodide } = await import(/* @vite-ignore */ base + "pyodide.mjs");
  const py: Py = await loadPyodide({ indexURL: base });
  await py.loadPackage(wheels.map((w) => base + w));
  for (const [file, text] of Object.entries(SOURCES)) {
    const path = "/game/" + file.slice(file.indexOf("backend/") + "backend/".length);
    py.FS.mkdirTree(path.slice(0, path.lastIndexOf("/")));
    py.FS.writeFile(path, text);
  }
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
