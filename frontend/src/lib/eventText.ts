/**
 * The table's moves in words: the banners and what a player says out loud.
 * Pure functions of the event and the view, so both table layouts and the tests share them.
 * Game terms (envido, truco, quiero...) stay in Spanish in every locale.
 */
import type { GameEvent, GameView } from "$lib/api/client";
import { LOUD, type Beat } from "$lib/animation";
import { cardName } from "$lib/cardText";
import { type Suit } from "$lib/cards";
import { ACTION_LABELS, HAND_KINDS } from "$lib/game";
import { t } from "$lib/i18n.svelte";

/** A seat's name. */
export type NameOf = (seat: number | null | undefined) => string;

/** An event in words. */
export function describeEvent(
  e: GameEvent | Beat,
  view: Pick<GameView, "team_names">,
  nameOf: NameOf,
): string {
  const who = nameOf(e.seat);
  const by = (text: string) => `${who}: ${text}`;
  switch (e.kind) {
    case "deal": {
      // A beat keeps its event: the deal's modality is there.
      const hk = ("event" in e ? e.event : e).hand_kind;
      const kind = hk ? ` · ${HAND_KINDS[hk] ?? hk}` : "";
      return `— ${t("game.handNumber", { n: e.number ?? "" })}${kind} —`;
    }
    case "hand_end":
      return t("game.handPoints", {
        ta: view.team_names[0],
        tb: view.team_names[1],
        a: e.points?.[0] ?? 0,
        b: e.points?.[1] ?? 0,
      });
    case "result":
      return `${e.points?.join("–")}`;
    case "round":
      if (e.seat == null) return t("game.roundTie", { n: e.number ?? "" });
      return t("game.roundWon", { n: e.number ?? "", name: who });
    case "envido_resolved": {
      // No quiero has no winner seat: the chanter's team takes the points.
      const pts = e.points ?? [0, 0];
      const team = pts[1] > pts[0] ? 1 : 0;
      if (e.seat == null)
        return `${t("game.envidoTeam", { team: view.team_names[team] })} (+${pts[team]})`;
      const tally = e.number != null ? ` ${t("game.withTally", { n: e.number })}` : "";
      return `${who} ${t("game.envidoWon")}${tally} (+${pts[team]})`;
    }
    case "flor_resolved": {
      const [a, b] = e.points ?? [0, 0];
      const pts = `(+${Math.max(a, b)})`;
      if (e.seat == null)
        return `${t("game.florTeam", { team: view.team_names[b > a ? 1 : 0] })} ${pts}`;
      return `${who} ${t("game.florWon")} ${t("game.withTally", { n: e.number ?? "" })} ${pts}`;
    }
    case "interference":
      return by(t("game.interference"));
    case "play":
      return e.card ? by(cardName(e.card.number, e.card.suit as Suit)) : who;
    case "declare":
      return by(t("game.tallySaid", { n: e.number ?? "" }));
    case "claim":
      return by(
        `${ACTION_LABELS.claim} (${t("upheld" in e && e.upheld ? "game.claimUpheld" : "game.claimRejected")})`,
      );
    default:
      return by(sayingOf(e.kind));
  }
}

/** A move's own words. */
const sayingOf = (kind: string): string =>
  ACTION_LABELS[kind as keyof typeof ACTION_LABELS] ?? kind;

/** What a player says out loud in this beat. */
export function said(b: Beat): string {
  if (b.kind === "declare") return String(b.number);
  const label = sayingOf(b.kind);
  return LOUD.has(b.kind) ? `¡${label}!` : label;
}
