/**
 * Truco's teams: the names they are drawn from (the backend has the English ones: TEAM_NAMES in
 * app/games/characters.py) and the animal each has for an icon, drawn in
 * scripts/team-animals.mjs.
 */
import { inLocale } from "$lib/i18n.svelte";

export const TEAM_LABELS = [
  { animal: "puma", es: "Los Pumas", en: "The Pumas" },
  { animal: "viscacha", es: "Las Vizcachas", en: "The Viscachas" },
  { animal: "lapwing", es: "Los Teros", en: "The Lapwings" },
  { animal: "capybara", es: "Los Carpinchos", en: "The Capybaras" },
  { animal: "armadillo", es: "Las Mulitas", en: "The Armadillos" },
  { animal: "caracara", es: "Los Chimangos", en: "The Caracaras" },
  { animal: "ovenbird", es: "Los Horneros", en: "The Ovenbirds" },
  { animal: "mockingbird", es: "Las Calandrias", en: "The Mockingbirds" },
  { animal: "jaguar", es: "Los Yaguaretés", en: "The Jaguars" },
  { animal: "rhea", es: "Los Ñandúes", en: "The Rheas" },
] as const;

export const teamNames = (): string[] => TEAM_LABELS.map(inLocale);

/** The team's icon; null for a name that isn't an animal's (the story's teams are people). */
export function teamIcon(name: string): string | null {
  const team = TEAM_LABELS.find((t) => t.es === name || t.en === name);
  return team ? `/ui/teams/${team.animal}.svg` : null;
}
