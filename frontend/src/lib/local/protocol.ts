/** Messages between the page (./localTable.ts) and the offline table's worker (./worker.ts). */
import type { Level } from "$lib/log";

export type WorkerRequest =
  | { id: number; kind: "ready" }
  | { id: number; kind: "restore"; gameId: string; data: string }
  | {
      id: number;
      kind: "request";
      method: string;
      path: string;
      query: Record<string, string>;
      headers: Record<string, string>;
      body: string | null;
    };

export type WorkerReply =
  | { id: number; kind: "ready" }
  | { id: number; kind: "restored"; ok: boolean }
  | {
      id: number;
      kind: "response";
      status: number;
      body: unknown;
      // The game this request changed, pickled: the page keeps it to survive a reload.
      save: { gameId: string; data: string } | null;
    }
  | { id: number; kind: "failed"; message: string }
  // A log line of the game code (structlog in the backend), sent whenever it is written: the
  // page adds it to its own log (`window.__trucoLogs`, shipped like any entry). `id` is 0.
  | { id: 0; kind: "log"; level: Level; event: string; fields: Record<string, unknown> };
