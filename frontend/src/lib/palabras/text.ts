/** The word game's words at the table: a line for each event. */
import { t } from "$lib/i18n.svelte";
import type { PalabrasEvent, PalabrasView } from "./types";

const nameOf = (view: Pick<PalabrasView, "seats">, seat: number | null | undefined) =>
  seat !== null && seat !== undefined ? (view.seats[seat]?.name ?? "") : "";

/** A line for an event, or null for one the table shows otherwise. */
export function eventText(e: PalabrasEvent, view: Pick<PalabrasView, "seats">): string | null {
  const name = nameOf(view, e.seat);
  switch (e.kind) {
    case "reparto":
      return t("palabras.ev.reparto", { name });
    case "jugar":
      return t("palabras.ev.jugar", {
        name,
        words: (e.words ?? []).join(" + "),
        points: e.points?.[0] ?? 0,
      });
    case "cambiar":
      return t(e.number === 1 ? "palabras.ev.cambiarUna" : "palabras.ev.cambiar", {
        name,
        n: e.number ?? 0,
      });
    case "pasar":
      return t("palabras.ev.pasar", { name });
    case "fin":
      return name ? t("palabras.ev.fin", { name }) : t("palabras.ev.finQuieto");
    default:
      return null;
  }
}
