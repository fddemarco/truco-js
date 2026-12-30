"""Which tests a change can affect: what CI runs on a pull request (`.github/workflows/ci.yml`,
docs/adr/2026-12-28-ci-runs-the-tests-a-change-affects.md).

    python3 tools/affected.py BASE     what changed from the commit BASE to HEAD
    python3 tools/affected.py --all    everything

It prints one `name=value` per line, as `$GITHUB_OUTPUT` takes them; the values are JSON:

    backend    the test files for pytest, or `"all"`
    frontend   the files for `vitest related`, which adds the tests that import them; `"all"`;
               or `"none"`: nothing the frontend is made of changed

When it can't tell, it says "all". It follows imports, and three things no import says:

- The games register themselves: a game's own tests need that game, not the others that the
  catalogue would bring. A test that goes over the catalogue needs them all.
- A module that globs files (`import.meta.glob`) depends on those that come and go.
- A test may need a file that it doesn't import. In the frontend, the tests that import `node:fs`
  always run. In the backend, those that write the file's name do when it changes; those that glob
  always run, and those that start a process do with any change in backend/.

Only the standard library: it runs before anything is installed.
"""

import ast
import json
import re
import subprocess
import sys
from collections.abc import Iterable, Iterator
from fnmatch import fnmatch
from functools import cached_property
from glob import escape
from pathlib import Path
from posixpath import join, normpath

ROOT = Path(__file__).resolve().parents[1]
ALL = "all"
NONE = "none"

# What decides how the tests run, or what they run with.
EVERYTHING = {".github/workflows/ci.yml", "tools/affected.py"}
# Under backend/, the folders whose files are told apart. Any other file there (the lock, the
# migrations, the browser's stand-ins) is everyone's.
BACKEND_CODE = ("backend/app/", "backend/tests/", "backend/scripts/")
CATALOGUE = "app.games.catalogue"
MAIN = "app.main"
# Whoever imports one of these sees every game.
EVERY_GAME = {CATALOGUE, MAIN, "tests.samples"}

# The frontend is also made of the backend: its API types, and the engine for the offline games.
FRONTEND = ("frontend/", "backend/app/", "backend/browser/")
FRONTEND_FILES = {
    "backend/pyproject.toml",
    "backend/uv.lock",
    "backend/.python-version",
    "LICENSE",
    "vercel.json",
}
# `vitest related` doesn't follow what the setup file does: every test runs with it, and those that
# read the published flags get the fixture instead.
FRONTEND_SETUP = "frontend/src/test-setup.ts"
STANDS_FOR = {"frontend/src/lib/published.fixture.ts": "frontend/src/lib/published.json"}


class Backend:
    """The backend's modules, by name, and what each imports."""

    def __init__(self, root: Path) -> None:
        self.root = root
        self.files: dict[str, Path] = {}
        for base, folder in (("backend", "app"), ("backend", "tests"), ("backend", "scripts")):
            self._add(root / base, folder)
        self._add(root, "experiments")

    def _add(self, base: Path, folder: str) -> None:
        for path in (base / folder).rglob("*.py"):
            parts = path.relative_to(base).with_suffix("").parts
            self.files[".".join(parts[:-1] if parts[-1] == "__init__" else parts)] = path

    @cached_property
    def imports(self) -> dict[str, set[str]]:
        return {name: self._imports(name, path) for name, path in self.files.items()}

    def _imports(self, name: str, path: Path) -> set[str]:
        package = name if path.name == "__init__.py" else name.rpartition(".")[0]
        found: set[str] = set()
        for node in _running(ast.parse(path.read_text(encoding="utf-8"))):
            if isinstance(node, ast.Import):
                found.update(a.name for a in node.names)
            elif isinstance(node, ast.ImportFrom):
                up = package.split(".")[: len(package.split(".")) - node.level + 1]
                source = ".".join([*(up if node.level else []), *filter(None, [node.module])])
                # `X as X` keeps a name for others (old pickles, in rooms), unused here.
                names = [a.name for a in node.names if a.asname != a.name]
                found.update(f"{source}.{name}" for name in names)
                found.update([source] if names else [])
        # Importing a module runs the packages it is in.
        packages = {".".join(m.split(".")[:n]) for m in found for n in range(1, m.count(".") + 1)}
        return (found | packages) & self.files.keys()

    @cached_property
    def games(self) -> set[str]:
        return {p.parent.name for p in (self.root / "backend/app/games").glob("*/entry.py")}

    @cached_property
    def routers(self) -> set[str]:
        return {p.stem for p in (self.root / "backend/app/routers").glob("*.py")} - {"__init__"}

    @property
    def tests(self) -> Iterator[str]:
        return (n for n in self.files if n.split(".")[-1].startswith("test_"))

    def path(self, name: str) -> str:
        return self.files[name].relative_to(self.root).as_posix()

    def text(self, name: str) -> str:
        return self.files[name].read_text(encoding="utf-8")

    def uses_fixtures(self, test: str) -> bool:
        """Whether a test names one of conftest's fixtures: if not, it doesn't need what they do."""
        tree = ast.parse(self.text("tests.conftest"))
        fixtures = {
            node.name
            for node in tree.body
            if isinstance(node, ast.FunctionDef)
            and any("fixture" in ast.unparse(d) for d in node.decorator_list)
        }
        return bool(fixtures & self.words(test))

    def words(self, name: str) -> set[str]:
        return set(re.findall(r"[^\W_]+(?:_[^\W_]+)*", self.text(name)))

    def needs(self, test: str) -> set[str]:
        """Every module whose code a test can call. The app loads every router and every game as it
        starts, and a test only calls those it names: that all of them load is for the tests that
        go over the catalogue."""
        every = bool(self.imports[test] & EVERY_GAME)
        # `test_domino_api` and "/api/domino" name domino.
        named = self.words(test) | set(test.replace(".", "_").split("_"))
        games = {f"app.games.{g}.entry" for g in self.games if every or g in named}
        routers = {f"app.routers.{r}" for r in self.routers if every or r in named}
        samples = {f"tests.{g}.sample" for g in self.games if every}
        registered = {CATALOGUE: games, MAIN: routers, "tests.samples": samples}
        todo = [test, *(["tests.conftest"] if self.uses_fixtures(test) else [])]
        seen: set[str] = set()
        while todo:
            if (module := todo.pop()) in seen or module not in self.files:
                continue
            seen.add(module)
            imported = self.imports[module]
            if module == MAIN:
                imported = {m for m in imported if not m.startswith("app.routers.")}
            todo += imported | registered.get(module, set())
        return seen


def _running(node: ast.AST) -> Iterator[ast.AST]:
    """The nodes of a module that run: not what only the type checker reads."""
    for child in ast.iter_child_nodes(node):
        if isinstance(child, ast.If) and "TYPE_CHECKING" in ast.unparse(child.test):
            continue
        yield child
        yield from _running(child)


def affected_backend(root: Path, changed: Iterable[str], deleted: Iterable[str]) -> list[str] | str:
    changed, deleted = set(changed), set(deleted)
    code = Backend(root)
    if any(_is_everyones(f) for f in changed | deleted):
        return ALL
    if any(f.startswith(BACKEND_CODE) and f.endswith(".py") for f in deleted if not _is_test(f)):
        return ALL
    names = {path.relative_to(root).as_posix(): name for name, path in code.files.items()}
    touched = {names[f] for f in changed if f in names}
    data = {f for f in changed | deleted if not f.endswith(".py")}
    for file in data:  # one the app reads is part of the package it is in
        if file.startswith("backend/app/"):
            folder = next(p for p in Path(file).parents if any((root / p).glob("*.py")))
            touched |= {n for f, n in names.items() if Path(f).parent == folder}

    ours = any(f.startswith("backend/") for f in changed | deleted)
    chosen = []
    for test in code.tests:
        text = code.text(test)
        if (
            re.search(r"\.r?glob\(", text)  # it looks at files anywhere in the repository
            or (ours and "subprocess" in text)  # what the process imports isn't seen from here
            or any(Path(f).name in text for f in data)  # it reads one of them
            or touched & code.needs(test)
        ):
            chosen.append(code.path(test).removeprefix("backend/"))
    return sorted(chosen)


def _is_test(file: str) -> bool:
    return file.startswith("backend/tests/") and Path(file).name.startswith("test_")


def _is_everyones(file: str) -> bool:
    if file in EVERYTHING or Path(file).name == "conftest.py":
        return True
    return (
        file.startswith("backend/")
        and not file.startswith(BACKEND_CODE)
        and not file.endswith(".md")
    )


def affected_frontend(
    root: Path, changed: Iterable[str], deleted: Iterable[str]
) -> list[str] | str:
    files = {*changed, *deleted}
    if files & EVERYTHING:
        return ALL
    if not any(f.startswith(FRONTEND) or f in FRONTEND_FILES for f in files):
        return NONE
    # The configuration is at the top of frontend/, and in scripts/ what makes the sources.
    ours = {f for f in files if f.startswith("frontend/")}
    if FRONTEND_SETUP in ours or any(f.count("/") == 1 and not f.endswith(".md") for f in ours):
        return ALL
    related = {STANDS_FOR.get(f, f) for f in ours - set(deleted)}
    for folder in ("src", "packages"):
        for path in (root / "frontend" / folder).rglob("*"):
            if path.suffix not in (".ts", ".svelte") or "node_modules" in path.parts:
                continue
            file, text = path.relative_to(root).as_posix(), path.read_text(encoding="utf-8")
            reads_the_disk = file.endswith(".test.ts") and '"node:fs' in text
            if reads_the_disk or any(_takes(file, text, f) for f in ours):
                related.add(file)
    return sorted(f.removeprefix("frontend/") for f in related)


def _takes(module: str, text: str, file: str) -> bool:
    """Whether a module takes a file in a way that `vitest related` doesn't follow: by a glob, so
    it changes when the file comes or goes, or as text (`?raw`)."""
    patterns = [
        pattern
        for call in re.findall(r"import\.meta\.glob(?:<.*?>)?\(([^)]*)", text, re.DOTALL)
        for pattern in re.findall(r'"([^"!][^"]*\.[^"]*)"', call)
    ] + [escape(raw) for raw in re.findall(r'"([^"]+)\?raw"', text)]
    return any(fnmatch(file, _resolve(module, p)) for p in patterns)


def _resolve(module: str, path: str) -> str:
    if path.startswith("$lib/"):
        return "frontend/src/lib/" + path.removeprefix("$lib/")
    if path.startswith("/"):
        return "frontend" + path
    return normpath(join(escape(module.rpartition("/")[0]), path))


def changes(root: Path, base: str) -> tuple[list[str], list[str]]:
    """The files changed or added since `base`, and the deleted ones. A renamed file is both."""
    done = subprocess.run(  # noqa: S603
        ["git", "diff", "--name-status", "--no-renames", "-z", base, "HEAD"],  # noqa: S607
        cwd=root,
        capture_output=True,
        text=True,
        check=True,
    )
    fields = done.stdout.split("\0")[:-1]
    pairs = list(zip(fields[::2], fields[1::2], strict=True))
    return [f for s, f in pairs if s != "D"], [f for s, f in pairs if s == "D"]


def main(base: str) -> None:
    backend: list[str] | str = ALL
    frontend: list[str] | str = ALL
    if base != "--all":
        changed, deleted = changes(ROOT, base)
        backend = affected_backend(ROOT, changed, deleted)
        frontend = affected_frontend(ROOT, changed, deleted)
    print(f"backend={json.dumps(backend)}")
    print(f"frontend={json.dumps(frontend)}")


if __name__ == "__main__":
    main(sys.argv[1])
