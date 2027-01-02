/** Truco's teams on screen: their names, and their icons (drawn in scripts/team-animals.mjs). */
import { inLocale } from "$lib/i18n.svelte";
import { TEAM_LABELS } from "$lib/truco/teams";

export const teamNames = (): string[] => TEAM_LABELS.map(inLocale);

/** The team's icon; null for a name that isn't an animal's (the story's teams are people). */
export function teamIcon(name: string): string | null {
  const team = TEAM_LABELS.find((t) => t.es === name || t.en === name);
  return team ? `/ui/teams/${team.animal}.svg` : null;
}
