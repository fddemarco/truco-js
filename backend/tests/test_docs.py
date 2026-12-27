"""What several branches write to at once stays one file per entry, so they don't conflict
(docs/adr/2026-12-23-one-file-per-entry.md), and the docs point at each other instead of
repeating themselves, so their links have to work
(docs/adr/2026-12-27-each-fact-has-one-home.md)."""

import re
from pathlib import Path

import pytest

from app.games.catalogue import GAMES

ROOT = Path(__file__).resolve().parents[2]
RULES = sorted((ROOT / ".claude" / "rules").glob("*.md"))
LAB_NOTES = ROOT / "frontend" / "src" / "lib" / "bots" / "notebook"
DOCS = sorted(
    p
    for pattern in ("*.md", "backend/*.md", "frontend/*.md", "docs/**/*.md", ".claude/**/*.md")
    for p in ROOT.glob(pattern)
    if p.name != "template.md"
) + sorted(LAB_NOTES.rglob("*.md"))
DATED = r"20\d\d-[01]\d-[0-3]\d-[a-z0-9-]+\.md"
# The ADRs from before the dates. No new numbers: two branches would take the same one.
NUMBERED = r"00(0\d|1\d|2[01])-[a-z0-9-]+\.md"


def _expand(pattern: str) -> list[str]:
    """`a/{b,c}/**` as `a/b/**` and `a/c/**`."""
    if not (braces := re.search(r"\{([^{}]*)\}", pattern)):
        return [pattern]
    head, tail = pattern[: braces.start()], pattern[braces.end() :]
    return [p for option in braces[1].split(",") for p in _expand(head + option + tail)]


@pytest.mark.parametrize(
    ("log", "name"), [("ui-decisions", DATED), ("adr", f"{DATED}|{NUMBERED}|template.md")]
)
def test_a_decision_is_a_dated_file_that_no_index_lists(log: str, name: str) -> None:
    folder = ROOT / "docs" / log
    entries = [p.name for p in folder.glob("*.md") if p.name != "README.md"]
    assert [e for e in entries if not re.fullmatch(name, e)] == []
    readme = (folder / "README.md").read_text(encoding="utf-8")
    assert not re.search(r"^\|", readme, re.MULTILINE), "a table here conflicts on every merge"


@pytest.mark.parametrize("game", [g for g in GAMES if g != "truco"])
def test_a_game_has_its_own_instructions_and_api_guide(game: str) -> None:
    assert (ROOT / ".claude" / "rules" / f"{game}.md").exists()
    assert (ROOT / "docs" / "api" / f"{game}.md").exists()


@pytest.mark.parametrize("rule", RULES, ids=lambda p: p.stem)
def test_a_rule_loads_with_files_that_exist(rule: Path) -> None:
    """Claude Code loads a rule when a file its `paths` match is read: a path that matches
    nothing is a folder that moved."""
    front = rule.read_text(encoding="utf-8").split("---\n")[1]
    paths = re.findall(r'^  - "(.+)"$', front, re.MULTILINE)
    assert paths
    for pattern in (p for path in paths for p in _expand(path)):
        found = next(ROOT.glob(pattern.replace("/**", "/**/*")), None)
        assert found, f"{pattern} matches nothing"


def test_no_doc_is_empty() -> None:
    assert [
        str(p.relative_to(ROOT)) for p in DOCS if not p.read_text(encoding="utf-8").strip()
    ] == []


def test_links_between_docs_lead_to_files_that_exist() -> None:
    dead = []
    for doc in DOCS:
        text = re.sub(r"```.*?```|`[^`\n]*`", "", doc.read_text(encoding="utf-8"), flags=re.DOTALL)
        for link in re.findall(r"\]\(([^)\s]+)\)", text):
            path = link.split("#")[0]
            if path and "://" not in link and not (doc.parent / path).exists():
                dead.append(f"{doc.relative_to(ROOT)}: {link}")
    assert dead == []
