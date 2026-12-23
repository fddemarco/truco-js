/** Damas' words at the table. */
import { t } from "$lib/i18n.svelte";
import type { DamasEvent, DamasView } from "./types";

type Table = Pick<DamasView, "seats" | "me">;

/** A line for an event, or null for one the table shows otherwise. */
export function eventText(e: DamasEvent, view: Table): string | null {
  const name = view.seats[e.seat ?? -1]?.name ?? "";
  const mine = e.seat != null && e.seat === view.me;
  if (e.kind === "reparto") return mine ? t("damas.youStart") : t("damas.starts", { name });
  if (e.kind === "soplar") return mine ? t("damas.youBlew") : t("damas.blew", { name });
  if (e.kind !== "jugar") return null;
  if (e.crowned) return mine ? t("damas.youCrowned") : t("damas.crowned", { name });
  const n = e.taken?.length ?? 0;
  if (!n) return null;
  if (n === 1) return mine ? t("damas.youTookOne") : t("damas.tookOne", { name });
  return mine ? t("damas.youTook", { n }) : t("damas.took", { name, n });
}

/** Who won, for whoever is at this device. */
export function outcome(view: DamasView, mySeats: readonly number[]): string {
  const [winner] = view.winners;
  if (winner === undefined) return t("damas.tablas");
  const alone = mySeats.length === 1;
  if (alone && winner === mySeats[0]) return t("damas.youWon");
  return t("damas.won", { name: view.seats[winner].name });
}

/** Why it ended. */
export function why(view: DamasView): string {
  const [winner] = view.winners;
  const loser = winner === undefined ? "" : view.seats[1 - winner].name;
  return view.end ? t(`damas.end.${view.end}`, { name: loser }) : "";
}
