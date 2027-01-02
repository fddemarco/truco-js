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
      case "deal":
        return t("ludo.ev.deal", { name: who });
      case "roll":
        return t("ludo.ev.roll", { name: who, n });
      case "three_sixes":
        return t("ludo.ev.threeSixes", { name: who });
      case "pass":
        return t(events[0].die === 6 ? "ludo.ev.again" : "ludo.ev.pass", {
          name: who,
          n: events[0].die ?? 0,
        });
      case "move":
        return e.start === 0 ? t("ludo.ev.come_out", { name: who }) : null;
      case "capture":
        return t("ludo.ev.capture", { name: who, other: name(e.target) });
      case "arrive":
        return t("ludo.ev.arrive", { name: who });
      default:
        return null;
    }
  });
  return lines.findLast((x) => x !== null) ?? null;
}
