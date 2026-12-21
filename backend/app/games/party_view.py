"""Escoba's and chinchón's Modo Fiesta as the table sees it (`TablePartyView`), from either
game's run: the same shape on the shared core (`app.party.core`). Imports no game."""

from typing import Any, Protocol

from app.games.table_schemas import PartyRevealView, TablePartyView
from app.party.core import PartySetup, Schedule


class Active(Protocol):
    id: str

    @property
    def side(self) -> int | None: ...


class Run(Protocol):
    setup: PartySetup
    schedule: Schedule
    stage_left: int | None

    @property
    def stage(self) -> Active | None: ...

    @property
    def permanents(self) -> list[Active]: ...


def active_view(m: Any) -> PartyRevealView:
    return PartyRevealView(id=m.id, side=m.side, at=0)


def party_view(run: Any, progress: int) -> TablePartyView:
    """`run` is a game's run (`EscobaParty`, `ChinchonParty`): it has the shape of `Run`."""
    s = run.schedule
    return TablePartyView(
        intensity=run.setup.intensity,
        slots=len(s.deck),
        revealed=[PartyRevealView(id=r.id, side=r.side, at=r.at) for r in s.revealed],
        progress=progress,
        next_at=s.next_at,
        stage=active_view(run.stage) if run.stage else None,
        stage_hands=run.stage_left,
        permanents=[active_view(m) for m in run.permanents],
    )
