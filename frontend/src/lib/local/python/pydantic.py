"""What the game code uses of pydantic, in plain Python, for the offline engine only.

pydantic's core is a compiled library, which Pyodide's snapshots can't hold: with this in its
place the snapshot has the games already imported. The server always runs the real one, and
`backend/tests/test_pydantic_lite.py` checks that both answer the same.

Covers: models (inheritance, generics, forward references), `Field` limits and defaults,
`StringConstraints`, `Annotated`, literals, enums, unions, the containers the schemas use,
`model_validate`, `model_dump` and `TypeAdapter`. Anything else raises when the model is first
used, so a schema that needs more fails the tests instead of being let through.
"""

import enum
import re
import sys
import types
import typing
from collections.abc import Callable
from copy import deepcopy
from typing import Any

VERSION = "lite"
_MISSING: Any = type("Missing", (), {"__repr__": lambda _: "PydanticUndefined"})()

type Check = Callable[[Any, tuple[Any, ...], list[dict[str, Any]]], Any]


class ValidationError(ValueError):
    def __init__(self, title: str, found: list[dict[str, Any]]) -> None:
        super().__init__(title, found)
        self.title = title
        self._found = found

    def errors(self, *, include_url: bool = True, **_: Any) -> list[dict[str, Any]]:
        return self._found

    def error_count(self) -> int:
        return len(self._found)

    def __str__(self) -> str:
        n = len(self._found)
        lines = [f"{n} validation error{'s' * (n != 1)} for {self.title}"]
        for e in self._found:
            lines += [".".join(map(str, e["loc"])), f"  {e['msg']} [type={e['type']}]"]
        return "\n".join(lines)


class FieldInfo:
    def __init__(self, default: Any = _MISSING, **limits: Any) -> None:
        self.default = default
        self.default_factory = limits.pop("default_factory", None)
        self.discriminator = limits.pop("discriminator", None)
        limits.pop("description", None)
        self.limits = {k: v for k, v in limits.items() if v is not None}
        if unknown := self.limits.keys() - _LIMITS:
            raise NotImplementedError(f"pydantic lite: Field({', '.join(sorted(unknown))})")

    def is_required(self) -> bool:
        return self.default is _MISSING and self.default_factory is None

    def value(self) -> Any:
        if self.default_factory is not None:
            return self.default_factory()
        d = self.default
        return deepcopy(d) if type(d) in (list, dict, set) else d


_STRINGS = ("strip_whitespace", "to_upper", "pattern")
_LIMITS = {"ge", "gt", "le", "lt", "min_length", "max_length", *_STRINGS}


def Field(default: Any = _MISSING, **limits: Any) -> Any:
    if default is ...:
        default = _MISSING
    return FieldInfo(default, **limits)


def StringConstraints(**limits: Any) -> Any:
    return FieldInfo(**limits)


def ConfigDict(**config: Any) -> dict[str, Any]:
    return config


# --- checks ----------------------------------------------------------------------------


def _fail(errs: Any, kind: str, loc: Any, msg: str, value: Any, **ctx: Any) -> None:
    error = {"type": kind, "loc": loc, "msg": msg, "input": value}
    if ctx:
        error["ctx"] = ctx
    errs.append(error)


_INT = re.compile(r"\s*[+-]?\d+(_\d+)*(\.0+)?\s*")


def _int(v: Any, loc: Any, errs: Any) -> Any:
    if type(v) is int:
        return v
    if isinstance(v, int):
        return int(v)
    if isinstance(v, float):
        if v.is_integer():
            return int(v)
        if v != v or v in (float("inf"), float("-inf")):
            return _fail(errs, "finite_number", loc, "Input should be a finite number", v)
        msg = "Input should be a valid integer, got a number with a fractional part"
        return _fail(errs, "int_from_float", loc, msg, v)
    if isinstance(v, str):
        if _INT.fullmatch(v):
            return int(v.strip().partition(".")[0])
        msg = "Input should be a valid integer, unable to parse string as an integer"
        return _fail(errs, "int_parsing", loc, msg, v)
    return _fail(errs, "int_type", loc, "Input should be a valid integer", v)


def _float(v: Any, loc: Any, errs: Any) -> Any:
    if type(v) is float:
        return v
    if isinstance(v, int | float):
        return float(v)
    if isinstance(v, str):
        try:
            return float(v)
        except ValueError:
            msg = "Input should be a valid number, unable to parse string as a number"
            return _fail(errs, "float_parsing", loc, msg, v)
    return _fail(errs, "float_type", loc, "Input should be a valid number", v)


_BOOLS = {
    **dict.fromkeys(("true", "t", "yes", "y", "on", "1"), True),
    **dict.fromkeys(("false", "f", "no", "n", "off", "0"), False),
}


def _bool(v: Any, loc: Any, errs: Any) -> Any:
    if v is True or v is False:
        return v
    if isinstance(v, int | float) and (v == int(v) if v == v and abs(v) < 1e300 else False):
        if v in (0, 1):
            return bool(v)
    elif isinstance(v, str):
        if (known := _BOOLS.get(v.lower())) is not None:
            return known
    else:
        return _fail(errs, "bool_type", loc, "Input should be a valid boolean", v)
    msg = "Input should be a valid boolean, unable to interpret input"
    return _fail(errs, "bool_parsing", loc, msg, v)


def _str(v: Any, loc: Any, errs: Any) -> Any:
    if type(v) is str:
        return v
    if isinstance(v, str):
        return v.value if isinstance(v, enum.Enum) else str(v)
    return _fail(errs, "string_type", loc, "Input should be a valid string", v)


def _none(v: Any, loc: Any, errs: Any) -> Any:
    return None if v is None else _fail(errs, "none_required", loc, "Input should be None", v)


def _any(v: Any, loc: Any, errs: Any) -> Any:
    return v


def _options(values: list[Any]) -> str:
    said = [repr(v) for v in values]
    return said[0] if len(said) == 1 else f"{', '.join(said[:-1])} or {said[-1]}"


def _literal(values: tuple[Any, ...]) -> Check:
    said = _options(list(values))
    by = {(type(v), v): v for v in values}

    def check(v: Any, loc: Any, errs: Any) -> Any:
        try:
            if (type(v), v) in by:
                return v
            if isinstance(v, str) and (str, str.__str__(v)) in by and not isinstance(v, enum.Enum):
                return by[str, str.__str__(v)]
            if isinstance(v, enum.Enum) and (type(v.value), v.value) in by:
                return by[type(v.value), v.value]
            if isinstance(v, bool | float) and v == int(v) and (int, int(v)) in by:
                return by[int, int(v)]
        except (TypeError, ValueError, OverflowError):
            pass
        return _fail(errs, "literal_error", loc, f"Input should be {said}", v, expected=said)

    return check


def _enum(cls: type[enum.Enum]) -> Check:
    said = _options([m.value for m in cls])

    def check(v: Any, loc: Any, errs: Any) -> Any:
        if type(v) is cls:
            return v
        try:
            return cls(v)
        except ValueError:
            return _fail(errs, "enum", loc, f"Input should be {said}", v, expected=said)

    return check


def _items(kind: str, make: Any, takes: tuple[type, ...], item: Check) -> Check:
    def check(v: Any, loc: Any, errs: Any) -> Any:
        if not isinstance(v, takes):
            name = {"frozenset": "frozenset"}.get(kind, kind)
            return _fail(errs, f"{kind}_type", loc, f"Input should be a valid {name}", v)
        if item is _any:
            return make(v)
        return make([item(x, (*loc, i), errs) for i, x in enumerate(v)])

    return check


_LISTS = (list, tuple, set, frozenset, type({}.keys()), type({}.values()), types.GeneratorType)


def _tuple(args: tuple[Any, ...]) -> Check:
    if len(args) == 2 and args[1] is ...:
        return _items("tuple", tuple, _LISTS, _check(args[0]))
    checks = [_check(a) for a in args]
    n = len(checks)

    def check(v: Any, loc: Any, errs: Any) -> Any:
        if not isinstance(v, _LISTS):
            return _fail(errs, "tuple_type", loc, "Input should be a valid tuple", v)
        got = list(v)
        out = [c(x, (*loc, i), errs) for i, (c, x) in enumerate(zip(checks, got, strict=False))]
        for i in range(len(got), n):
            _fail(errs, "missing", (*loc, i), "Field required", v)
        if len(got) > n:
            msg = f"Tuple should have at most {n} item{'s' * (n != 1)} after validation, "
            ctx = {"field_type": "Tuple", "max_length": n, "actual_length": len(got)}
            return _fail(errs, "too_long", loc, f"{msg}not {len(got)}", v, **ctx)
        return tuple(out)

    return check


def _dict(key: Check, value: Check) -> Check:
    def check(v: Any, loc: Any, errs: Any) -> Any:
        if not isinstance(v, typing.Mapping):
            return _fail(errs, "dict_type", loc, "Input should be a valid dictionary", v)
        out = {}
        for k, x in v.items():
            name = key(k, (*loc, k, "[key]"), errs)
            out[name] = value(x, (*loc, k), errs)
        return out

    return check


def _model(cls: "type[BaseModel]") -> Check:
    def check(v: Any, loc: Any, errs: Any) -> Any:
        if isinstance(v, cls):
            return v
        if isinstance(v, dict):
            return cls._make(v, loc, errs)
        name = cls.__name__
        msg = f"Input should be a valid dictionary or instance of {name}"
        return _fail(errs, "model_type", loc, msg, v, class_name=name)

    return check


def _instance(cls: type) -> Check:
    def check(v: Any, loc: Any, errs: Any) -> Any:
        if isinstance(v, cls):
            return v
        msg = f"Input should be an instance of {cls.__name__}"
        return _fail(errs, "is_instance_of", loc, msg, v, **{"class": cls.__name__})

    return check


def _union(args: tuple[Any, ...]) -> Check:
    rest = [a for a in args if a not in (None, type(None))]
    if len(rest) == 1:
        one = _check(rest[0])
        return lambda v, loc, errs: None if v is None else one(v, loc, errs)
    optional = len(rest) < len(args)
    checks = [(_check(a), a.__name__ if isinstance(a, type) else str(a)) for a in rest]

    def check(v: Any, loc: Any, errs: Any) -> Any:
        if v is None and optional:
            return None
        found: list[Any] = []
        for a in rest:  # an exact type first
            if isinstance(a, type) and type(v) is a:
                return v
        for c, name in checks:
            mine: list[Any] = []
            out = c(v, (*loc, name), mine)
            if not mine:
                return out
            found += mine
        errs += found
        return None

    return check


def _tagged(models: list[Any], tag: str) -> Check:
    by: dict[Any, Check] = {}
    for m in models:
        for value in typing.get_args(typing.get_type_hints(m)[tag]):
            by[value] = _check(m)
    said = ", ".join(repr(v) for v in by)

    def check(v: Any, loc: Any, errs: Any) -> Any:
        given = v.get(tag, _MISSING) if isinstance(v, dict) else getattr(v, tag, _MISSING)
        if given is _MISSING:
            msg = f"Unable to extract tag using discriminator '{tag}'"
            return _fail(errs, "union_tag_not_found", loc, msg, v, discriminator=f"'{tag}'")
        if given not in by:
            msg = f"Input tag '{given}' found using '{tag}' does not match any of the "
            ctx = {"discriminator": f"'{tag}'", "tag": given, "expected_tags": said}
            return _fail(
                errs, "union_tag_invalid", loc, f"{msg}expected tags: {said}", v, **ctx
            )
        return by[given](v, (*loc, given), errs)

    return check


def _limited(check: Check, limits: dict[str, Any], kind: str) -> Check:
    """`check`, then the limits: a number's, a string's or a container's length."""
    number = [
        (n, limits[n], test, say)
        for n, test, say in (
            ("lt", lambda v, x: v < x, "less than"),
            ("le", lambda v, x: v <= x, "less than or equal to"),
            ("gt", lambda v, x: v > x, "greater than"),
            ("ge", lambda v, x: v >= x, "greater than or equal to"),
        )
        if n in limits
    ]
    names = {"lt": "less_than", "le": "less_than_equal"}
    names |= {"gt": "greater_than", "ge": "greater_than_equal"}
    low, high = limits.get("min_length"), limits.get("max_length")
    strip, upper = limits.get("strip_whitespace"), limits.get("to_upper")
    pattern = re.compile(limits["pattern"]) if "pattern" in limits else None

    def checked(v: Any, loc: Any, errs: Any) -> Any:
        before = len(errs)
        out = check(v, loc, errs)
        if out is None or len(errs) > before and kind == "str":
            return out
        for n, x, test, say in number:
            if not test(out, x):
                return _fail(errs, names[n], loc, f"Input should be {say} {x}", v, **{n: x})
        if kind == "str":
            if strip:
                out = out.strip()
            size = len(out)
            for bad, n, x, most in (
                (low is not None and size < low, "too_short", low, "least"),
                (high is not None and size > high, "too_long", high, "most"),
            ):
                if bad:
                    msg = f"String should have at {most} {x} character{'s' * (x != 1)}"
                    ctx = {"min_length" if most == "least" else "max_length": x}
                    return _fail(errs, f"string_{n}", loc, msg, v, **ctx)
            if pattern and not pattern.search(out):
                p = pattern.pattern
                msg = f"String should match pattern '{p}'"
                return _fail(errs, "string_pattern_mismatch", loc, msg, v, pattern=p)
            return out.upper() if upper else out
        if low is not None or high is not None:
            size = len(out)
            for bad, n, x, most in (
                (low is not None and size < low, "too_short", low, "least"),
                (high is not None and size > high, "too_long", high, "most"),
            ):
                if bad and (n == "too_long" or len(errs) == before):
                    name = kind.capitalize()
                    msg = f"{name} should have at {most} {x} item{'s' * (x != 1)}"
                    limit = "min_length" if most == "least" else "max_length"
                    ctx = {"field_type": name, limit: x, "actual_length": size}
                    del errs[before:]
                    return _fail(
                        errs, n, loc, f"{msg} after validation, not {size}", v, **ctx
                    )
        return out

    return checked


def _plain(t: Any) -> Any:
    """The type a name stands for (`type X = ...`)."""
    while isinstance(t, typing.TypeAliasType):
        t = t.__value__
    return t


def _split(t: Any) -> tuple[Any, list[FieldInfo]]:
    """A type and what its `Annotated` says of it."""
    t = _plain(t)
    if typing.get_origin(t) is typing.Annotated:
        inner, more = _split(t.__origin__)
        return inner, more + [m for m in t.__metadata__ if isinstance(m, FieldInfo)]
    return t, []


_SIMPLE = {int: _int, float: _float, bool: _bool, str: _str, type(None): _none, None: _none}


def _check(t: Any) -> Check:
    t, said = _split(t)
    if said:
        for info in said:
            if info.discriminator:
                return _tagged(list(typing.get_args(t)), info.discriminator)
        limits = {k: v for info in said for k, v in info.limits.items()}
        return _with(t, limits)
    if t in _SIMPLE:
        return _SIMPLE[t]
    if t is Any or isinstance(t, typing.TypeVar):
        return _any
    origin, args = typing.get_origin(t), typing.get_args(t)
    if origin is typing.Literal:
        return _literal(args)
    if origin in (typing.Union, types.UnionType):
        return _union(args)
    base = origin or t
    if base is tuple:
        return _tuple(args) if args else _items("tuple", tuple, _LISTS, _any)
    if base is list:
        return _items("list", list, _LISTS, _check(args[0]) if args else _any)
    if base in (set, frozenset):
        kind = base.__name__ if base is set else "frozen_set"
        return _items(kind, base, _LISTS, _check(args[0]) if args else _any)
    if base is dict:
        return _dict(*(_check(a) for a in args)) if args else _dict(_any, _any)
    if isinstance(t, type):
        if issubclass(t, BaseModel):
            return _model(t)
        if issubclass(t, enum.Enum):
            return _enum(t)
    raise NotImplementedError(f"pydantic lite: {t!r}")


def _with(t: Any, limits: dict[str, Any]) -> Check:
    if not limits:
        return _check(t)
    t = _split(t)[0] if not _split(t)[1] else t
    args = typing.get_args(t)
    if typing.get_origin(t) in (typing.Union, types.UnionType) and type(None) in args:
        rest = typing.Union[tuple(a for a in args if a is not type(None))]  # noqa: UP007
        one = _with(rest, limits)
        return lambda v, loc, errs: None if v is None else one(v, loc, errs)
    base = _split(t)[0]
    base = typing.get_origin(base) or base
    kind = base.__name__ if isinstance(base, type) else ""
    return _limited(_check(t), limits, kind)


# --- dumps -------------------------------------------------------------------------------

type Write = Callable[[Any, bool], Any]


def _infer(v: Any, json: bool) -> Any:
    if isinstance(v, BaseModel):
        return _dump(type(v), v, json)
    if isinstance(v, enum.Enum):
        return v.value if json else v
    if isinstance(v, dict):
        return {_key(k) if json else k: _infer(x, json) for k, x in v.items()}
    if isinstance(v, list | tuple | set | frozenset):
        out = [_infer(x, json) for x in v]
        return out if json or isinstance(v, list) else type(v)(out)
    return v


def _key(k: Any) -> str:
    if isinstance(k, enum.Enum):
        k = k.value
    if k is None or isinstance(k, bool):
        return {None: "None", True: "true", False: "false"}[k]
    return str(k)


def _writer(t: Any) -> Write | None:
    """How a value of a type is dumped: None for one that is dumped as it is."""
    t, _ = _split(t)
    if t in _SIMPLE:
        return None
    origin, args = typing.get_origin(t), typing.get_args(t)
    if origin is typing.Literal:
        return None
    if origin in (typing.Union, types.UnionType):
        rest = [a for a in args if a is not type(None)]
        writers = [_writer(a) for a in rest]
        if not any(writers):
            return None
        one = writers[0]
        if len(rest) == 1 and one:
            return lambda v, json: None if v is None else one(v, json)
        return _infer
    base = origin or t
    if base is list and args:
        item = _writer(args[0])
        if item is None:
            return lambda v, json: list(v)
        return lambda v, json: [item(x, json) for x in v]
    if isinstance(t, type) and issubclass(t, BaseModel):
        # As pydantic does: the fields of the type declared, not of the subclass it holds.
        return lambda v, json: _dump(t, v, json) if isinstance(v, t) else _infer(v, json)
    return _infer


# --- models ------------------------------------------------------------------------------


class _Meta(type):
    def __call__(cls, /, **data: Any) -> Any:
        errs: list[dict[str, Any]] = []
        made = cls._make(data, (), errs)  # type: ignore[attr-defined]
        if errs:
            raise ValidationError(cls.__name__, errs)
        return made


class BaseModel(metaclass=_Meta):
    model_config: typing.ClassVar[dict[str, Any]] = {}
    model_fields: typing.ClassVar[dict[str, FieldInfo]] = {}
    _own: typing.ClassVar[dict[str, Any]] = {}
    _types: typing.ClassVar[dict[Any, Any]] = {}
    _plan: typing.ClassVar[Any] = None
    _writers: typing.ClassVar[Any] = None

    def __init_subclass__(cls, **_: Any) -> None:
        super().__init_subclass__()
        cls._plan = cls._writers = None
        # The defaults stay out of the class, as in pydantic: they are the fields' own.
        cls._own = {}
        for name in _names(cls):
            if name in cls.__dict__ and not name.startswith("_") and name != "model_config":
                cls._own[name] = cls.__dict__[name]
                delattr(cls, name)

    def __class_getitem__(cls, of: Any) -> Any:
        """A generic model of a type: a subclass whose type variables are that type."""
        of = of if isinstance(of, tuple) else (of,)
        made = cls.__dict__.get("_made")
        if made is None:
            made = {}
            cls._made = made
        if of not in made:
            params = cls.__type_params__
            said = ", ".join(getattr(t, "__name__", str(t)) for t in of)
            space = {"__module__": cls.__module__, "_types": dict(zip(params, of, strict=True))}
            made[of] = _Meta(f"{cls.__name__}[{said}]", (cls,), space)
        return made[of]

    @classmethod
    def _build(cls) -> Any:
        """The checks of each field, worked out the first time (forward references)."""
        defaults: dict[str, Any] = {}
        of: dict[Any, Any] = {}
        for base in reversed(cls.__mro__):
            defaults |= base.__dict__.get("_own", {})
            of |= base.__dict__.get("_types", {})
        plan, writers, fields = [], [], {}
        for name, hint in _hints(cls).items():
            hint = _fill(hint, of)
            info = defaults.get(name, _MISSING)
            if not isinstance(info, FieldInfo):
                info = FieldInfo(info)
            if info.discriminator:
                check = _tagged(list(typing.get_args(_split(hint)[0])), info.discriminator)
            else:
                check = _with(hint, info.limits)
            fields[name] = info
            fresh = info.default_factory is not None or type(info.default) in (list, dict, set)
            plan.append((name, check, info.is_required(), fresh, info.default, info))
            writers.append((name, _writer(hint)))
        cls.model_fields = fields
        cls._writers = writers
        cls._plan = plan
        return plan

    @classmethod
    def _make(cls, data: dict[str, Any], loc: Any, errs: Any) -> Any:
        plan = cls.__dict__.get("_plan") or cls._build()
        out: dict[str, Any] = {}
        given = set()
        for name, check, required, fresh, default, info in plan:
            if name in data:
                given.add(name)
                out[name] = check(data[name], (*loc, name), errs)
            elif required:
                _fail(errs, "missing", (*loc, name), "Field required", data)
            else:
                out[name] = info.value() if fresh else default
        self = object.__new__(cls)
        object.__setattr__(self, "__dict__", out)
        object.__setattr__(self, "_given", given)
        return self

    __slots__ = ("__dict__", "__weakref__", "_given")

    @property
    def model_fields_set(self) -> set[str]:
        return self._given

    @classmethod
    def model_validate(cls, obj: Any) -> Any:
        errs: list[dict[str, Any]] = []
        made = _model(cls)(obj, (), errs)
        if errs:
            raise ValidationError(cls.__name__, errs)
        return made

    def model_dump(
        self, *, mode: str = "python", include: Any = None, exclude: Any = None
    ) -> dict[str, Any]:
        out = _dump(type(self), self, mode == "json")
        if include is not None:
            out = {k: v for k, v in out.items() if k in include}
        if exclude is not None:
            out = {k: v for k, v in out.items() if k not in exclude}
        return out

    @classmethod
    def model_rebuild(cls, **_: Any) -> None:
        cls._plan = cls._writers = None

    def model_copy(self, *, update: dict[str, Any] | None = None) -> Any:
        new = object.__new__(type(self))
        object.__setattr__(new, "__dict__", {**self.__dict__, **(update or {})})
        object.__setattr__(new, "_given", self._given | set(update or ()))
        return new

    def __eq__(self, other: object) -> bool:
        return type(self) is type(other) and self.__dict__ == other.__dict__

    __hash__ = None  # type: ignore[assignment]

    def __repr__(self) -> str:
        said = ", ".join(f"{k}={v!r}" for k, v in self.__dict__.items())
        return f"{type(self).__name__}({said})"

    # Pickled as pydantic does, so a game saved with either is read by the other.
    def __reduce__(self) -> Any:
        return _new, (type(self),), self.__getstate__()

    def __getstate__(self) -> dict[str, Any]:
        return {
            "__dict__": self.__dict__,
            "__pydantic_extra__": None,
            "__pydantic_fields_set__": self._given,
            "__pydantic_private__": None,
        }

    def __setstate__(self, state: dict[str, Any]) -> None:
        object.__setattr__(self, "__dict__", state["__dict__"])
        object.__setattr__(self, "_given", state["__pydantic_fields_set__"])


def _new(cls: Any) -> Any:
    return object.__new__(cls)


def _dump(cls: Any, model: Any, json: bool) -> dict[str, Any]:
    if cls.__dict__.get("_plan") is None:
        cls._build()
    held = model.__dict__
    return {k: held[k] if w is None else w(held[k], json) for k, w in cls._writers}


def _names(cls: type) -> list[str]:
    if sys.version_info < (3, 14):  # the backend's, where the tests run
        return list(cls.__dict__.get("__annotations__", {}))
    from annotationlib import Format, get_annotations

    return list(get_annotations(cls, format=Format.FORWARDREF))


def _hints(cls: type) -> dict[str, Any]:
    hints = typing.get_type_hints(cls, include_extras=True)
    skip = {n for n, t in hints.items() if typing.get_origin(t) is typing.ClassVar}
    return {n: t for n, t in hints.items() if n not in skip and n != "model_fields_set"}


def _fill(t: Any, of: dict[Any, Any]) -> Any:
    """A type with its type variables replaced."""
    if not of:
        return t
    if isinstance(t, typing.TypeVar):
        return of.get(t, t)
    params = getattr(t, "__parameters__", ())
    return t[tuple(of.get(p, p) for p in params)] if params else t


class TypeAdapter:
    def __init__(self, of: Any) -> None:
        self.of = of

    def validate_python(self, value: Any) -> Any:
        errs: list[dict[str, Any]] = []
        out = _check(self.of)(value, (), errs)
        if errs:
            raise ValidationError(str(self.of), errs)
        return out

    def dump_python(self, value: Any, *, mode: str = "python") -> Any:
        write = _writer(self.of)
        return write(value, mode == "json") if write else value


def build(cls: Any = BaseModel) -> int:
    """Work out every model's checks now (for the snapshot). How many there are."""
    n = 0
    for sub in cls.__subclasses__():
        if not getattr(sub, "__type_params__", ()):
            sub._build()
            n += 1
        n += build(sub)
    return n
