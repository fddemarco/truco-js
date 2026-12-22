/** Generala's words at the table: the boxes' names and a line for each event. */
import { t, type MessageKey } from "$lib/i18n.svelte";
import { numberOf } from "./rules";
import type { Box, GeneralaEvent, GeneralaView } from "./types";

/** A box's name; the games' are game terms, the same in every language. */
export const boxName = (box: Box): string => t(`generala.box.${box}` as MessageKey);
/** What its row or button shows: the number, or the game. */
export const boxLabel = (box: Box): string => {
  const number = numberOf(box);
  return number ? String(number) : boxName(box);
};

/** A line for an event, or null for one the table shows otherwise. */
export function eventText(e: GeneralaEvent, view: Pick<GeneralaView, "seats">): string | null {
  const name = view.seats[e.seat ?? -1]?.name ?? "";
  switch (e.kind) {
    case "reparto":
      return t("generala.ev.reparto", { name });
    case "tirar":
      return t("generala.ev.tirar", { name, dice: (e.dice ?? []).join(" ") });
    case "anotar": {
      const [points, box] = [e.points?.[0] ?? 0, boxName(e.box!)];
      return t(points ? "generala.ev.anotar" : "generala.ev.tachar", { name, points, box });
    }
    case "servida":
      return t("generala.ev.servida", { name });
    default:
      return null;
  }
}
