import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { log } from "$lib/log";
import truco from "$lib/truco/offline";
import type { WorkerReply, WorkerRequest } from "./protocol";
import {
  gameAt,
  isLocalRequest,
  LOCAL_KEEP,
  localGamesAvailable,
  LocalTable,
  savedLocalGame,
  saveLocalGame,
} from "./localTable";

const assertNever = (): never => {
  throw new Error("broken");
};

/** A stand-in for the Pyodide worker: answers from `answer`, records what it was sent. */
class FakeWorker {
  sent: WorkerRequest[] = [];
  onmessage: ((e: MessageEvent<WorkerReply>) => void) | null = null;
  onerror: ((e: ErrorEvent) => void) | null = null;
  constructor(private answer: (msg: WorkerRequest) => WorkerReply) {}
  postMessage(msg: WorkerRequest) {
    this.sent.push(msg);
    const reply = this.answer(msg);
    queueMicrotask(() => this.onmessage?.({ data: reply } as MessageEvent<WorkerReply>));
  }
}

function table(answer: (msg: WorkerRequest) => WorkerReply) {
  const worker = new FakeWorker(answer);
  return { worker, table: new LocalTable(() => worker as unknown as Worker) };
}

const view = (id: number, save: { gameId: string; data: string } | null = null): WorkerReply => ({
  id,
  kind: "response",
  status: 200,
  body: { version: 3 },
  save,
});

const POST = (path: string, body: object, headers = {}) =>
  new Request(`http://x${path}`, { method: "POST", headers, body: JSON.stringify(body) });

describe("offline games", () => {
  beforeEach(() => localStorage.clear());
  afterEach(() => vi.unstubAllGlobals());

  describe("with their engine in TypeScript", () => {
    const pages = { truco: async () => truco };
    const create = { format: "pica_pica", seats: [{ kind: "human" }, { kind: "bot" }] };

    it("play in the page, are saved and come back after a reload, with no Python", async () => {
      const first = new LocalTable(null, pages);
      expect(await first.ready("truco")).toBe(true);
      const made = await first.fetch(POST("/api/games", create));
      expect(made.status).toBe(201);
      const { id } = await made.json();
      const joined = await first.fetch(POST(`/api/games/${id}/join`, { seat: 0, name: "Ana" }));
      const { token } = await joined.json();
      expect(savedLocalGame(id)?.game).toBe("truco");

      const second = new LocalTable(null, pages);
      const headers = { "X-Seat-Token": token };
      const view = await (
        await second.fetch(new Request(`http://x/api/games/${id}`, { headers }))
      ).json();
      expect(view).toMatchObject({ id, game: "truco", me: 0, started: true });
      expect(view.seats[0].name).toBe("Ana");
    });

    it("leave the others to Python, also at the routes that all share", async () => {
      const worker = new FakeWorker((m) => view(m.id, { gameId: "local.p", data: "PICKLE" }));
      const t = new LocalTable(() => worker as unknown as Worker, pages);
      await t.fetch(POST("/api/pig", {}));
      await t.fetch(new Request("http://x/api/games/local.p"));
      expect(worker.sent.filter((m) => m.kind === "request")).toHaveLength(2);
    });

    it("go on in the page when the browser can't keep them", async () => {
      const t = new LocalTable(null, { pig: async () => ({ ...truco, path: "pig" }) });
      const { id } = await (await t.fetch(POST("/api/pig", create))).json();
      localStorage.clear();
      expect((await t.fetch(new Request(`http://x/api/games/${id}`))).status).toBe(200);
    });

    it("are asked for again when they didn't load", async () => {
      let tries = 0;
      const load = async () => {
        if (!tries++) throw new Error("no network");
        return truco;
      };
      const t = new LocalTable(null, { truco: load });
      await expect(t.ready("truco")).rejects.toThrow("no network");
      expect(await t.ready("truco")).toBe(true);
    });

    it("answer 404 to a table that nobody has, where there is no Python", async () => {
      const t = new LocalTable(null, pages);
      const answers = ["/api/games/local.gone", "/api/pig/local.gone"].map(
        async (path) => (await t.fetch(new Request(`http://x${path}`))).status,
      );
      expect(await Promise.all(answers)).toEqual([404, 404]);
      expect(await t.ready("pig")).toBe(false);
    });

    it("say so in the log when they break, and fail as the network does", async () => {
      const broken = { ...truco, create: () => assertNever() };
      const t = new LocalTable(null, { truco: async () => broken });
      await expect(t.fetch(POST("/api/games", create))).rejects.toThrow(TypeError);
      expect(log.buffer.at(-1)).toMatchObject({ level: "error", event: "engine.failed" });
    });

    it("are found by their files, and each path says its game", async () => {
      expect(["/api/games", "/api/bots/presets", "/api/pig"].map(gameAt)).toEqual([
        "truco",
        "truco",
        "pig",
      ]);
      expect(await localGamesAvailable("truco")).toBe(true);
    });
  });

  it("answers only the requests of local games", () => {
    expect(isLocalRequest(new Request("http://x/api/games/local.abc/act"))).toBe(true);
    expect(isLocalRequest(new Request("http://x/api/games/Ab-9_xyz"))).toBe(false);
    expect(isLocalRequest(new Request("http://x/api/games"))).toBe(false);
    // any game's own routes, with no list to keep
    expect(isLocalRequest(new Request("http://x/api/pig/local.abc/play"))).toBe(true);
    expect(isLocalRequest(new Request("http://x/api/pig/abc/play"))).toBe(false);
    expect(isLocalRequest(new Request("http://x/local.abc/play"))).toBe(false);
  });

  it("sends the request as the API would get it and answers with its JSON", async () => {
    const { worker, table: t } = table((m) => view(m.id));
    const res = await t.fetch(
      new Request("http://x/api/games/local.abc/act?since=4", {
        method: "POST",
        headers: { "X-Seat-Token": "tok" },
        body: JSON.stringify({ action: { kind: "quiero" } }),
      }),
    );
    expect(res.status).toBe(200);
    expect(await res.json()).toEqual({ version: 3 });
    const sent = worker.sent.at(-1)!;
    expect(sent).toMatchObject({
      kind: "request",
      method: "POST",
      path: "/api/games/local.abc/act",
      query: { since: "4" },
      body: '{"action":{"kind":"quiero"}}',
    });
    expect(sent.kind === "request" && sent.headers["x-seat-token"]).toBe("tok");
  });

  it("saves a game that changed and puts it back after a reload", async () => {
    const first = table((m) => view(m.id, { gameId: "local.abc", data: "PICKLE" }));
    await first.table.fetch(new Request("http://x/api/games/local.abc"));
    expect(JSON.parse(localStorage.getItem("localgame:local.abc")!).data).toBe("PICKLE");

    // A new page: the first request restores the saved game, once.
    const second = table((m) =>
      m.kind === "restore" ? { id: m.id, kind: "restored", ok: true } : view(m.id),
    );
    await second.table.fetch(new Request("http://x/api/games/local.abc"));
    await second.table.fetch(new Request("http://x/api/games/local.abc"));
    const kinds = second.worker.sent.map((m) => m.kind);
    expect(kinds).toEqual(["restore", "request", "request"]);
  });

  it("keeps only the most recent games", () => {
    for (let i = 0; i < LOCAL_KEEP + 2; i++) saveLocalGame(`local.g${i}`, "x", 1000 + i);
    const kept = Object.keys(localStorage).filter((k) => k.startsWith("localgame:"));
    expect(kept.sort()).toEqual(
      Array.from({ length: LOCAL_KEEP }, (_, i) => `localgame:local.g${i + 2}`).sort(),
    );
  });

  it("fails like a network error when the engine can't run", async () => {
    const { table: t } = table((m) => ({ id: m.id, kind: "failed", message: "no wasm" }));
    expect(await t.ready("pig")).toBe(false);
    await expect(t.fetch(new Request("http://x/api/games/local.abc"))).rejects.toThrow(TypeError);
  });
});
