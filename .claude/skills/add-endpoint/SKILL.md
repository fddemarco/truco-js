---
name: add-endpoint
description: Add or change a FastAPI endpoint (route, models, tests) and regenerate the frontend's typed API client. Use for any backend API change.
---

# Add an API endpoint

1. **Models** (`backend/app/models.py`):
   - SQLite-backed resources: `<Name>Base(SQLModel)`, `<Name>(Base, table=True)` with an `id` primary key, `<Name>Create`, `<Name>Update` (all optional fields), and `<Name>Read` with `model_config = READ_CONFIG` and `id: int`.
   - Non-persisted responses: a plain pydantic `BaseModel` next to the router (see `routers/health.py`).
   - Game rules belong in `app/truco/`, not in routers. Routers only translate between HTTP and the engine.
2. **Router**: `backend/app/routers/<name>.py`:
   ```python
   router = APIRouter(prefix="/<name>", tags=["<name>"])

   @router.get("", summary="List <name>")
   def list_<name>(session: Session = Depends(get_session)) -> list[<Name>Read]: ...
   ```
   - Annotate every return type, because the OpenAPI schema and TS types come from it.
   - Use sync `def`. Use `HTTPException(404, "...")` for missing rows.
   - Give it a `summary=` (`tests/test_openapi.py` checks every route has one) and a docstring with what a caller must know: both show in Swagger UI at `/api/docs`. For a request body worth trying by hand, add `openapi_examples` (see `app/games/examples.py`).
3. **Mount**: add a new module to the routers in `create_app` (`backend/app/main.py`) and describe its tag in `TAGS` (`backend/app/openapi.py`). A game's router needs neither: its entry registers it (`docs/adding-a-game.md`).
4. **Test**: `backend/tests/test_<name>.py` using the `client` fixture. Cover the happy path, the 404 and validation cases.
5. **Regenerate types**: `make gen-api`. This writes `frontend/src/lib/api/schema.d.ts`, which isn't in git. If you want a short alias, add it in `frontend/src/lib/api/client.ts`, e.g. `export type Foo = Schemas["FooRead"]`.
6. **Docs**: add or update the route in `docs/api.md`, or `docs/api/<game>.md` for one game's, (the endpoint reference, plus an example if callers will test it by hand).
7. Run `make lint test`. Typecheck errors in the frontend usually mean callers need updating to the new schema.

A new table or column needs a migration: `make migration m="..."`, then review it (see `backend/CLAUDE.md`, Conventions).
