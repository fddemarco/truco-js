/** Backgammon's words at the table: the dice, and a line for each event. */
import { t } from "$lib/i18n.svelte";
import type { BackgammonEvent, BackgammonView } from "./types";

/** The dice left to play: "5 y 3", "4, 3 veces". */
export function diceText(dice: readonly number[]): string {
  const [a, b] = dice;
  if (dice.length < 2) return String(a ?? "");
  if (a !== b) return t("backgammon.and", { a, b });
  return t("backgammon.times", { n: a, times: dice.length });
}

/** A line for an event, or null for one the table shows otherwise. */
export function eventText(
  e: BackgammonEvent,
  view: Pick<BackgammonView, "seats">,
  me: number | null = null,
): string | null {
  const [a, b] = view.seats.map((s) => s.name);
  const name = view.seats[e.seat ?? -1]?.name ?? "";
  const [x = 0, y = 0] = e.dice ?? [];
  const n = e.value ?? 0;
  switch (e.kind) {
    case "reparto":
      return t("backgammon.ev.reparto", { a, b, x, y, name });
    case "tirar":
      return t("backgammon.ev.tirar", { name, dice: t("backgammon.and", { a: x, b: y }) });
    case "mover":
      return e.moves?.some((m) => m.hit) ? t("backgammon.ev.hit", { name }) : null;
    case "pasar":
      return e.seat === me ? t("backgammon.ev.youPass") : t("backgammon.ev.pasar", { name });
    case "doblar":
      return t("backgammon.ev.doblar", { name, n });
    case "aceptar":
      return t("backgammon.ev.aceptar", { name, n });
    case "rechazar":
      return t("backgammon.ev.rechazar", { name });
    default:
      return null;
  }
}
