"""Training material: strict pica-pica partidos players won against the client-side bots.

The browser sends a win after the partido ends (`frontend/src/lib/training.ts`): the record
comes from `GET /api/games/{id}/record`, answered by the server or, for an offline game, by the
page itself, so the server can't take its word for it. Every record is replayed by the engine
(`app/truco/replay.py`) and kept only if it is a legal partido the player's seat won, with the
score it claims. One row per game id: sending a game twice returns the row already kept.
"""

import structlog
from fastapi import APIRouter, Depends, HTTPException
from sqlalchemy.exc import IntegrityError
from sqlmodel import Session, select

from app.db import get_session
from app.games.schemas import TrainingRecord
from app.models import TrainingGame, TrainingGameRead
from app.ratelimit import rate_limited
from app.truco.replay import ManoRecord, ReplayError, replay_pica_pica

router = APIRouter(prefix="/training", tags=["training"])
log = structlog.get_logger("app")


@router.post(
    "/wins",
    dependencies=[rate_limited("training")],
    summary="Keep a partido won against a bot",
)
def keep_win(body: TrainingRecord, session: Session = Depends(get_session)) -> TrainingGameRead:
    """A strict pica-pica partido (`GET /api/games/{id}/record`) whose player beat a client-side
    bot. The engine replays it first: 422 if a move isn't legal, the partido doesn't end as
    recorded, or the player's seat didn't win."""
    known = session.exec(select(TrainingGame).where(TrainingGame.game_id == body.game_id)).first()
    if known is not None:
        return TrainingGameRead.model_validate(known)
    if not body.bot:
        raise HTTPException(422, "only wins against a client-side bot are kept")
    try:
        result = replay_pica_pica(
            body.target,
            [ManoRecord(m.dealer, m.cards, m.steps) for m in body.manos],
        )
    except ReplayError as e:
        log.warning("training.rejected", game_id=body.game_id, reason=str(e))
        raise HTTPException(422, f"the partido doesn't replay: {e}") from e
    if result.winner != body.seat or body.winner != body.seat:
        raise HTTPException(422, "the player's seat didn't win")
    if list(result.score) != body.score:
        raise HTTPException(422, f"the partido ends {result.score[0]}-{result.score[1]}")
    row = TrainingGame(
        game_id=body.game_id,
        bot=body.bot,
        player=body.player,
        seat=body.seat,
        target=body.target,
        score=list(result.score),
        manos=[m.model_dump(mode="json") for m in body.manos],
    )
    session.add(row)
    try:
        session.commit()
    except IntegrityError:
        # The same game sent twice at once: the other request kept it.
        session.rollback()
        known = session.exec(select(TrainingGame).where(TrainingGame.game_id == body.game_id)).one()
        return TrainingGameRead.model_validate(known)
    session.refresh(row)
    log.info("training.kept", game_id=body.game_id, bot=body.bot, manos=len(body.manos))
    return TrainingGameRead.model_validate(row)
