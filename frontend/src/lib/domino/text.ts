/** Dominó's words at the table: who a team is, and a line for each event. */
import { t } from "$lib/i18n.svelte";
import type { DominoEvent, DominoView, Tile } from "./types";

/** A tile's name, the higher number first: "6-3". */
export const tileText = ({ a, b }: Tile) => `${Math.max(a, b)}-${Math.min(a, b)}`;

/** A team by its players: a seat's name, or both partners' in pairs. */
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
    case "deal":
      return t("domino.ev.deal", { name });
    case "play":
      return e.tile ? t("domino.ev.play", { name, tile: tileText(e.tile) }) : null;
    case "draw":
      return t("domino.ev.draw", { name });
    case "pass":
      return t("domino.ev.pass", { name });
    case "domino":
      return t("domino.ev.domino", { name });
    case "block":
      return t("domino.ev.block");
    case "result":
      return e.team !== null && e.team !== undefined
        ? t("domino.won", { name: teamName(view, e.team) })
        : null;
    default:
      return null;
  }
}
