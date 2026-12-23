"""The layers depend one way, so a game, the platform or the storage can move to its own
package (or repository) without the others: the deck and each game's rules know nothing of
the web or the database; the platform (seats, steps, views, storage, the API's shared
models) knows no game. Checked on the imports in the source."""

import ast
from pathlib import Path

import pytest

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
LAYERS = [
    # the Spanish and the English deck, shared by the card games
    (("cards",), ("app.cards",), False),
    # Modo Fiesta's game-agnostic core: kinds, the draft, the sorteo
    (("party",), ("app.party",), False),
    # a game's rules: the deck, the party core and itself
    (("truco",), ("app.cards", "app.party", "app.truco"), False),
    (("escoba",), ("app.cards", "app.party", "app.escoba"), False),
    (("chinchon",), ("app.cards", "app.party", "app.chinchon"), False),
    # conga is written as what it changes of chinchón (docs/adr/0018)
    (("conga",), ("app.cards", "app.chinchon", "app.conga"), False),
    (("chancho",), ("app.cards", "app.chancho"), False),
    (("casita",), ("app.cards", "app.casita"), False),
    (("domino",), ("app.domino",), False),
    (("palabras",), ("app.palabras",), False),
    (("generala",), ("app.generala",), False),
    (("canasta",), ("app.cards", "app.canasta"), False),
    (("naval",), ("app.naval",), False),
    (("poker",), ("app.cards", "app.poker"), False),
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
    # escoba at the table: its rules on the platform, nothing of truco's
    (
        ("games", "escoba"),
        (
            "app.cards",
            "app.party",
            "app.escoba",
            "app.games.escoba",
            "app.games.party_view",
            "app.games.characters",
            "app.games.table_schemas",
            "app.games.platform",
        ),
        False,
    ),
    # chinchón at the table: its rules on the platform, nothing of truco's
    (
        ("games", "chinchon"),
        (
            "app.cards",
            "app.party",
            "app.chinchon",
            "app.games.chinchon",
            "app.games.party_view",
            "app.games.characters",
            "app.games.table_schemas",
            "app.games.platform",
        ),
        False,
    ),
    # conga at the table: its rules on chinchón's table
    (
        ("games", "conga"),
        (
            "app.party",
            "app.chinchon",
            "app.conga",
            "app.games.chinchon",
            "app.games.conga",
            "app.games.characters",
            "app.games.table_schemas",
            "app.games.platform",
        ),
        False,
    ),
    # chancho va at the table: its rules on the platform, nothing of truco's
    (
        ("games", "chancho"),
        (
            "app.cards",
            "app.chancho",
            "app.games.chancho",
            "app.games.characters",
            "app.games.table_schemas",
            "app.games.platform",
        ),
        False,
    ),
    # casita robada at the table: its rules on the platform, nothing of truco's
    (
        ("games", "casita"),
        (
            "app.cards",
            "app.casita",
            "app.games.casita",
            "app.games.characters",
            "app.games.table_schemas",
            "app.games.platform",
        ),
        False,
    ),
    # dominó at the table: its rules on the platform, nothing of truco's
    (
        ("games", "domino"),
        (
            "app.domino",
            "app.games.domino",
            "app.games.characters",
            "app.games.table_schemas",
            "app.games.platform",
        ),
        False,
    ),
    # the word game at the table: its rules on the platform, nothing of truco's
    (
        ("games", "palabras"),
        (
            "app.palabras",
            "app.games.palabras",
            "app.games.characters",
            "app.games.table_schemas",
            "app.games.platform",
        ),
        False,
    ),
    # poker at the table: the English deck and its rules on the platform, nothing of truco's
    (
        ("games", "poker"),
        (
            "app.cards",
            "app.poker",
            "app.games.poker",
            "app.games.characters",
            "app.games.table_schemas",
            "app.games.platform",
        ),
        False,
    ),
    # generala at the table: its rules on the platform, nothing of truco's
    (
        ("games", "generala"),
        (
            "app.generala",
            "app.games.generala",
            "app.games.characters",
            "app.games.table_schemas",
            "app.games.platform",
        ),
        False,
    ),
    # canasta at the table: its rules on the platform, nothing of truco's
    (
        ("games", "canasta"),
        (
            "app.canasta",
            "app.games.canasta",
            "app.games.characters",
            "app.games.table_schemas",
            "app.games.platform",
        ),
        False,
    ),
    # batalla naval at the table: its rules on the platform, nothing of truco's
    (
        ("games", "naval"),
        (
            "app.naval",
            "app.games.naval",
            "app.games.characters",
            "app.games.table_schemas",
            "app.games.platform",
        ),
        False,
    ),
    # storage: any TableGame, pickled and signed in the database
    (
        ("games", "registry"),
        ("app.games.platform", "app.db", "app.models", "app.signing"),
        True,
    ),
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
