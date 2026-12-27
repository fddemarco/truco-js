/**
 * The avatars that are only in truco's story mode, with their names: the rivals, what the two
 * pupils wear after each league, and what the cast wears in the Mundial. Nobody can choose them
 * yet, and no seat gets one at random. The backend has the same ids.
 *
 * TODO: win them in the story. Then they need their señas too (`avatarSrc`).
 */
export const STORY_CAST = {
  chispita: "Chispita",
  cantera: "Cantera",
  payador: "Payador",
  baqueano: "Baqueano",
  promesera: "Promesera",
  escribana: "Escribana",
  chispa: "Chispa",
  penumbra: "Penumbra",
  timbera: "Timbera",
  cometa: "Cometa",
  barracuda: "Barracuda",
  novato_inicio: "Novato",
  novato_barrial: "Novato",
  novato_provincial: "Novato",
  novato_nacional: "Novato",
  novato_mundial: "Novato",
  novata_inicio: "Novata",
  novata_barrial: "Novata",
  novata_provincial: "Novata",
  novata_nacional: "Novata",
  novata_mundial: "Novata",
  tiburon_mundial: "Tiburón",
  maniaca_mundial: "Maníaca",
  calculadora_mundial: "Calculadora",
  fanfarron_mundial: "Fanfarrón",
  cabulera_mundial: "Cabulera",
  sombra_mundial: "Sombra",
  cazadora_mundial: "Cazadora",
  voltio_mundial: "Voltio",
} as const;

export type StoryCharacter = keyof typeof STORY_CAST;
export const STORY_CHARACTERS = Object.keys(STORY_CAST) as StoryCharacter[];
