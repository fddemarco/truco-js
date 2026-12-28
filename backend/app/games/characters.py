"""Seat characters (the avatars, see `docs/art-prompts.md`) and team names."""

import random
from collections.abc import Iterable, Sequence
from enum import StrEnum


class Character(StrEnum):
    TIBURON = "tiburon"
    MANIACA = "maniaca"
    ROCA = "roca"
    NOVATO = "novato"
    CALCULADORA = "calculadora"
    FANFARRON = "fanfarron"
    CABULERA = "cabulera"
    SOMBRA = "sombra"
    CAZADORA = "cazadora"
    VOLTIO = "voltio"
    # Won in truco's story mode: its rivals, and what an avatar wears (`<avatar>_<league>`).
    NOVATA = "novata"
    CHISPITA = "chispita"
    CANTERA = "cantera"
    PAYADOR = "payador"
    BAQUEANO = "baqueano"
    PROMESERA = "promesera"
    ESCRIBANA = "escribana"
    CHISPA = "chispa"
    PENUMBRA = "penumbra"
    TIMBERA = "timbera"
    COMETA = "cometa"
    BARRACUDA = "barracuda"
    NOVATO_BARRIAL = "novato_barrial"
    NOVATO_PROVINCIAL = "novato_provincial"
    NOVATO_NACIONAL = "novato_nacional"
    NOVATO_MUNDIAL = "novato_mundial"
    NOVATA_BARRIAL = "novata_barrial"
    NOVATA_PROVINCIAL = "novata_provincial"
    NOVATA_NACIONAL = "novata_nacional"
    NOVATA_MUNDIAL = "novata_mundial"
    TIBURON_MUNDIAL = "tiburon_mundial"
    MANIACA_MUNDIAL = "maniaca_mundial"
    CALCULADORA_MUNDIAL = "calculadora_mundial"
    FANFARRON_MUNDIAL = "fanfarron_mundial"
    CABULERA_MUNDIAL = "cabulera_mundial"
    SOMBRA_MUNDIAL = "sombra_mundial"
    CAZADORA_MUNDIAL = "cazadora_mundial"
    VOLTIO_MUNDIAL = "voltio_mundial"
    ROCA_CAMPEON = "roca_campeon"
    # Bought in the shop, to dress an avatar (`<avatar>_<skin>`).
    TIBURON_SMOKING = "tiburon_smoking"
    TIBURON_VACACIONES = "tiburon_vacaciones"
    TIBURON_BUZO = "tiburon_buzo"
    MANIACA_PIJAMA = "maniaca_pijama"
    MANIACA_ROCKERA = "maniaca_rockera"
    MANIACA_HEROINA = "maniaca_heroina"
    ROCA_PESCADOR = "roca_pescador"
    ROCA_TANGUERO = "roca_tanguero"
    ROCA_NOEL = "roca_noel"
    NOVATO_KARATECA = "novato_karateca"
    NOVATO_DINOSAURIO = "novato_dinosaurio"
    NOVATO_COCINERO = "novato_cocinero"
    CALCULADORA_LABORATORIO = "calculadora_laboratorio"
    CALCULADORA_DETECTIVE = "calculadora_detective"
    CALCULADORA_AJEDREZ = "calculadora_ajedrez"
    FANFARRON_REY = "fanfarron_rey"
    FANFARRON_PIRATA = "fanfarron_pirata"
    FANFARRON_IDOLO = "fanfarron_idolo"
    CABULERA_DUENDE = "cabulera_duende"
    CABULERA_GATO = "cabulera_gato"
    CABULERA_ADIVINA = "cabulera_adivina"
    SOMBRA_NINJA = "sombra_ninja"
    SOMBRA_VAMPIRO = "sombra_vampiro"
    SOMBRA_MAGO = "sombra_mago"
    CAZADORA_ASTRONAUTA = "cazadora_astronauta"
    CAZADORA_ARQUERA = "cazadora_arquera"
    CAZADORA_JAZZ = "cazadora_jazz"
    VOLTIO_ELECTRICISTA = "voltio_electricista"
    VOLTIO_PILOTO = "voltio_piloto"
    VOLTIO_DJ = "voltio_dj"

    @classmethod
    def _missing_(cls, value: object) -> "Character | None":
        """An id that is no longer used, from a stored game or an old copy of the app."""
        return cls(RETIRED[value]) if isinstance(value, str) and value in RETIRED else None


# The ids that are gone, and who took their place. The frontend has the same (`avatar.ts`).
# Why they are still read: docs/adr/2026-12-27-retired-avatar-ids-are-still-read.md.
RETIRED = {"novato_inicio": "novato", "novata_inicio": "novata"}


class Marker(StrEnum):
    """Badges worn over a bot's picture to tell bots apart (the frontend draws them:
    `frontend/src/lib/markers.json`, `static/ui/markers/`)."""

    ESTRELLA = "estrella"
    LUNA = "luna"
    SOL = "sol"
    CORAZON = "corazon"
    DIAMANTE = "diamante"
    PICA = "pica"
    TREBOL = "trebol"
    RAYO = "rayo"
    LLAMA = "llama"
    GOTA = "gota"
    HOJA = "hoja"
    CORONA = "corona"
    ANCLA = "ancla"
    ESCUDO = "escudo"
    LLAVE = "llave"
    OJO = "ojo"
    CAMPANA = "campana"
    BANDERA = "bandera"
    DIANA = "diana"
    TRIANGULO = "triangulo"
    HEXAGONO = "hexagono"
    CRUZ = "cruz"
    OLA = "ola"
    MONTANA = "montana"
    ARBOL = "arbol"
    PEZ = "pez"
    PAJARO = "pajaro"
    HERRADURA = "herradura"
    NOTA = "nota"
    FLOR = "flor"


# The ones everybody has, which are also the ones a seat gets at random.
FREE = (
    Character.TIBURON,
    Character.MANIACA,
    Character.ROCA,
    Character.NOVATO,
    Character.CALCULADORA,
    Character.FANFARRON,
    Character.CABULERA,
    Character.SOMBRA,
    Character.CAZADORA,
    Character.VOLTIO,
)

# Display names: proper names, the same in every language.
CHARACTER_NAMES = {
    Character.TIBURON: "Tiburón",
    Character.MANIACA: "Maníaca",
    Character.ROCA: "Roca",
    Character.NOVATO: "Novato",
    Character.CALCULADORA: "Calculadora",
    Character.FANFARRON: "Fanfarrón",
    Character.CABULERA: "Cabulera",
    Character.SOMBRA: "Sombra",
    Character.CAZADORA: "Cazadora",
    Character.VOLTIO: "Voltio",
    Character.NOVATA: "Novata",
    Character.CHISPITA: "Chispita",
    Character.CANTERA: "Cantera",
    Character.PAYADOR: "Payador",
    Character.BAQUEANO: "Baqueano",
    Character.PROMESERA: "Promesera",
    Character.ESCRIBANA: "Escribana",
    Character.CHISPA: "Chispa",
    Character.PENUMBRA: "Penumbra",
    Character.TIMBERA: "Timbera",
    Character.COMETA: "Cometa",
    Character.BARRACUDA: "Barracuda",
    Character.NOVATO_BARRIAL: "Novato",
    Character.NOVATO_PROVINCIAL: "Novato",
    Character.NOVATO_NACIONAL: "Novato",
    Character.NOVATO_MUNDIAL: "Novato",
    Character.NOVATA_BARRIAL: "Novata",
    Character.NOVATA_PROVINCIAL: "Novata",
    Character.NOVATA_NACIONAL: "Novata",
    Character.NOVATA_MUNDIAL: "Novata",
    Character.TIBURON_MUNDIAL: "Tiburón",
    Character.MANIACA_MUNDIAL: "Maníaca",
    Character.CALCULADORA_MUNDIAL: "Calculadora",
    Character.FANFARRON_MUNDIAL: "Fanfarrón",
    Character.CABULERA_MUNDIAL: "Cabulera",
    Character.SOMBRA_MUNDIAL: "Sombra",
    Character.CAZADORA_MUNDIAL: "Cazadora",
    Character.VOLTIO_MUNDIAL: "Voltio",
    Character.ROCA_CAMPEON: "Roca",
}
# Whoever wears a skin is still who they are.
CHARACTER_NAMES |= {
    c: CHARACTER_NAMES[Character(c.split("_")[0])] for c in Character if c not in CHARACTER_NAMES
}

TEAM_NAMES = (
    "Los Pumas",
    "Las Vizcachas",
    "Los Teros",
    "Los Carpinchos",
    "Las Mulitas",
    "Los Chimangos",
    "Los Horneros",
    "Las Calandrias",
    "Los Yaguaretés",
    "Los Ñandúes",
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
