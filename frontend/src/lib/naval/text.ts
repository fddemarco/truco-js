/** Naval battle's words at the table. */
import { t } from "$lib/i18n.svelte";
import { cellName } from "./board";
import type { NavalEvent, NavalView, ShipKind } from "./types";

/** "el crucero", inside a sentence. */
export const theShip = (kind: ShipKind): string => t(`naval.the.${kind}`);
export const cellNames = (cells: readonly number[]): string => cells.map(cellName).join(" ");

/** A line for an event, or null for one the table shows otherwise. */
export function eventText(e: NavalEvent, view: Pick<NavalView, "seats" | "me">): string | null {
  const name = view.seats[e.seat ?? -1]?.name ?? "";
  if (e.kind === "starts")
    return e.seat === view.me ? t("naval.youStart") : t("naval.starts", { name });
  if (e.kind !== "fire") return null;
  const shots = e.shots ?? [];
  const sunk = shots.flatMap((s) => (s.ship ? [theShip(s.ship.kind)] : []));
  if (shots.length === 1) {
    const cell = cellName(shots[0].cell);
    if (sunk.length) return t("naval.ev.sunk", { cell, ship: sunk[0] });
    return t(shots[0].result === "miss" ? "naval.ev.miss" : "naval.ev.hit", { cell });
  }
  const hits = shots.filter((s) => s.result !== "miss").length;
  if (sunk.length)
    return t("naval.ev.salvoSunk", { hits, n: shots.length, ships: sunk.join(", ") });
  return t(hits ? "naval.ev.salvo" : "naval.ev.salvoMiss", { hits, n: shots.length });
}
