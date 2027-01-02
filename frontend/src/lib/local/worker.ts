/// <reference lib="webworker" />
/**
 * The offline table: the backend's game code (`backend/app/games/local.py` and what it
 * imports) run by Pyodide in this module worker. It answers the API requests of games whose
 * id starts with `local.` (see ./localTable.ts), with the same JSON the server sends.
 *
 * Pyodide is served from /pyodide/ (`pnpm pyodide` puts it in static/), with the memory of a Python
 * that has already run backend/browser/boot.py and imported every game: starting is loading it.
 * Without it, or in development (where the game code may have changed since), the worker runs the
 * sources bundled here, which only takes longer. pydantic is backend/browser/pydantic.py, and
 * structlog is stubbed: the game code's log lines (every deal, move, reveal and result, as on the
 * server) are posted to the page, which adds them to its log.
 */
import type { Level } from "$lib/log";
import { ENGINE_URL, gunzip, load, serve, unpack, type EngineParts } from "./engine";
import type { WorkerReply, WorkerRequest } from "./protocol";
import BOOT from "../../../../backend/browser/boot.py?raw";
import PYDANTIC from "../../../../backend/browser/pydantic.py?raw";

// The game code as text, bundled: every engine, its bots and its session, so a new game's are
// here too. Some files (the registry) import the database, but local.py never imports them.
const SOURCES = import.meta.glob(
  [
    "../../../../backend/app/__init__.py",
    "../../../../backend/app/*/**/*.py",
    "!../../../../backend/app/routers/**",
    "!../../../../backend/app/accounts/**",
  ],
  { query: "?raw", import: "default", eager: true },
) as Record<string, string>;

// The word game's dictionaries: files of their own beside the build (the service worker keeps
// them), written where app/wordboard/lexicon.py reads them.
const WORDS = import.meta.glob("../../../../backend/app/wordboard/words/*.{dawg,txt}", {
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

interface Py {
  runPython(code: string): unknown;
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
const saver = async <T>(part: Promise<T> | null | false | ""): Promise<T | null> =>
  part ? part.catch(slower) : null;

interface Memory {
  HEAP8: Int8Array;
  _malloc(bytes: number): number;
}

/** Pyodide starts with less memory than the snapshot holds, and doesn't grow it: ask for more
 * until it fits (what is asked for is written over by the snapshot). */
function fit<T extends Memory>(module: T, snapshot: Uint8Array): T {
  for (let n = 0; module.HEAP8.length < snapshot.length && n < 64; n++) module._malloc(4 << 20);
  return module;
}

async function boot(): Promise<PyTables> {
  const root = new URL("/pyodide/", self.location.origin).href;
  const words = wordFiles();
  const parts: EngineParts = await (await fetch(ENGINE_URL)).json();
  const base = root + parts.base;
  const packed = parts.pack && (await unpack(root, parts.pack));
  const unserve = packed && serve(base, packed);
  const memory =
    packed?.get("snapshot.bin") ??
    (await saver(!import.meta.env.DEV && parts.snapshot && load(root + parts.snapshot, gunzip)));
  const { loadPyodide } = await import(/* @vite-ignore */ base + "pyodide.mjs");
  let py: Py | null = null;
  if (memory) {
    const { default: create } = await import(/* @vite-ignore */ base + "pyodide.asm.mjs");
    const createPyodideModule = async (settings: object) => fit(await create(settings), memory);
    py = await loadPyodide({ indexURL: base, _loadSnapshot: memory, createPyodideModule }).catch(
      slower,
    );
  }
  const started = !!py;
  py ??= (await loadPyodide({ indexURL: base })) as Py;
  unserve?.();
  const sources: [string, string][] = started
    ? []
    : [
        ["/game/pydantic.py", PYDANTIC],
        ...Object.entries(SOURCES).map(([f, text]): [string, string] => [gamePath(f), text]),
      ];
  for (const [path, data] of [...sources, ...(await words)]) {
    py.FS.mkdirTree(path.slice(0, path.lastIndexOf("/")));
    py.FS.writeFile(path, data);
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
  if (!started) py.runPython(BOOT);
  // Every start from the snapshot has the same random numbers ahead: draw a new seed.
  py.runPython("import random; random.seed()");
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
