/**
 * What the shop sells to dress an avatar, as `<avatar>_<skin>`, with its name. It is bought and
 * put on in the profile ($lib/profile), and everyone at a table sees it. The backend has the same
 * ids (`characters.py`), and a seat never gets one at random.
 * An id never changes and is never used again: it is in players' purses.
 */
export const SKINS = {
  tiburon_smoking: { es: "Smoking", en: "Tuxedo" },
  tiburon_vacaciones: { es: "Playero", en: "Beach" },
  tiburon_buzo: { es: "Buzo", en: "Diver" },
  maniaca_pijama: { es: "Pijama", en: "Pyjamas" },
  maniaca_rockera: { es: "Rockera", en: "Rocker" },
  maniaca_heroina: { es: "Súper", en: "Super" },
  roca_pescador: { es: "Pescador", en: "Fisherman" },
  roca_tanguero: { es: "Tanguero", en: "Tango" },
  roca_noel: { es: "Papá Noel", en: "Santa" },
  novato_karateca: { es: "Karateca", en: "Karate" },
  novato_dinosaurio: { es: "Dinosaurio", en: "Dinosaur" },
  novato_cocinero: { es: "Cocinero", en: "Chef" },
  calculadora_laboratorio: { es: "Química", en: "Chemist" },
  calculadora_detective: { es: "Detective", en: "Detective" },
  calculadora_ajedrez: { es: "Ajedrez", en: "Chess" },
  fanfarron_rey: { es: "Rey", en: "King" },
  fanfarron_pirata: { es: "Pirata", en: "Pirate" },
  fanfarron_idolo: { es: "Ídolo", en: "Idol" },
  cabulera_duende: { es: "Duende", en: "Leprechaun" },
  cabulera_gato: { es: "Gato negro", en: "Black cat" },
  cabulera_adivina: { es: "Adivina", en: "Seer" },
  sombra_ninja: { es: "Ninja", en: "Ninja" },
  sombra_vampiro: { es: "Vampiro", en: "Vampire" },
  sombra_mago: { es: "Mago", en: "Magician" },
  cazadora_astronauta: { es: "Astronauta", en: "Astronaut" },
  cazadora_arquera: { es: "Arquera", en: "Archer" },
  cazadora_jazz: { es: "Jazz", en: "Jazz" },
  voltio_electricista: { es: "Eléctrico", en: "Electric" },
  voltio_piloto: { es: "Piloto", en: "Racer" },
  voltio_dj: { es: "DJ", en: "DJ" },
} as const;

export type SkinCharacter = keyof typeof SKINS;
export const SKIN_CHARACTERS = Object.keys(SKINS) as SkinCharacter[];
/** In fósforos, each. */
export const SKIN_PRICE = 500;
