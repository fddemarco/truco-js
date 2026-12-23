/** Burako's words at the table: tiles, teams, and a line for each event. */
import { t } from "$lib/i18n.svelte";
import { isComodin } from "./rules";
import type { BurakoEvent, BurakoMove, BurakoView, COLORS, Tile } from "./types";

const colorText = (c: Tile) => t(`burako.color.${c.suit as (typeof COLORS)[number]}`);

/** "7 rojo", "comodín". */
export const tileText = (c: Tile) =>
  isComodin(c) ? "comodín" : t("burako.tile", { n: c.number, color: colorText(c) });

/** Several tiles in a few letters, the colour once if it is the same: "5 6 7 rojo". */
export function shortText(tiles: readonly Tile[]): string {
  const colors = new Set(tiles.filter((c) => !isComodin(c)).map(colorText));
  const names = tiles.map((c) => (isComodin(c) ? "comodín" : String(c.number))).join(" ");
  return colors.size === 1 ? t("burako.tile", { n: names, color: [...colors][0] }) : names;
}

/** A team by its players: a seat's name, or both partners' in parejas. */
export function teamName(view: Pick<BurakoView, "seats">, team: number): string {
  const names = view.seats.filter((s) => s.team === team).map((s) => s.name);
  return names.length === 2 ? t("burako.team", { a: names[0], b: names[1] }) : (names[0] ?? "");
}

/** A line for an event, or null for one the table shows otherwise. */
export function eventText(e: BurakoEvent, view: Pick<BurakoView, "seats">): string | null {
  const name = e.seat !== null && e.seat !== undefined ? (view.seats[e.seat]?.name ?? "") : "";
  switch (e.kind) {
    case "reparto":
      return t("burako.ev.reparto", { name });
    case "robar":
      return t("burako.ev.robar", { name });
    case "levantar":
      return t("burako.ev.levantar", { name, n: e.cards?.length ?? 0 });
    case "cambiar":
      return t("burako.ev.cambiar", { name, tile: e.card ? tileText(e.card) : "" });
    case "bajar":
      return t("burako.ev.bajar", { name, tiles: shortText(e.cards ?? []) });
    case "canasta":
      return t(e.pure ? "burako.ev.pura" : "burako.ev.impura", { name });
    case "tirar":
      return e.card ? t("burako.ev.tirar", { name, tile: tileText(e.card) }) : null;
    case "muerto":
      return t(e.direct ? "burako.ev.muertoYa" : "burako.ev.muerto", { name });
    case "cerrar":
      return t("burako.ev.cerrar", { name });
    case "sin_mazo":
      return t("burako.ev.sinMazo");
    case "resultado":
      return e.team !== null && e.team !== undefined
        ? t("burako.won", { name: teamName(view, e.team) })
        : null;
    default:
      return null;
  }
}

/** The hint in words: of several juegos, the first (the next hint has the next one). */
export function hintText(m: BurakoMove): string {
  switch (m.kind) {
    case "robar":
      return t("burako.hint.robar");
    case "levantar":
      return t("burako.hint.levantar");
    case "cambiar":
      return t("burako.hint.cambiar");
    case "bajar":
      return t("burako.hint.bajar", { tiles: shortText(m.lays[0]?.tiles ?? []) });
    default:
      return t("burako.hint.tirar", { tile: m.tile ? tileText(m.tile) : "" });
  }
}
