"""The layers depend one way, so a game, the platform or the storage can move to its own
package (or repository) without the others: the deck and each game's rules know nothing of
the web or the database; the platform (seats, steps, views, storage, the API's shared
models) knows no game. Checked on the imports in the source."""

import ast
from pathlib import Path

import pytest

from app.games.catalogue import GAMES

APP = Path(__file__).resolve().parents[1] / "app"
WEB_OR_DB = ("fastapi", "sqlmodel", "sqlalchemy", "starlette", "app.db", "app.models")


def imports(path: Path) -> set[str]:
    found: set[str] = set()
    for node in ast.walk(ast.parse(path.read_text())):
        if isinstance(node, ast.Import):
            found.update(a.name for a in node.names)
        elif isinstance(node, ast.ImportFrom) and node.module and not node.level:
            found.add(node.module)
    return found


def modules(*parts: str) -> list[Path]:
    target = APP.joinpath(*parts)
    return sorted(target.rglob("*.py")) if target.is_dir() else [target.with_suffix(".py")]


def under(name: str, *packages: str) -> bool:
    return any(name == p or name.startswith(p + ".") for p in packages)


# (module or package under app/, what of app/ it may import, whether web or DB code is allowed)
SHARED = [
    # the Spanish and the English deck, shared by the card games
    (("cards",), ("app.cards",), False),
    # Modo Fiesta's game-agnostic core: kinds, the draft, the sorteo
    (("party",), ("app.party",), False),
    # the platform: seats, tokens, steps, the deal timer and the shared views, for any game
    (("games", "characters"), (), False),
    (("games", "table_schemas"), ("app.games.characters", "app.party"), False),
    (
        ("games", "party_view"),
        ("app.games.table_schemas", "app.party"),
        False,
    ),
    (
        ("games", "platform"),
        ("app.games.characters", "app.games.table_schemas"),
        False,
    ),
    # what registers a game: the platform, and a room's bot by name only
    (("games", "entry"), ("app.games.platform", "app.games.room_schemas"), False),
    # storage: any TableGame, pickled and signed in the database
    (
        ("games", "registry"),
        ("app.games.platform", "app.db", "app.models", "app.signing"),
        True,
    ),
]

# A game may sit on another's rules and table: conga is written as what it changes of chinchón
# (docs/adr/0018).
ON_TOP_OF = {"conga": ("chinchon",)}


def layers_of(game: str) -> list[tuple[tuple[str, ...], tuple[str, ...], bool]]:
    """A game's rules import the shared decks, Modo Fiesta's core and themselves; its table, its
    rules and the platform. Nothing of truco's or of another game's."""
    games = (game, *ON_TOP_OF.get(game, ()))
    rules = ("app.cards", "app.party", *(f"app.{g}" for g in games))
    table = tuple(f"app.games.{g}" for g in ("entry", "party_view", "characters", *PLATFORM))
    return [
        ((game,), rules, False),
        (("games", game), (*rules, *table, *(f"app.games.{g}" for g in games)), False),
    ]


PLATFORM = ("table_schemas", "platform")
LAYERS = [
    *SHARED,
    # truco was here before there were others: its table is app/games/ itself
    (("truco",), ("app.cards", "app.party", "app.truco"), False),
    *(layer for game in GAMES if game != "truco" for layer in layers_of(game)),
]


@pytest.mark.parametrize(("parts", "allowed", "web"), LAYERS, ids=["/".join(p[0]) for p in LAYERS])
def test_each_layer_imports_only_what_it_sits_on(
    parts: tuple[str, ...], allowed: tuple[str, ...], web: bool
) -> None:
    for path in modules(*parts):
        for name in imports(path):
            where = f"{path.relative_to(APP.parent)} imports {name}"
            if under(name, "app"):
                assert under(name, *allowed), where
            if not web:
                assert not under(name, *WEB_OR_DB), where


def test_the_check_reads_imports() -> None:
    assert "app.cards" in imports(APP / "truco" / "cards.py")
    assert modules("games", "platform") == [APP / "games" / "platform.py"]
