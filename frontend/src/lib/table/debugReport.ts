/**
 * A bug report of the game on screen, for any table game (TableShell records the view it
 * draws), enough to work out its state later: this tab's log
 * (with the offline engine's lines: every deal, move, reveal and result), the last view the
 * table drew, and, for an offline game, the whole game as this browser saved it. To print the state or
 * replay from it: `pnpm inspect-report <report.json>` if its engine is in TypeScript (`saved_by`),
 * else `uv run python -m app.games.inspect <report.json>` in the backend.
 *
 * `window.__trucoReport()` in the devtools returns it and downloads it; the table menu's
 * "Informe de depuración" downloads it too (phones have no console).
 */
import { log, type Entry } from "$lib/log";
import { isLocalGame, savedLocalGame } from "$lib/local/localTable";
import type { TableView } from "./types";

export interface DebugReport {
  kind: "truco-debug-report";
  version: 1;
  at: string;
  url: string;
  user_agent: string;
  game_id: string | null;
  seat: number | null;
  view: TableView | null;
  /** An offline game as saved in localStorage, else null. */
  saved: string | null;
  /** The game whose engine in TypeScript saved it; null: Python did. */
  saved_by: string | null;
  /** What a one-player game keeps in localStorage ($lib/solo/save), when one is on screen. */
  solo: Record<string, string> | null;
  logs: Entry[];
}

let current: { view: TableView; seat: number | null } | null = null;

/** The table shell keeps this up to date, so a report has the last view it drew. */
export function setReportView(view: TableView | null, seat: number | null = null) {
  current = view ? { view, seat } : null;
  log.context = view ? { game_id: view.id, seat } : {};
}

/** The entries of the one-player game being played (`/<game>/play`), as they are stored. */
function soloEntries(): Record<string, string> | null {
  const game = location.pathname.match(/^\/([^/]+)\/play\/?$/)?.[1];
  if (!game) return null;
  const key = `solo:${game}`;
  return Object.fromEntries(
    Object.keys(localStorage)
      .filter((k) => k === key || k.startsWith(`${key}:`))
      .map((k) => [k, localStorage.getItem(k) ?? ""]),
  );
}

export function debugReport(): DebugReport {
  const gameId = current?.view.id ?? location.pathname.match(/\/play\/([^/]+)/)?.[1] ?? null;
  const saved = gameId && isLocalGame(gameId) ? savedLocalGame(gameId) : null;
  return {
    kind: "truco-debug-report",
    version: 1,
    at: new Date().toISOString(),
    url: location.href,
    user_agent: navigator.userAgent,
    game_id: gameId,
    seat: current?.seat ?? null,
    view: current?.view ?? null,
    saved: saved?.data ?? null,
    saved_by: saved?.game ?? null,
    solo: soloEntries(),
    logs: [...log.buffer],
  };
}

/** Download the report as a JSON file (and return it). */
export function downloadReport(): DebugReport {
  const report = debugReport();
  log.info("debug.report", { game_id: report.game_id, entries: report.logs.length });
  const blob = new Blob([JSON.stringify(report)], { type: "application/json" });
  const a = document.createElement("a");
  a.href = URL.createObjectURL(blob);
  a.download = `truco-${report.game_id ?? "app"}-${report.at.replace(/[:.]/g, "-")}.json`;
  a.click();
  setTimeout(() => URL.revokeObjectURL(a.href), 1000);
  return report;
}

export function installReport(target: Window = window) {
  (target as unknown as { __trucoReport: () => DebugReport }).__trucoReport = downloadReport;
}
