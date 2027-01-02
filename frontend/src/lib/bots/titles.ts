/**
 * The champion's titles, from the weakest to the strongest: each level of the champion is the
 * champion of somewhere bigger, and only one is the world's. Not all are in use: the rest are
 * kept, in their place, for when there are more levels.
 */
export const TITLES = {
  vecinal: { es: "Campeón vecinal", en: "Block champion" },
  neighborhood: { es: "Campeón barrial", en: "Local champion" },
  municipal: { es: "Campeón municipal", en: "City champion" },
  provincial: { es: "Campeón provincial", en: "Provincial champion" },
  national: { es: "Campeón nacional", en: "National champion" },
  panamericano: { es: "Campeón panamericano", en: "Pan-American champion" },
  intercontinental: { es: "Campeón intercontinental", en: "Intercontinental champion" },
  olimpico: { es: "Campeón olímpico", en: "Olympic champion" },
  world: { es: "Campeón mundial", en: "World champion" },
};

export type Title = keyof typeof TITLES;
