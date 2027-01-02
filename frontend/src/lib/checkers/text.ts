/** Checkers' words at the table. */
import { t } from "$lib/i18n.svelte";
import type { CheckersEvent, CheckersView } from "./types";

type Table = Pick<CheckersView, "seats" | "me">;

/** A line for an event, or null for one the table shows otherwise. */
export function eventText(e: CheckersEvent, view: Table): string | null {
  const name = view.seats[e.seat ?? -1]?.name ?? "";
  const mine = e.seat != null && e.seat === view.me;
  if (e.kind === "deal") return mine ? t("checkers.youStart") : t("checkers.starts", { name });
  if (e.kind === "huff") return mine ? t("checkers.youHuffed") : t("checkers.blew", { name });
  if (e.kind !== "play") return null;
  if (e.crowned) return mine ? t("checkers.youCrowned") : t("checkers.crowned", { name });
  const n = e.taken?.length ?? 0;
  if (!n) return null;
  if (n === 1) return mine ? t("checkers.youTookOne") : t("checkers.tookOne", { name });
  return mine ? t("checkers.youTook", { n }) : t("checkers.took", { name, n });
}

/** Who won, for whoever is at this device. */
export function outcome(view: CheckersView, mySeats: readonly number[]): string {
  const [winner] = view.winners;
  if (winner === undefined) return t("checkers.draw");
  const alone = mySeats.length === 1;
  if (alone && winner === mySeats[0]) return t("checkers.youWon");
  return t("checkers.won", { name: view.seats[winner].name });
}

/** Why it ended. */
export function why(view: CheckersView): string {
  const [winner] = view.winners;
  const loser = winner === undefined ? "" : view.seats[1 - winner].name;
  return view.end ? t(`checkers.end.${view.end}`, { name: loser }) : "";
}
