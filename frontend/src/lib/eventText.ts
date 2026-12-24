/**
 * The table's moves in words: the banners, the move log and what a player says out loud.
 * Pure functions of the event and the view, so both table layouts and the tests share them.
 * Game terms (envido, truco, quiero...) stay in Spanish in every locale.
 */
import type { GameEvent, GameView } from "$lib/api/client";
import { LOUD, type Beat } from "$lib/animation";
import { cardName, type Suit } from "$lib/cards";
import { ACTION_LABELS, FLOR_ANSWERS, HAND_KINDS } from "$lib/game";
import { t } from "$lib/i18n.svelte";
import { modName } from "$lib/party/catalog";
import { describeParty } from "$lib/party/events";

/** A seat's name as this viewer says it ("vos" for their own seat). */
export type NameOf = (seat: number | null | undefined) => string;

/** An event in words. `withName: false` leaves out who did it, for the log's avatars. */
export function describeEvent(
  e: GameEvent | Beat,
  view: Pick<GameView, "me" | "team_names">,
  nameOf: NameOf,
  withName = true,
): string {
  const who = nameOf(e.seat);
  const by = (text: string) => (withName ? `${who}: ${text}` : text);
  const party = describeParty("event" in e ? e.event : e, nameOf, view.team_names);
  if (party !== null) return party;
  switch (e.kind) {
    case "reparto": {
      // A beat keeps its event: the deal's modality is there.
      const hk = ("event" in e ? e.event : e).hand_kind;
      const kind = hk ? ` · ${HAND_KINDS[hk] ?? hk}` : "";
      return `— ${t("game.handNumber", { n: e.number ?? "" })}${kind} —`;
    }
    case "fin_mano":
      return t("game.manoPoints", {
        ta: view.team_names[0],
        tb: view.team_names[1],
        a: e.points?.[0] ?? 0,
        b: e.points?.[1] ?? 0,
      });
    case "resultado":
      return `${e.points?.join("–")}`;
    case "ronda":
      if (e.seat == null) return t("game.rondaParda", { n: e.number ?? "" });
      // The viewer gets their own conjugation: "ganaste vos", not "gana Vos".
      return e.seat === view.me
        ? t("game.rondaWonMe", { n: e.number ?? "" })
        : t("game.rondaWon", { n: e.number ?? "", name: who });
    case "envido_resuelto": {
      // No quiero has no winner seat: the chanter's team takes the points.
      const pts = e.points ?? [0, 0];
      const team = pts[1] > pts[0] ? 1 : 0;
      if (e.seat == null)
        return `${t("game.envidoTeam", { team: view.team_names[team] })} (+${pts[team]})`;
      const won = t(e.seat === view.me ? "game.envidoWonMe" : "game.envidoWon");
      const tanto = e.number != null ? ` ${t("game.withTanto", { n: e.number })}` : "";
      return `${who} ${won}${tanto} (+${pts[team]})`;
    }
    case "flor_resuelta": {
      const [a, b] = e.points ?? [0, 0];
      const pts = `(+${Math.max(a, b)})`;
      if (e.seat == null)
        return `${t("game.florTeam", { team: view.team_names[b > a ? 1 : 0] })} ${pts}`;
      const won = t(e.seat === view.me ? "game.florWonMe" : "game.florWon");
      return `${who} ${won} ${t("game.withTanto", { n: e.number ?? "" })} ${pts}`;
    }
    case "interferencia":
      return by(t("game.interference"));
    case "jugar":
      return e.card ? by(cardName(e.card.number, e.card.suit as Suit)) : who;
    case "declarar":
      return by(t("game.tantoSaid", { n: e.number ?? "" }));
    case "reclamar":
      return by(
        `${ACTION_LABELS.reclamar} (${t("upheld" in e && e.upheld ? "game.claimUpheld" : "game.claimRejected")})`,
      );
    default:
      return by(sayingOf(e.kind));
  }
}

/** A move's own words. */
const sayingOf = (kind: string): string =>
  ACTION_LABELS[kind as keyof typeof ACTION_LABELS] ?? FLOR_ANSWERS[kind] ?? kind;

/** What a player says out loud in this beat. */
export function said(b: Beat): string {
  if (b.kind === "declarar") return String(b.number);
  if (b.kind === "usar_poder") {
    const power = b.event.power ?? "";
    return power === "pasar" ? t("party.pass") : `¡${modName(power)}!`;
  }
  if (b.kind === "desafio") return `${modName("desafiar")}`;
  const label = sayingOf(b.kind);
  return LOUD.has(b.kind) ? `¡${label}!` : label;
}
