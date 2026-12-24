/**
 * What every table game's view has, whatever the game (the server's `TableView`,
 * `backend/app/schemas.py`): the table kit in this folder is written against these fields
 * only. A game's own view (truco's `GameView`) adds the rest.
 */
import type { EndView, Marker, SeatView } from "$lib/api/client";

export type { EndView };

export interface TableSeatView {
  seat: number;
  name: string;
  character: SeatView["character"];
  marker: Marker | null;
  kind: string;
  joined: boolean;
  online: boolean;
  /** They left: when the game ends without them (server clock). */
  forfeit_at?: number | null;
}

export interface TableView {
  id: string;
  game: string;
  version: number;
  server_ms: number;
  started: boolean;
  seats: TableSeatView[];
  to_act?: number | null;
  /** When the table deals next (server clock), while it waits to. */
  deal_at?: number | null;
  /** Before the start: when the server drops the game if its seats aren't all taken. */
  lobby_until?: number | null;
  /** The seat this view is for (null: a spectator). */
  me?: number | null;
  /** The newest step: what the client asks to replay from. */
  step: number;
  /** The moves since the ones the client had, each with the table right after it. */
  steps?: { index: number; view: object }[];
  /** Set once the game is over (it deals no more). */
  result?: unknown;
  /** The same, in the games that say it this way (not truco). */
  finished?: boolean;
  /** Set once the game ended before its rules ended it: a forfeit, a player who left, the host. */
  ended?: EndView | null;
}

/** When the table deals next on this device's clock, if it is waiting to. */
export function nextDeal(view: TableView, offset: number): { endsAt: number } | null {
  if (view.deal_at == null || view.result) return null;
  return { endsAt: view.deal_at - offset };
}
