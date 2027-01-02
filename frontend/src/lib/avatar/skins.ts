/**
 * What the shop sells to dress an avatar, as `<avatar>_<skin>`, with its name. It is bought and
 * put on in the profile ($lib/profile), and everyone at a table sees it. The backend has the same
 * ids (`characters.py`), and a seat never gets one at random.
 * An id never changes and is never used again: it is in players' purses.
 */
export const SKINS = {
  shark_smoking: { es: "Smoking", en: "Tuxedo" },
  shark_vacation: { es: "Playero", en: "Beach" },
  shark_diver: { es: "Buzo", en: "Diver" },
  maniac_pajamas: { es: "Pijama", en: "Pyjamas" },
  maniac_rocker: { es: "Rockera", en: "Rocker" },
  maniac_superheroine: { es: "Súper", en: "Super" },
  rock_fisherman: { es: "Pescador", en: "Fisherman" },
  rock_tango: { es: "Tanguero", en: "Tango" },
  rock_santa: { es: "Papá Noel", en: "Santa" },
  rookie_karate: { es: "Karateca", en: "Karate" },
  rookie_dinosaur: { es: "Dinosaurio", en: "Dinosaur" },
  rookie_cook: { es: "Cocinero", en: "Chef" },
  calculator_lab: { es: "Química", en: "Chemist" },
  calculator_detective: { es: "Detective", en: "Detective" },
  calculator_chess: { es: "Ajedrez", en: "Chess" },
  braggart_king: { es: "Rey", en: "King" },
  braggart_pirate: { es: "Pirata", en: "Pirate" },
  braggart_idol: { es: "Ídolo", en: "Idol" },
  mystic_elf: { es: "Duende", en: "Leprechaun" },
  mystic_cat: { es: "Gato negro", en: "Black cat" },
  mystic_fortune_teller: { es: "Adivina", en: "Seer" },
  shadow_ninja: { es: "Ninja", en: "Ninja" },
  shadow_vampire: { es: "Vampiro", en: "Vampire" },
  shadow_wizard: { es: "Mago", en: "Magician" },
  huntress_astronaut: { es: "Astronauta", en: "Astronaut" },
  huntress_archer: { es: "Arquera", en: "Archer" },
  huntress_jazz: { es: "Jazz", en: "Jazz" },
  volt_electrician: { es: "Eléctrico", en: "Electric" },
  volt_pilot: { es: "Piloto", en: "Racer" },
  volt_dj: { es: "DJ", en: "DJ" },
} as const;

export type SkinCharacter = keyof typeof SKINS;
export const SKIN_CHARACTERS = Object.keys(SKINS) as SkinCharacter[];
/** In matchsticks, each. */
export const SKIN_PRICE = 500;
