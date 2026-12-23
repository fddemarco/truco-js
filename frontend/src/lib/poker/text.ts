/** Poker's words: chips, the name of a hand, and a line for each event. */
import { englishIndex } from "$lib/englishCards";
import { i18n, t } from "$lib/i18n.svelte";
import type { HandKind, MadeHand, PokerEvent, PokerView } from "./types";

/** Chips with the reader's separator: 1.000 or 1,000. */
export const chips = (n: number) =>
  n.toLocaleString(i18n.locale === "en" ? "en-US" : "es-AR", { useGrouping: "always" });

export const kindName = (kind: HandKind) => t(`poker.kind.${kind}`);

/** A hand with the cards it is named after: "Par de K", "Full: 7 con K". */
export function handName({ kind, cards }: MadeHand): string {
  const at = (i: number) => englishIndex(cards[i]?.number ?? 0);
  switch (kind) {
    case "carta_alta":
    case "par":
    case "pierna":
    case "escalera":
    case "poker":
      return t(`poker.made.${kind}`, { a: at(0) });
    case "doble_par":
      return t("poker.made.doble_par", { a: at(0), b: at(2) });
    case "full":
      return t("poker.made.full", { a: at(0), b: at(3) });
    default:
      return kindName(kind);
  }
}

type Named = Pick<PokerView, "seats">;

/** A line for an event, or null for one the table shows otherwise. */
export function eventText(e: PokerEvent, view: Named): string | null {
  const seat = e.seat !== null && e.seat !== undefined ? view.seats[e.seat] : undefined;
  const name = seat?.name ?? "";
  const n = chips(e.amount);
  switch (e.kind) {
    case "reparto":
      return t("poker.ev.reparto", { name });
    case "irse":
    case "pasar":
      return t(`poker.ev.${e.kind}`, { name });
    case "igualar":
      return t(e.all_in ? "poker.ev.allIn" : "poker.ev.igualar", { name, n });
    case "apostar":
    case "subir":
      return t(e.all_in ? "poker.ev.allIn" : `poker.ev.${e.kind}`, {
        name,
        n: e.all_in ? n : chips(e.to),
      });
    case "calle":
      return e.street ? t(`poker.street.${e.street}`) : null;
    case "mostrar":
      return seat?.made ? t("poker.ev.mostrar", { name, hand: handName(seat.made) }) : null;
    case "afuera":
      return t("poker.ev.afuera", { name, n: e.number ?? 0 });
    case "resultado":
      return t("poker.won", { name });
    default:
      return null;
  }
}

/** Who took the pot, with what: a line per winner. */
export function outcome(view: Pick<PokerView, "seats" | "hand_over" | "showdown">): string[] {
  if (!view.hand_over) return [];
  return view.seats
    .filter((s) => s.won > 0)
    .sort((a, b) => b.won - a.won)
    .map((s) => {
      const line = t("poker.wins", { name: s.name, n: chips(s.won) });
      return view.showdown && s.made ? `${line} · ${handName(s.made)}` : line;
    });
}

/** What a player did last on this street, over their picture. */
export function didText(seat: PokerView["seats"][number]): string | null {
  switch (seat.did) {
    case "ciega":
    case null:
    case undefined:
      return seat.all_in ? t("poker.allIn") : null;
    case "irse":
      return t("poker.did.irse");
    default:
      if (seat.all_in) return t("poker.allIn");
      return t(`poker.did.${seat.did as "pasar" | "igualar" | "apostar" | "subir"}`);
  }
}
