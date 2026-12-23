"""Starts the offline engine: run in the browser's worker (worker.ts), or once by the build, which
keeps the memory it leaves as a snapshot (scripts/pyodide.mjs)."""

import contextlib
import json
import sys
import traceback
import types

sys.path.insert(0, "/game")


class _Log:
    """structlog's logger, enough for the game code: each line goes to the page."""

    def __init__(self, context=None):
        self.context = context or {}

    def bind(self, **kw):
        return _Log({**self.context, **kw})

    def _emit(self, level, event, kw):
        with contextlib.suppress(Exception):  # logging never breaks a game
            line = json.dumps({**self.context, **kw}, default=str)
            _emit_log(level, str(event), line)  # noqa: F821 (the worker's, set once it starts)

    def debug(self, event, **kw):
        self._emit("debug", event, kw)

    def info(self, event, **kw):
        self._emit("info", event, kw)

    def warning(self, event, **kw):
        self._emit("warn", event, kw)

    warn = warning

    def error(self, event, **kw):
        self._emit("error", event, kw)

    def exception(self, event, **kw):
        self._emit("error", event, {**kw, "exc": traceback.format_exc()})


_structlog = types.ModuleType("structlog")
_structlog.get_logger = lambda *args, **kwargs: _Log()
sys.modules["structlog"] = _structlog

from app.games.local import LocalTables  # noqa: E402

tables = LocalTables()
