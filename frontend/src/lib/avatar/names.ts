/** The characters' and the signals' names in the player's language. */
import type { TableView } from "$lib/table/types";
import { i18n, localized } from "$lib/i18n.svelte";
import { TEAM_LABELS } from "$lib/truco/teams";
import { CHARACTER_LABELS, SIGNAL_LABELS, type Character } from "./avatar";

export const CHARACTER_NAMES = localized(CHARACTER_LABELS);
export const SIGNAL_NAMES = localized(SIGNAL_LABELS);

/** Someone in the story: the player, by their own name, or a rival. */
export const nameOf = (who: { name?: string; character: Character }): string =>
  who.name ?? CHARACTER_NAMES[who.character];

interface Named {
  seats: { kind: string; name: string; character: string }[];
  team_names?: string[];
}
const teamName = (name: string): string =>
  TEAM_LABELS.find((team) => team.en === name)?.[i18n.locale] ?? name;

/**
 * The backend has one language, so a bot it named goes by its character's English name, and a team
 * it drew by the team's. This puts both in the player's, on a view that has just arrived.
 */
export function nameBots<V extends TableView>(view: V): V {
  const { base, steps } = view as { base?: Named | null; steps?: { view: Named }[] };
  for (const v of [view as unknown as Named, base, ...(steps ?? []).map((s) => s.view)]) {
    if (!v) continue;
    for (const seat of v.seats) {
      const label = CHARACTER_LABELS[seat.character as Character];
      if (label && seat.kind !== "human" && seat.name === label.en) seat.name = label[i18n.locale];
    }
    if (v.team_names) v.team_names = v.team_names.map(teamName);
  }
  return view;
}
