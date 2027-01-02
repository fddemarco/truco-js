/** The word game's words at the table: a line for each event. */
import { t } from "$lib/i18n.svelte";
import type { WordboardEvent, WordboardView } from "./types";

const nameOf = (view: Pick<WordboardView, "seats">, seat: number | null | undefined) =>
  seat !== null && seat !== undefined ? (view.seats[seat]?.name ?? "") : "";

/** A line for an event, or null for one the table shows otherwise. */
export function eventText(e: WordboardEvent, view: Pick<WordboardView, "seats">): string | null {
  const name = nameOf(view, e.seat);
  switch (e.kind) {
    case "deal":
      return t("wordboard.ev.deal", { name });
    case "play":
      return t("wordboard.ev.play", {
        name,
        words: (e.words ?? []).join(" + "),
        points: e.points?.[0] ?? 0,
      });
    case "swap":
      return t(e.number === 1 ? "wordboard.ev.swapOne" : "wordboard.ev.swap", {
        name,
        n: e.number ?? 0,
      });
    case "pass":
      return t("wordboard.ev.pass", { name });
    case "fin":
      return name ? t("wordboard.ev.fin", { name }) : t("wordboard.ev.idleEnd");
    default:
      return null;
  }
}
