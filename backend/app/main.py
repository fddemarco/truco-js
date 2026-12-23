from contextlib import asynccontextmanager

from fastapi import APIRouter, FastAPI
from fastapi.middleware.cors import CORSMiddleware

from app.config import get_settings
from app.observability import RequestContextMiddleware, configure_logging, log
from app.openapi import DESCRIPTION, DOCS_URL, OPENAPI_URL, REDOC_URL, TAGS
from app.routers import (
    analytics,
    bots,
    canasta,
    casita,
    chancho,
    chinchon,
    conga,
    domino,
    escoba,
    games,
    generala,
    health,
    logs,
    naval,
    palabras,
    poker,
    rooms,
    training,
)
from app.signing import state_key


@asynccontextmanager
async def lifespan(_: FastAPI):
    # Nothing to start: the database is set up on first use (app/db.py) and the table deals
    # on requests (app/games/registry.py), so serverless runtimes need no lifespan.
    settings = get_settings()
    log.info("app.started", database="url" if settings.database_url else "sqlite")
    yield
    log.info("app.stopped")


def create_app() -> FastAPI:
    settings = get_settings()
    configure_logging(settings)
    state_key()  # a deploy without STATE_KEY fails here, not on its first game
    app = FastAPI(
        title="Ignitro",
        summary="Truco and other table games, with friends or against bots",
        description=DESCRIPTION,
        openapi_tags=TAGS,
        # Under /api: only /api/* reaches the backend (Vercel's rewrite, Vite's dev proxy).
        docs_url=DOCS_URL,
        redoc_url=REDOC_URL,
        openapi_url=OPENAPI_URL,
        lifespan=lifespan,
    )
    app.add_middleware(
        CORSMiddleware,
        allow_origins=settings.cors_origins,
        allow_methods=["*"],
        allow_headers=["*"],
        expose_headers=["X-Request-ID", "Server-Timing", "ETag"],
    )
    # Outermost, so the request id covers CORS handling and errors too.
    app.add_middleware(RequestContextMiddleware)

    api = APIRouter(prefix="/api")
    for module in (
        health,
        analytics,
        bots,
        canasta,
        casita,
        chancho,
        domino,
        chinchon,
        conga,
        escoba,
        games,
        generala,
        poker,
        logs,
        naval,
        palabras,
        rooms,
        training,
    ):
        api.include_router(module.router)
    app.include_router(api)
    return app


app = create_app()
