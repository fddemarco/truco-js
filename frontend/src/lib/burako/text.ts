/** Burako's words at the table: tiles, teams, and a line for each event. */
import { t } from "$lib/i18n.svelte";
import { isJoker } from "./rules";
import type { BurakoEvent, BurakoMove, BurakoView, COLORS, Tile } from "./types";

const colorText = (c: Tile) => t(`burako.color.${c.suit as (typeof COLORS)[number]}`);

/** "7 red", "joker". */
export const tileText = (c: Tile) =>
  isJoker(c) ? t("card.joker") : t("burako.tile", { n: c.number, color: colorText(c) });

/** Several tiles in a few letters, the colour once if it is the same: "5 6 7 red". */
export function shortText(tiles: readonly Tile[]): string {
  const colors = new Set(tiles.filter((c) => !isJoker(c)).map(colorText));
  const names = tiles.map((c) => (isJoker(c) ? t("card.joker") : String(c.number))).join(" ");
  return colors.size === 1 ? t("burako.tile", { n: names, color: [...colors][0] }) : names;
}

/** A team by its players: a seat's name, or both partners' in pairs. */
export function teamName(view: Pick<BurakoView, "seats">, team: number): string {
  const names = view.seats.filter((s) => s.team === team).map((s) => s.name);
  return names.length === 2 ? t("burako.team", { a: names[0], b: names[1] }) : (names[0] ?? "");
}

/** A line for an event, or null for one the table shows otherwise. */
export function eventText(e: BurakoEvent, view: Pick<BurakoView, "seats">): string | null {
  const name = e.seat !== null && e.seat !== undefined ? (view.seats[e.seat]?.name ?? "") : "";
  switch (e.kind) {
    case "deal":
      return t("burako.ev.deal", { name });
    case "draw":
      return t("burako.ev.draw", { name });
    case "take":
      return t("burako.ev.take", { name, n: e.cards?.length ?? 0 });
    case "swap":
      return t("burako.ev.swap", { name, tile: e.card ? tileText(e.card) : "" });
    case "lay":
      return t("burako.ev.lay", { name, tiles: shortText(e.cards ?? []) });
    case "canasta":
      return t(e.pure ? "burako.ev.clean" : "burako.ev.mixed", { name });
    case "discard":
      return e.card ? t("burako.ev.discard", { name, tile: tileText(e.card) }) : null;
    case "pot":
      return t(e.direct ? "burako.ev.potDirect" : "burako.ev.pot", { name });
    case "close":
      return t("burako.ev.close", { name });
    case "no_deck":
      return t("burako.ev.noDeck");
    case "result":
      return e.team !== null && e.team !== undefined
        ? t("burako.won", { name: teamName(view, e.team) })
        : null;
    default:
      return null;
  }
}

/** The hint in words: of several melds, the first (the next hint has the next one). */
export function hintText(m: BurakoMove): string {
  switch (m.kind) {
    case "draw":
      return t("burako.hint.draw");
    case "take":
      return t("burako.hint.take");
    case "swap":
      return t("burako.hint.swap");
    case "lay":
      return t("burako.hint.lay", { tiles: shortText(m.lays[0]?.tiles ?? []) });
    default:
      return t("burako.hint.discard", { tile: m.tile ? tileText(m.tile) : "" });
  }
}
