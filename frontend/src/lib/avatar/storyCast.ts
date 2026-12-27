/**
 * The avatars won in truco's story mode ($lib/story/prizes), with their names: the rivals, the
 * other pupil, the clothes of each league, as `<avatar>_<league>`, and Roca as he was. The backend has the same
 * ids, and a seat never gets one of them at random.
 */
export const STORY_CAST = {
  novata: "Novata",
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
  roca_campeon: "Roca",
} as const;

export type StoryCharacter = keyof typeof STORY_CAST;
export const STORY_CHARACTERS = Object.keys(STORY_CAST) as StoryCharacter[];
