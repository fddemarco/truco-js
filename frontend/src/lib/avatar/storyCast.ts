/**
 * The avatars won in truco's story mode ($lib/story/prizes), with their names: the rivals, the
 * other pupil, the clothes of each league, as `<avatar>_<league>`, and Rock as he was. The backend has the same
 * ids, and a seat never gets one of them at random.
 */
export const STORY_CAST = {
  novice: { es: "Novata", en: "Novice" },
  sparkle: { es: "Chispita", en: "Sparkle" },
  quarry: { es: "Cantera", en: "Quarry" },
  minstrel: { es: "Payador", en: "Minstrel" },
  scout: { es: "Baqueano", en: "Scout" },
  pilgrim: { es: "Promesera", en: "Pilgrim" },
  notary: { es: "Escribana", en: "Notary" },
  spark: { es: "Chispa", en: "Spark" },
  penumbra: { es: "Penumbra", en: "Penumbra" },
  gambler: { es: "Timbera", en: "Gambler" },
  comet: { es: "Cometa", en: "Comet" },
  barracuda: { es: "Barracuda", en: "Barracuda" },
  rookie_neighborhood: { es: "Novato", en: "Rookie" },
  rookie_provincial: { es: "Novato", en: "Rookie" },
  rookie_national: { es: "Novato", en: "Rookie" },
  rookie_world: { es: "Novato", en: "Rookie" },
  novice_neighborhood: { es: "Novata", en: "Novice" },
  novice_provincial: { es: "Novata", en: "Novice" },
  novice_national: { es: "Novata", en: "Novice" },
  novice_world: { es: "Novata", en: "Novice" },
  shark_world: { es: "Tiburón", en: "Shark" },
  maniac_world: { es: "Maníaca", en: "Maniac" },
  calculator_world: { es: "Calculadora", en: "Calculator" },
  braggart_world: { es: "Fanfarrón", en: "Braggart" },
  mystic_world: { es: "Cabulera", en: "Mystic" },
  shadow_world: { es: "Sombra", en: "Shadow" },
  huntress_world: { es: "Cazadora", en: "Huntress" },
  volt_world: { es: "Voltio", en: "Volt" },
  rock_champion: { es: "Roca", en: "Rock" },
} as const satisfies Record<string, { es: string; en: string }>;

export type StoryCharacter = keyof typeof STORY_CAST;
export const STORY_CHARACTERS = Object.keys(STORY_CAST) as StoryCharacter[];
