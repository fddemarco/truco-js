import { beforeEach, describe, expect, it } from "vitest";
import type { WorkerReply, WorkerRequest } from "./protocol";
import { isLocalRequest, LOCAL_KEEP, LocalTable, saveLocalGame } from "./localTable";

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

describe("offline games", () => {
  beforeEach(() => localStorage.clear());

  it("answers only the requests of local games", () => {
    expect(isLocalRequest(new Request("http://x/api/games/local.abc/act"))).toBe(true);
    expect(isLocalRequest(new Request("http://x/api/games/Ab-9_xyz"))).toBe(false);
    expect(isLocalRequest(new Request("http://x/api/games"))).toBe(false);
    // any game's own routes, with no list to keep
    expect(isLocalRequest(new Request("http://x/api/chancho/local.abc/play"))).toBe(true);
    expect(isLocalRequest(new Request("http://x/api/chancho/abc/play"))).toBe(false);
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
    expect(await t.ready()).toBe(false);
    await expect(t.fetch(new Request("http://x/api/games/local.abc"))).rejects.toThrow(TypeError);
  });
});
