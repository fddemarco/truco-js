/** Dominó's words at the table: who a team is, and a line for each event. */
import { t } from "$lib/i18n.svelte";
import type { DominoEvent, DominoView, Tile } from "./types";

/** A tile's name, the higher number first: "6-3". */
export const tileText = ({ a, b }: Tile) => `${Math.max(a, b)}-${Math.min(a, b)}`;

/** A team by its players: a seat's name, or both partners' in parejas. */
export function teamName(view: Pick<DominoView, "seats">, team: number): string {
  const names = view.seats.filter((s) => s.team === team).map((s) => s.name);
  return names.length === 2 ? t("domino.team", { a: names[0], b: names[1] }) : (names[0] ?? "");
}

/** Numbers in words: "3", "3 ni 5". */
export const numbersText = (numbers: readonly number[]) =>
  [...new Set(numbers)].join(` ${t("domino.nor")} `);

/** A line for an event, or null for one the table shows otherwise. */
export function eventText(e: DominoEvent, view: Pick<DominoView, "seats">): string | null {
  const name = e.seat !== null && e.seat !== undefined ? (view.seats[e.seat]?.name ?? "") : "";
  switch (e.kind) {
    case "reparto":
      return t("domino.ev.reparto", { name });
    case "jugar":
      return e.tile ? t("domino.ev.jugar", { name, tile: tileText(e.tile) }) : null;
    case "robar":
      return t("domino.ev.robar", { name });
    case "pasar":
      return t("domino.ev.pasar", { name });
    case "domino":
      return t("domino.ev.domino", { name });
    case "cierre":
      return t("domino.ev.cierre");
    case "resultado":
      return e.team !== null && e.team !== undefined
        ? t("domino.won", { name: teamName(view, e.team) })
        : null;
    default:
      return null;
  }
}
