/** Messages between the page (./server.ts) and the offline table's worker (./worker.ts). */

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
  | { id: number; kind: "failed"; message: string };
