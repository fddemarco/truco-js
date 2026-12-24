/**
 * Modo Fiesta's events in words, for the move log and the table's banner. Null for an event
 * that isn't the party's, so the table's own `describe` handles it.
 */
import type { GameEvent } from "$lib/api/client";
import { cardName, type Suit } from "$lib/cards";
import { t } from "$lib/i18n.svelte";
import { modName } from "./catalog";

export const PARTY_EVENTS = new Set([
  "modificador",
  "usar_poder",
  "flor_fiesta",
  "desafio",
  "carta_trucha",
  "carta_oculta",
]);

export function describeParty(
  e: GameEvent,
  who: (seat: number | null | undefined) => string,
  teams: string[],
): string | null {
  const card = e.card ? cardName(e.card.number, e.card.suit as Suit) : "";
  switch (e.kind) {
    case "modificador": {
      const name = modName(e.power ?? "");
      return e.team == null
        ? t("party.event.reveal", { name })
        : t("party.event.revealTeam", { name, team: teams[e.team] });
    }
    case "usar_poder": {
      const name = modName(e.power ?? "");
      if (e.power === "pasar") return t("party.event.pass", { name: who(e.seat) });
      if (e.seat == null) return t("party.event.secret", { name, team: teams[e.team ?? 0] });
      return e.target != null && e.target !== e.seat
        ? t("party.event.useAt", { who: who(e.seat), name, target: who(e.target) })
        : t("party.event.use", { who: who(e.seat), name });
    }
    case "flor_fiesta":
      return t("party.event.flor", {
        team: teams[e.team ?? 0],
        n: e.number ?? "",
        points: Math.max(...(e.points ?? [0])),
      });
    case "desafio":
      return t(e.upheld ? "party.event.caught" : "party.event.missed", {
        who: who(e.seat),
        target: who(e.target),
        n: e.number ?? "",
      });
    case "carta_trucha":
      return t("party.event.trucha", { who: who(e.seat), card });
    case "carta_oculta":
      return t("party.event.oculta", { who: who(e.seat), card });
    default:
      return null;
  }
}
