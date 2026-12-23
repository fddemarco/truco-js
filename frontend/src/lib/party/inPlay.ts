/**
 * Truco's modifier in play, in words: who has it, what can be done with it now, and why that
 * team got it (docs/party-mode.md §1.3, §1.4). The panel at the table (PartyHud) draws them.
 */
import type { GameView } from "$lib/api/client";
import { t } from "$lib/i18n.svelte";

export type Party = NonNullable<GameView["party"]>;
type NameOf = (seat: number | null | undefined) => string;

/** A power to use (or that the engine applies): someone holds it until it is spent. */
export const isCharge = (party: Party) => party.in_play?.kind === "carga";

/** The teams that still hold the power in play. */
export const holders = (party: Party): number[] =>
  [0, 1].filter((team) => party.charges[team].includes(party.in_play?.id ?? ""));

/** Who has it: a team, both (one each) or the whole table. */
export function ownerText(party: Party, teams: string[]): string {
  const now = party.in_play;
  if (!now) return "";
  if (now.team !== null) return teams[now.team];
  return t(isCharge(party) ? "party.owner.both" : "party.owner.table");
}

export function manosText(party: Party): string {
  const left = party.in_play?.manos_left ?? 0;
  return left <= 1 ? t("party.lastMano") : t("party.manosLeft", { n: left });
}

/** How long the one just revealed lasts; nothing for one that happened at once. */
export function lastsText(party: Party): string | undefined {
  const now = party.in_play;
  if (!now || now.kind === "instantaneo") return undefined;
  if (isCharge(party)) return t("party.lastsUse", { n: now.manos });
  return now.manos === 1 ? t("party.lastsOne") : t("party.lasts", { n: now.manos });
}

/** What a team did with its power, or still can. */
function teamStatus(view: GameView, party: Party, team: number, nameOf: NameOf): string {
  const now = party.in_play!;
  if (holders(party).includes(team)) {
    if (now.passive) return t("party.status.passive");
    if (view.me === null || view.seats[view.me].team !== team) return t("party.status.held");
    const playing = view.actions.some((a) => a.kind === "jugar");
    return t(playing ? "party.status.notNow" : "party.status.wait");
  }
  const use = party.uses.findLast((u) => u.power === now.id && u.team === team);
  if (use?.seat == null) return t("party.status.used");
  const who = nameOf(use.seat);
  return use.target !== null && use.target !== use.seat
    ? t("party.status.usedAt", { who, target: nameOf(use.target) })
    : t("party.status.usedBy", { who });
}

/**
 * What is going on with the power in play, a line for each team that got it; nothing for a rule
 * (its text says it all), nor for the viewer's when it can be used now (`usable`: its button
 * says so).
 */
export function statusLines(
  view: GameView,
  nameOf: NameOf,
  usable: boolean,
): { team: number; text: string }[] {
  const party = view.party;
  if (!party?.in_play || !isCharge(party)) return [];
  const mine = view.me === null ? null : view.seats[view.me].team;
  return (party.in_play.team === null ? [0, 1] : [party.in_play.team])
    .filter((team) => !(usable && team === mine))
    .map((team) => ({ team, text: teamStatus(view, party, team, nameOf) }));
}

/** Why it is in play and why that team has it. */
export function whyText(view: GameView): string {
  const party = view.party;
  const now = party?.in_play;
  const reveal = party?.revealed.at(-1);
  if (!party || !now || !reveal) return "";
  const came = t("party.why.reveal", { n: reveal.at });
  if (now.team === null) {
    return `${came} ${t(isCharge(party) ? "party.why.both" : "party.why.table")}`;
  }
  const { score, odds } = reveal;
  if (!score || odds == null) return came;
  const team = view.team_names[now.team];
  const chance = Math.round(odds * 100);
  const level = score[0] === score[1];
  const why = level
    ? t("party.why.level", { team })
    : t(chance === 50 ? "party.why.even" : "party.why.trailing", {
        team,
        n: chance,
        trailing: view.team_names[score[0] < score[1] ? 0 : 1],
        score: `${score[0]}-${score[1]}`,
      });
  return `${came} ${why}`;
}
