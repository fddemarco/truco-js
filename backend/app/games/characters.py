"""Seat characters (the avatars, see `docs/art-prompts.md`) and team names."""

import random
from collections.abc import Iterable, Sequence
from enum import StrEnum


class Character(StrEnum):
    SHARK = "shark"
    MANIAC = "maniac"
    ROCK = "rock"
    ROOKIE = "rookie"
    CALCULATOR = "calculator"
    BRAGGART = "braggart"
    MYSTIC = "mystic"
    SHADOW = "shadow"
    HUNTRESS = "huntress"
    VOLT = "volt"
    # Won in truco's story mode: its rivals, and what an avatar wears (`<avatar>_<league>`).
    NOVICE = "novice"
    SPARKLE = "sparkle"
    QUARRY = "quarry"
    MINSTREL = "minstrel"
    SCOUT = "scout"
    PILGRIM = "pilgrim"
    NOTARY = "notary"
    SPARK = "spark"
    PENUMBRA = "penumbra"
    GAMBLER = "gambler"
    COMET = "comet"
    BARRACUDA = "barracuda"
    ROOKIE_NEIGHBORHOOD = "rookie_neighborhood"
    ROOKIE_PROVINCIAL = "rookie_provincial"
    ROOKIE_NATIONAL = "rookie_national"
    ROOKIE_WORLD = "rookie_world"
    NOVICE_NEIGHBORHOOD = "novice_neighborhood"
    NOVICE_PROVINCIAL = "novice_provincial"
    NOVICE_NATIONAL = "novice_national"
    NOVICE_WORLD = "novice_world"
    SHARK_WORLD = "shark_world"
    MANIAC_WORLD = "maniac_world"
    CALCULATOR_WORLD = "calculator_world"
    BRAGGART_WORLD = "braggart_world"
    MYSTIC_WORLD = "mystic_world"
    SHADOW_WORLD = "shadow_world"
    HUNTRESS_WORLD = "huntress_world"
    VOLT_WORLD = "volt_world"
    ROCK_CHAMPION = "rock_champion"
    # Bought in the shop, to dress an avatar (`<avatar>_<skin>`).
    SHARK_SMOKING = "shark_smoking"
    SHARK_VACATION = "shark_vacation"
    SHARK_DIVER = "shark_diver"
    MANIAC_PAJAMAS = "maniac_pajamas"
    MANIAC_ROCKER = "maniac_rocker"
    MANIAC_SUPERHEROINE = "maniac_superheroine"
    ROCK_FISHERMAN = "rock_fisherman"
    ROCK_TANGO = "rock_tango"
    ROCK_SANTA = "rock_santa"
    ROOKIE_KARATE = "rookie_karate"
    ROOKIE_DINOSAUR = "rookie_dinosaur"
    ROOKIE_COOK = "rookie_cook"
    CALCULATOR_LAB = "calculator_lab"
    CALCULATOR_DETECTIVE = "calculator_detective"
    CALCULATOR_CHESS = "calculator_chess"
    BRAGGART_KING = "braggart_king"
    BRAGGART_PIRATE = "braggart_pirate"
    BRAGGART_IDOL = "braggart_idol"
    MYSTIC_ELF = "mystic_elf"
    MYSTIC_CAT = "mystic_cat"
    MYSTIC_FORTUNE_TELLER = "mystic_fortune_teller"
    SHADOW_NINJA = "shadow_ninja"
    SHADOW_VAMPIRE = "shadow_vampire"
    SHADOW_WIZARD = "shadow_wizard"
    HUNTRESS_ASTRONAUT = "huntress_astronaut"
    HUNTRESS_ARCHER = "huntress_archer"
    HUNTRESS_JAZZ = "huntress_jazz"
    VOLT_ELECTRICIAN = "volt_electrician"
    VOLT_PILOT = "volt_pilot"
    VOLT_DJ = "volt_dj"

    @classmethod
    def _missing_(cls, value: object) -> "Character | None":
        """An id that is no longer used, from a stored game or an old copy of the app."""
        return cls(RETIRED[value]) if isinstance(value, str) and value in RETIRED else None


# The ids that are gone, and who took their place. The frontend has the same (`avatar.ts`).
# Why they are still read: docs/adr/2026-12-27-retired-avatar-ids-are-still-read.md.
RETIRED = {"rookie_inicio": "rookie", "novice_inicio": "novice"}


class Marker(StrEnum):
    """Badges worn over a bot's picture to tell bots apart (the frontend draws them:
    `frontend/src/lib/markers.json`, `static/ui/markers/`)."""

    STAR = "star"
    MOON = "moon"
    SUN = "sun"
    HEART = "heart"
    DIAMOND = "diamond"
    SPADE = "spade"
    CLOVER = "clover"
    BOLT = "bolt"
    FLAME = "flame"
    DROP = "drop"
    LEAF = "leaf"
    CROWN = "crown"
    ANCHOR = "anchor"
    SHIELD = "shield"
    KEY = "key"
    EYE = "eye"
    BELL = "bell"
    FLAG = "flag"
    DIANA = "diana"
    TRIANGLE = "triangle"
    HEXAGON = "hexagon"
    CROSS = "cross"
    WAVE = "wave"
    MOUNTAIN = "mountain"
    TREE = "tree"
    FISH = "fish"
    BIRD = "bird"
    HORSESHOE = "horseshoe"
    NOTE = "note"
    FLOR = "flor"


# The ones everybody has, which are also the ones a seat gets at random.
FREE = (
    Character.SHARK,
    Character.MANIAC,
    Character.ROCK,
    Character.ROOKIE,
    Character.CALCULATOR,
    Character.BRAGGART,
    Character.MYSTIC,
    Character.SHADOW,
    Character.HUNTRESS,
    Character.VOLT,
)

# Display names, in English: the frontend puts them in the player's language (avatar/names.ts).
CHARACTER_NAMES = {
    Character.SHARK: "Shark",
    Character.MANIAC: "Maniac",
    Character.ROCK: "Rock",
    Character.ROOKIE: "Rookie",
    Character.CALCULATOR: "Calculator",
    Character.BRAGGART: "Braggart",
    Character.MYSTIC: "Mystic",
    Character.SHADOW: "Shadow",
    Character.HUNTRESS: "Huntress",
    Character.VOLT: "Volt",
    Character.NOVICE: "Novice",
    Character.SPARKLE: "Sparkle",
    Character.QUARRY: "Quarry",
    Character.MINSTREL: "Minstrel",
    Character.SCOUT: "Scout",
    Character.PILGRIM: "Pilgrim",
    Character.NOTARY: "Notary",
    Character.SPARK: "Spark",
    Character.PENUMBRA: "Penumbra",
    Character.GAMBLER: "Gambler",
    Character.COMET: "Comet",
    Character.BARRACUDA: "Barracuda",
    Character.ROOKIE_NEIGHBORHOOD: "Rookie",
    Character.ROOKIE_PROVINCIAL: "Rookie",
    Character.ROOKIE_NATIONAL: "Rookie",
    Character.ROOKIE_WORLD: "Rookie",
    Character.NOVICE_NEIGHBORHOOD: "Novice",
    Character.NOVICE_PROVINCIAL: "Novice",
    Character.NOVICE_NATIONAL: "Novice",
    Character.NOVICE_WORLD: "Novice",
    Character.SHARK_WORLD: "Shark",
    Character.MANIAC_WORLD: "Maniac",
    Character.CALCULATOR_WORLD: "Calculator",
    Character.BRAGGART_WORLD: "Braggart",
    Character.MYSTIC_WORLD: "Mystic",
    Character.SHADOW_WORLD: "Shadow",
    Character.HUNTRESS_WORLD: "Huntress",
    Character.VOLT_WORLD: "Volt",
    Character.ROCK_CHAMPION: "Rock",
}
# Whoever wears a skin is still who they are.
CHARACTER_NAMES |= {
    c: CHARACTER_NAMES[Character(c.split("_")[0])] for c in Character if c not in CHARACTER_NAMES
}

TEAM_NAMES = (
    "The Pumas",
    "The Viscachas",
    "The Lapwings",
    "The Capybaras",
    "The Armadillos",
    "The Caracaras",
    "The Ovenbirds",
    "The Mockingbirds",
    "The Jaguars",
    "The Rheas",
)


def free_for(taken: Iterable[Character]) -> list[Character]:
    """What a seat can get at random: nobody at the table, in whatever clothes they are."""
    wearers = {c.split("_")[0] for c in taken}
    return [c for c in FREE if c not in wearers]


def assign_characters(
    wanted: Sequence[Character | None], rng: random.Random | None = None
) -> list[Character]:
    """One character per seat, never repeated.

    Wanted characters are kept in seat order (a repeat loses it); the other seats draw one at
    random from the ones everybody has, so bots look different from one game to the next.
    """
    rng = rng or random.Random()
    result: list[Character | None] = [None] * len(wanted)
    taken: set[Character] = set()
    for i, c in enumerate(wanted):
        if c is not None and c not in taken:
            result[i] = c
            taken.add(c)
    for i in range(len(wanted)):
        if result[i] is not None:
            continue
        free = rng.choice(free_for(taken))
        result[i] = free
        taken.add(free)
    return [c for c in result if c is not None]


def draw_team_names(rng: random.Random) -> tuple[str, str]:
    a, b = rng.sample(TEAM_NAMES, 2)
    return a, b
