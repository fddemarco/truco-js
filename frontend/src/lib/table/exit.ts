/**
 * Ending a game early from any table's menu: giving it up (Rendirse) or, for the host, ending
 * it for everyone. TableShell provides it, asks before doing it and draws the end; a table's
 * menu (TableMenu, truco's own) only adds the rows. Outside a shell there is none.
 */
import { getContext, setContext } from "svelte";
import { isLocalGame } from "$lib/local/localTable";
import type { TableView } from "./types";

export type ExitKind = "forfeit" | "end";

export interface TableExit {
  can(kind: ExitKind): boolean;
  ask(kind: ExitKind): void;
  /** Once the game is over, back to its room (null: it had none, or this device wasn't in it);
   * `open`: someone is there already. */
  again: { go(): void; open: boolean } | null;
  /** The game is a part of something else (truco's story): where its table goes back to,
   * instead of to another game like it. */
  back: TableBack | null;
}

export interface TableBack {
  href: string;
  label: string;
}

const KEY = Symbol("table-exit");

export const provideTableExit = (exit: TableExit): TableExit => setContext(KEY, exit);
export const tableExit = (): TableExit | null => getContext<TableExit | undefined>(KEY) ?? null;

/** Whether the game is being played: started and not over, by its rules or before them. */
export const running = (view: TableView | null): boolean =>
  !!view?.started && !view.ended && !view.result && !view.finished;

/**
 * What this device may do. The host ends the game when other people play it (one person
 * against bots just forfeits); a device its players share ends it instead of choosing who
 * gives up.
 */
export function canExit(
  kind: ExitKind,
  view: TableView | null,
  seat: number | null,
  mySeats: number[],
  host: boolean,
): boolean {
  if (!view || !running(view)) return false;
  if (kind === "end") return host && view.seats.filter((s) => s.kind === "human").length > 1;
  return seat !== null && (mySeats.length === 1 || !host);
}

/** How the game ended for this device: null when nobody won or it has no seat. */
export function endOutcome(view: TableView, mySeats: number[]): "win" | "lose" | null {
  const winners = view.ended?.winners ?? [];
  if (!winners.length || !mySeats.length) return null;
  const won = mySeats.filter((s) => winners.includes(s)).length;
  if (won > 0 && won < mySeats.length) return null; // both sides share the device
  return won ? "win" : "lose";
}

/** Seconds left of the wait for a player who left (`forfeit_at`, on the server's clock). */
export const secondsLeft = (forfeitAt: number, now: number, offset: number): number =>
  Math.max(0, Math.ceil((forfeitAt - offset - now) / 1000));

/** Where another game like this one is set up: on this device, or the game's home. */
export const newGame = (view: { id: string; game: string }): string =>
  `/${view.game}${isLocalGame(view.id) ? "/local" : ""}`;
