/** Batalla naval's words at the table. */
import { t } from "$lib/i18n.svelte";
import { cellName } from "./board";
import type { NavalEvent, NavalView, ShipKind } from "./types";

/** "el crucero", inside a sentence. */
export const theShip = (kind: ShipKind): string => t(`naval.the.${kind}`);
export const cellNames = (cells: readonly number[]): string => cells.map(cellName).join(" ");

/** A line for an event, or null for one the table shows otherwise. */
export function eventText(e: NavalEvent, view: Pick<NavalView, "seats" | "me">): string | null {
  const name = view.seats[e.seat ?? -1]?.name ?? "";
  if (e.kind === "empieza")
    return e.seat === view.me ? t("naval.youStart") : t("naval.starts", { name });
  if (e.kind !== "tirar") return null;
  const shots = e.shots ?? [];
  const sunk = shots.flatMap((s) => (s.ship ? [theShip(s.ship.kind)] : []));
  if (shots.length === 1) {
    const cell = cellName(shots[0].cell);
    if (sunk.length) return t("naval.ev.hundido", { cell, ship: sunk[0] });
    return t(shots[0].result === "agua" ? "naval.ev.agua" : "naval.ev.tocado", { cell });
  }
  const hits = shots.filter((s) => s.result !== "agua").length;
  if (sunk.length)
    return t("naval.ev.salvaHundido", { hits, n: shots.length, ships: sunk.join(", ") });
  return t(hits ? "naval.ev.salva" : "naval.ev.salvaAgua", { hits, n: shots.length });
}
