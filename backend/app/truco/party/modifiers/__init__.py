"""The catalogue: importing a module registers its modifiers. Add a new module here."""

from app.truco.party.modifiers import equipo, jugador, mesa

__all__ = ["equipo", "jugador", "mesa"]
