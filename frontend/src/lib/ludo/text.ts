/** Ludo's words at the table: the colours and a line for what a move did. */
import { t, type MessageKey } from "$lib/i18n.svelte";
import type { LudoEvent, LudoView } from "./types";

/** An arm's colour, as its tokens are called: "rojas". */
export const colourName = (arm: number): string => t(`ludo.colour.${arm}` as MessageKey);

/** What a step's events come to, in one line: the last of them that has something to say. */
export function newsOf(
  events: readonly LudoEvent[],
  view: Pick<LudoView, "seats" | "me">,
): string | null {
  const name = (seat?: number | null) => view.seats[seat ?? -1]?.name ?? "";
  const lines = events.map((e) => {
    const [who, n] = [name(e.seat), e.die ?? 0];
    switch (e.kind) {
      case "reparto":
        return t("ludo.ev.reparto", { name: who });
      case "tirar":
        return t("ludo.ev.tirar", { name: who, n });
      case "tres_seises":
        return t("ludo.ev.tresSeises", { name: who });
      case "pasar":
        return t(events[0].die === 6 ? "ludo.ev.sigue" : "ludo.ev.pasar", {
          name: who,
          n: events[0].die ?? 0,
        });
      case "mover":
        return e.start === 0 ? t("ludo.ev.salir", { name: who }) : null;
      case "comer":
        return t("ludo.ev.comer", { name: who, other: name(e.target) });
      case "llegar":
        return t("ludo.ev.llegar", { name: who });
      default:
        return null;
    }
  });
  return lines.findLast((x) => x !== null) ?? null;
}
