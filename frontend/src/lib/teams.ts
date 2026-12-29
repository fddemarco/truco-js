/**
 * Truco's teams: the names they are drawn from (the backend has the same: TEAM_NAMES in
 * app/games/characters.py) and the animal each has for an icon, drawn in
 * scripts/team-animals.mjs.
 */
const ANIMALS: Record<string, string> = {
  "Los Pumas": "puma",
  "Las Vizcachas": "vizcacha",
  "Los Teros": "tero",
  "Los Carpinchos": "carpincho",
  "Las Mulitas": "mulita",
  "Los Chimangos": "chimango",
  "Los Horneros": "hornero",
  "Las Calandrias": "calandria",
  "Los Yaguaretés": "yaguarete",
  "Los Ñandúes": "nandu",
};

export const TEAM_NAMES = Object.keys(ANIMALS);

/** The team's icon; null for a name that isn't an animal's (the story's teams are people). */
export function teamIcon(name: string): string | null {
  return Object.hasOwn(ANIMALS, name) ? `/ui/teams/${ANIMALS[name]}.svg` : null;
}
